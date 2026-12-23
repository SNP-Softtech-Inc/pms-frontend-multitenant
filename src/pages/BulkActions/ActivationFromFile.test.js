// Accounts list → Activate from file (v1.108.0).
import React from "react";
import fs from "fs";
import path from "path";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import ActivationFromFile from "./ActivationFromFile";
import { accountsAPI } from "../../services/api";

jest.mock("../../services/api", () => ({
  accountsAPI: {
    previewActivationByEmail: jest.fn(),
    sendActivationByEmail: jest.fn(),
    previewWelcomeByEmail: jest.fn(),
    sendWelcomeByEmail: jest.fn(),
  },
}));

const readyRow = (email) => ({ email, outcome: "ready", contactName: email.split("@")[0], accounts: ["Acme"], accountsChanging: 1 });

const previewOf = (rows) => ({
  data: {
    success: true,
    summary: {
      ready: rows.filter((r) => r.outcome === "ready").length,
      notFound: rows.filter((r) => r.outcome === "not_found").length,
    },
    results: rows,
  },
});

beforeEach(() => {
  accountsAPI.previewActivationByEmail.mockReset();
  accountsAPI.sendActivationByEmail.mockReset();
  accountsAPI.sendActivationByEmail.mockImplementation(async (emails) => ({
    data: { results: emails.map((email) => ({ email, outcome: "sent", loginTurnedOn: 1 })) },
  }));
});

const paste = async (text) => {
  fireEvent.change(screen.getByLabelText("Or paste email addresses"), { target: { value: text } });
  fireEvent.click(screen.getByRole("button", { name: "Check pasted emails" }));
};

test("pasting emails previews first; nothing is sent until the Send button", async () => {
  accountsAPI.previewActivationByEmail.mockResolvedValue(
    previewOf([readyRow("ann@x.test"), { email: "zed@x.test", outcome: "not_found", reason: "No contact in your firm has this email." }]),
  );
  render(<ActivationFromFile onClose={jest.fn()} />);

  await paste("ann@x.test\nzed@x.test");

  await screen.findByText("Ready to send 1 · Not found 1");
  expect(accountsAPI.previewActivationByEmail).toHaveBeenCalledWith(["ann@x.test", "zed@x.test"]);
  expect(screen.getByText("zed@x.test")).toBeInTheDocument();
  expect(accountsAPI.sendActivationByEmail).not.toHaveBeenCalled();
  expect(screen.getByRole("button", { name: "Turn on access and send (1)" })).toBeEnabled();
  // v1.109.0: the preview says all three settings are turned on.
  expect(screen.getAllByText(/Login, Notify and Email sync/).length).toBeGreaterThanOrEqual(2);
  expect(screen.getByText(/1 account will change/)).toBeInTheDocument();
});

test("Send goes in groups of 15 and only sends the ready emails", async () => {
  const ready = Array.from({ length: 32 }, (_, i) => readyRow(`c${i}@x.test`));
  accountsAPI.previewActivationByEmail.mockResolvedValue(previewOf([...ready, { email: "zed@x.test", outcome: "not_found" }]));
  const onDone = jest.fn();
  render(<ActivationFromFile onClose={jest.fn()} onDone={onDone} />);

  await paste(ready.map((r) => r.email).join("\n") + "\nzed@x.test");
  fireEvent.click(await screen.findByRole("button", { name: "Turn on access and send (32)" }));

  await screen.findByText("Sent 32 · Not found 1");
  const sizes = accountsAPI.sendActivationByEmail.mock.calls.map(([emails]) => emails.length);
  expect(sizes).toEqual([15, 15, 2]);
  expect(accountsAPI.sendActivationByEmail.mock.calls.flat(2)).not.toContain("zed@x.test");
  expect(screen.getByText("32 of 32")).toBeInTheDocument();
  expect(onDone).toHaveBeenCalled();
  expect(screen.getByRole("button", { name: /Download report/ })).toBeInTheDocument();
});

