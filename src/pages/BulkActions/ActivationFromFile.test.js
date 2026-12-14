// Accounts list → Activate from file (v1.108.0).
import React from "react";
import fs from "fs";
import path from "path";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import ActivationFromFile from "./ActivationFromFile";
import { accountsAPI } from "../../services/api";

jest.mock("../../services/api", () => ({
  accountsAPI: { previewActivationByEmail: jest.fn(), sendActivationByEmail: jest.fn() },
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

describe("wiring", () => {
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