test("a disconnected mailbox stops the remaining groups", async () => {
  const ready = Array.from({ length: 20 }, (_, i) => readyRow(`c${i}@x.test`));
  accountsAPI.previewActivationByEmail.mockResolvedValue(previewOf(ready));
  accountsAPI.sendActivationByEmail.mockImplementationOnce(async (emails) => ({
    data: {
      results: emails.map((email, i) =>
        i === 0
          ? { email, outcome: "failed", code: "NO_MAILBOX", reason: "The firm's email account is not connected." }
          : { email, outcome: "not_attempted", reason: "Not sent" },
      ),
    },
  }));
  render(<ActivationFromFile onClose={jest.fn()} />);
  await paste(ready.map((r) => r.email).join(" "));
  fireEvent.click(await screen.findByRole("button", { name: "Turn on access and send (20)" }));

  await screen.findByText("Failed 1 · Not attempted 19");
  expect(accountsAPI.sendActivationByEmail).toHaveBeenCalledTimes(1);
});

describe("auto-retry when the mail service says 'too many' (v1.114.0)", () => {
  const limitedAfter = (sentCount) => async (emails) => ({
    data: {
      results: emails.map((email, i) =>
        i < sentCount
          ? { email, outcome: "sent" }
          : { email, outcome: "failed", code: "RATE_LIMITED", reason: "Too many emails are being sent right now." },
      ),
    },
  });

  test("refused emails are waited for and sent again; the result shows them as sent", async () => {
    const ready = Array.from({ length: 20 }, (_, i) => readyRow(`c${i}@x.test`));
    accountsAPI.previewActivationByEmail.mockResolvedValue(previewOf(ready));
    accountsAPI.sendActivationByEmail.mockImplementationOnce(limitedAfter(10)); // first group: 10 sent, 5 refused
    render(<ActivationFromFile onClose={jest.fn()} retryWaitSeconds={0} />);
    await paste(ready.map((r) => r.email).join(" "));
    fireEvent.click(await screen.findByRole("button", { name: "Turn on access and send (20)" }));

    await screen.findByText("Sent 20");
    const calls = accountsAPI.sendActivationByEmail.mock.calls.map(([emails]) => emails);
    expect(calls[0]).toHaveLength(15);
    expect(calls[1]).toEqual(["c10@x.test", "c11@x.test", "c12@x.test", "c13@x.test", "c14@x.test"]);
    expect(calls[2]).toEqual(["c15@x.test", "c16@x.test", "c17@x.test", "c18@x.test", "c19@x.test"]);
    // Each email went out exactly once.
    expect(calls.flat().filter((e) => e === "c0@x.test")).toHaveLength(1);
    expect(screen.getByText("20 of 20")).toBeInTheDocument();
  });

  test("shows a countdown while it waits", async () => {
    const ready = Array.from({ length: 3 }, (_, i) => readyRow(`c${i}@x.test`));
    accountsAPI.previewActivationByEmail.mockResolvedValue(previewOf(ready));
    accountsAPI.sendActivationByEmail.mockImplementationOnce(limitedAfter(1));
    render(<ActivationFromFile onClose={jest.fn()} retryWaitSeconds={1} />);
    await paste(ready.map((r) => r.email).join(" "));
    fireEvent.click(await screen.findByRole("button", { name: "Turn on access and send (3)" }));

    expect(await screen.findByText(/at most 60 emails a minute/)).toBeInTheDocument();
    expect(screen.getByText(/Waiting 1 s/)).toBeInTheDocument();
    await screen.findByText("Sent 3", {}, { timeout: 3000 });
  });

  test("gives up after three waits in a row that send nothing, and says so", async () => {
    const ready = Array.from({ length: 4 }, (_, i) => readyRow(`c${i}@x.test`));
    accountsAPI.previewActivationByEmail.mockResolvedValue(previewOf(ready));
    accountsAPI.sendActivationByEmail.mockImplementation(limitedAfter(0));
    render(<ActivationFromFile onClose={jest.fn()} retryWaitSeconds={0} />);
    await paste(ready.map((r) => r.email).join(" "));
    fireEvent.click(await screen.findByRole("button", { name: "Turn on access and send (4)" }));

    await screen.findByText("Failed 4");
    expect(accountsAPI.sendActivationByEmail).toHaveBeenCalledTimes(4); // first try + 3 retries
    expect(screen.getByRole("alert")).toHaveTextContent(/send the same file again/);
  });

  test("Stop during the wait sends nothing more", async () => {
    const ready = Array.from({ length: 3 }, (_, i) => readyRow(`c${i}@x.test`));
    accountsAPI.previewActivationByEmail.mockResolvedValue(previewOf(ready));
    accountsAPI.sendActivationByEmail.mockImplementationOnce(limitedAfter(1));
    render(<ActivationFromFile onClose={jest.fn()} retryWaitSeconds={30} />);
    await paste(ready.map((r) => r.email).join(" "));
    fireEvent.click(await screen.findByRole("button", { name: "Turn on access and send (3)" }));

    await screen.findByText(/Waiting/);
    fireEvent.click(screen.getByRole("button", { name: /Stop/ }));
    await screen.findByText("Sent 1 · Not attempted 2", {}, { timeout: 3000 });
    expect(accountsAPI.sendActivationByEmail).toHaveBeenCalledTimes(1);
  });

  test("welcome mode retries too", async () => {
    accountsAPI.previewWelcomeByEmail.mockResolvedValue(previewOf([readyRow("a@x.test"), readyRow("b@x.test")]));
    accountsAPI.sendWelcomeByEmail.mockReset();
    accountsAPI.sendWelcomeByEmail
      .mockImplementationOnce(limitedAfter(1))
      .mockImplementation(async (emails) => ({ data: { results: emails.map((email) => ({ email, outcome: "sent" })) } }));
    render(<ActivationFromFile mode="welcome" onClose={jest.fn()} retryWaitSeconds={0} />);
    await paste("a@x.test b@x.test");
    fireEvent.click(await screen.findByRole("button", { name: "Send welcome email (2)" }));

    await screen.findByText("Sent 2");
    expect(accountsAPI.sendWelcomeByEmail.mock.calls[1][0]).toEqual(["b@x.test"]);
  });
});

test("more than 200 emails is refused before anything goes to the server", async () => {
  render(<ActivationFromFile onClose={jest.fn()} />);
  await paste(Array.from({ length: 201 }, (_, i) => `c${i}@x.test`).join("\n"));
  expect(await screen.findByRole("alert")).toHaveTextContent(/at most 200/);
  expect(accountsAPI.previewActivationByEmail).not.toHaveBeenCalled();
});

test("nothing ready: Send is disabled", async () => {
  accountsAPI.previewActivationByEmail.mockResolvedValue(previewOf([{ email: "zed@x.test", outcome: "not_found" }]));
  render(<ActivationFromFile onClose={jest.fn()} />);
  await paste("zed@x.test");
  expect(await screen.findByRole("button", { name: "Turn on access and send (0)" })).toBeDisabled();
});

test("a CSV file is read and previewed", async () => {
  accountsAPI.previewActivationByEmail.mockResolvedValue(previewOf([readyRow("ann@x.test")]));
  render(<ActivationFromFile onClose={jest.fn()} />);
  const file = new File(["Name,Email\nAnn,ann@x.test\n"], "clients.csv", { type: "text/csv" });
  fireEvent.change(screen.getByTestId("activation-file-input"), { target: { files: [file] } });
  await waitFor(() => expect(accountsAPI.previewActivationByEmail).toHaveBeenCalledWith(["ann@x.test"]));
});

test("a server error is shown and nothing is sent", async () => {
  accountsAPI.previewActivationByEmail.mockRejectedValue({ response: { data: { error: "Send at most 200 email addresses at a time." } } });
  render(<ActivationFromFile onClose={jest.fn()} />);
  await paste("ann@x.test");
  expect(await screen.findByRole("alert")).toHaveTextContent("Send at most 200");
  expect(accountsAPI.sendActivationByEmail).not.toHaveBeenCalled();
});

describe("welcome mode (v1.110.0)", () => {
  beforeEach(() => {
    accountsAPI.previewWelcomeByEmail.mockReset();
    accountsAPI.sendWelcomeByEmail.mockReset();
    accountsAPI.sendWelcomeByEmail.mockImplementation(async (emails) => ({
      data: { results: emails.map((email) => ({ email, outcome: "sent" })) },
    }));
  });

  test("uses the welcome endpoints and wording, never the activation ones", async () => {
    accountsAPI.previewWelcomeByEmail.mockResolvedValue({
      data: {
        summary: { ready: 2, alreadyWelcomed: 1 },
        results: [
          { email: "a@x.test", outcome: "ready" },
          { email: "b@x.test", outcome: "ready" },
          { email: "c@x.test", outcome: "already_welcomed", reason: "Welcome email already sent on Dec 10, 2026." },
        ],
      },
    });
    render(<ActivationFromFile mode="welcome" onClose={jest.fn()} />);
    expect(screen.getByText("Send the welcome email from a file")).toBeInTheDocument();

    await paste("a@x.test b@x.test c@x.test");
    await screen.findByText("Ready to send 2 · Welcome already sent 1");
    expect(screen.getByText(/Nothing else\s+changes - Login stays as it is/)).toBeInTheDocument();
    expect(screen.getByText(/already sent on Dec 10, 2026/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Send welcome email (2)" }));
    await screen.findByText("Sent 2 · Welcome already sent 1");
    expect(accountsAPI.sendWelcomeByEmail).toHaveBeenCalledWith(["a@x.test", "b@x.test"]);
    expect(accountsAPI.previewActivationByEmail).not.toHaveBeenCalled();
    expect(accountsAPI.sendActivationByEmail).not.toHaveBeenCalled();
  });
});

describe("wiring", () => {
  test("the Accounts list has a Send welcome email button opening the dialog in welcome mode", () => {
    const src = fs.readFileSync(path.join(__dirname, "../Account-Contact/AccountTable.js"), "utf8");
    expect(src).toMatch(/setIsWelcomeFileOpen\(true\)[\s\S]{0,400}Send welcome email/);
    expect(src).toMatch(/<ActivationFromFile\s+mode="welcome"/);
  });
  test("the welcome API helpers post to the welcome endpoints", () => {
    const src = fs.readFileSync(path.join(__dirname, "../../services/api.js"), "utf8");
    expect(src).toMatch(/"\/api\/clientaccounts\/welcome-by-email\/preview", \{ emails \}/);
    expect(src).toMatch(/"\/api\/clientaccounts\/welcome-by-email\/send", \{ emails \}/);
  });

  const read = (p) => fs.readFileSync(path.join(__dirname, p), "utf8");
  test("the Accounts list has an Activate from file button that opens the dialog", () => {
    const src = read("../Account-Contact/AccountTable.js");
    expect(src).toMatch(/import ActivationFromFile from "\.\.\/BulkActions\/ActivationFromFile"/);
    expect(src).toMatch(/setIsActivationFileOpen\(true\)/);
    expect(src).toMatch(/Activate from file/);
    expect(src).toMatch(/<ActivationFromFile/);
  });
  test("the API helpers post to the preview and send endpoints", () => {
    const src = read("../../services/api.js");
    expect(src).toMatch(/"\/api\/clientaccounts\/activation-by-email\/preview", \{ emails \}/);
    expect(src).toMatch(/"\/api\/clientaccounts\/activation-by-email\/send", \{ emails \}/);
  });
});
