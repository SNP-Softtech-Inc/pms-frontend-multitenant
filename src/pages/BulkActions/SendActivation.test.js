// Accounts list → More actions → Send activation emails (v1.107.0).
import React from "react";
import fs from "fs";
import path from "path";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import SendActivation from "./SendActivation";
import { accountsAPI } from "../../services/api";

jest.mock("../../services/api", () => ({
  accountsAPI: { sendActivationEmails: jest.fn() },
}));

const ids = (n) => Array.from({ length: n }, (_, i) => `6b129ae648cd65935cb718${String(i).padStart(2, "0")}`);

const RESULT = {
  success: true,
  summary: { accounts: 2, accountsNotFound: 0, contacts: 4, sent: 2, alreadyActivated: 1, loginOff: 1, noEmail: 0, failed: 0, notAttempted: 0 },
  results: [
    { contactId: "c1", contactName: "Sent One", accounts: ["Acme"], outcome: "sent" },
    { contactId: "c2", contactName: "Sent Two", accounts: ["Acme"], outcome: "sent" },
    { contactId: "c3", contactName: "Active Al", accounts: ["Beta"], outcome: "already_activated", reason: "Already activated - no email needed." },
    { contactId: "c4", contactName: "Off Olga", accounts: ["Beta"], outcome: "login_off", reason: "Login is off for this contact, so they could not sign in. Turn Login on first." },
  ],
};

beforeEach(() => {
  accountsAPI.sendActivationEmails.mockReset();
});

test("nothing is sent until Send is pressed; then the selected ids go to the server", async () => {
  accountsAPI.sendActivationEmails.mockResolvedValue({ data: RESULT });
  const onDone = jest.fn();
  render(<SendActivation accountIds={ids(2)} onClose={jest.fn()} onDone={onDone} />);

  expect(screen.getByText(/2 accounts selected/)).toBeInTheDocument();
  expect(accountsAPI.sendActivationEmails).not.toHaveBeenCalled();

  fireEvent.click(screen.getByRole("button", { name: "Send activation emails" }));

  await screen.findByText("Sent 2 · Already activated 1 · Login off 1");
  expect(accountsAPI.sendActivationEmails).toHaveBeenCalledTimes(1);
  expect(accountsAPI.sendActivationEmails).toHaveBeenCalledWith(ids(2));
  expect(onDone).toHaveBeenCalledWith(RESULT);
});

test("the summary lists who was not sent and why, but not the sent or already-activated", async () => {
  accountsAPI.sendActivationEmails.mockResolvedValue({ data: RESULT });
  render(<SendActivation accountIds={ids(2)} onClose={jest.fn()} />);
  fireEvent.click(screen.getByRole("button", { name: "Send activation emails" }));

  await screen.findByText("Off Olga");
  expect(screen.getByText(/Turn Login on first/)).toBeInTheDocument();
  expect(screen.queryByText("Sent One")).not.toBeInTheDocument();
  expect(screen.queryByText("Active Al")).not.toBeInTheDocument();
});

test("more than 15 accounts: Send is disabled and nothing goes to the server", () => {
  render(<SendActivation accountIds={ids(16)} onClose={jest.fn()} />);
  expect(screen.getByText(/at most 15 accounts at a time - 16 are selected/)).toBeInTheDocument();
  const send = screen.getByRole("button", { name: "Send activation emails" });
  expect(send).toBeDisabled();
  fireEvent.click(send);
  expect(accountsAPI.sendActivationEmails).not.toHaveBeenCalled();
});

test("exactly 15 accounts can be sent", () => {
  render(<SendActivation accountIds={ids(15)} onClose={jest.fn()} />);
  expect(screen.getByRole("button", { name: "Send activation emails" })).toBeEnabled();
});

test("a server refusal is shown and the dialog stays open to retry", async () => {
  accountsAPI.sendActivationEmails.mockRejectedValue({ response: { data: { error: "Select at most 15 accounts at a time." } } });
  render(<SendActivation accountIds={ids(1)} onClose={jest.fn()} />);
  fireEvent.click(screen.getByRole("button", { name: "Send activation emails" }));

  expect(await screen.findByRole("alert")).toHaveTextContent("Select at most 15 accounts at a time.");
  expect(screen.getByRole("button", { name: "Send activation emails" })).toBeEnabled();
});

test("cannot be closed while sending; Done closes it afterwards", async () => {
  let finish;
  accountsAPI.sendActivationEmails.mockReturnValue(new Promise((r) => { finish = r; }));
  const onClose = jest.fn();
  render(<SendActivation accountIds={ids(1)} onClose={onClose} />);
  fireEvent.click(screen.getByRole("button", { name: "Send activation emails" }));

  expect(await screen.findByText("Sending…")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Close" }));
  expect(onClose).not.toHaveBeenCalled();

  finish({ data: RESULT });
  fireEvent.click(await screen.findByRole("button", { name: "Done" }));
  expect(onClose).toHaveBeenCalled();
});

describe("wiring", () => {
  const read = (p) => fs.readFileSync(path.join(__dirname, p), "utf8");

  test("Accounts list More actions opens the dialog with the selected accounts", () => {
    const src = read("../Account-Contact/AccountTable.js");
    expect(src).toMatch(/import SendActivation from "\.\.\/BulkActions\/SendActivation"/);
    // Staging: a More actions menu item; prod (12-14 release): a bulk-bar button.
    expect(src).toMatch(/setIsActivationDialogOpen\(true\)/);
    expect(src).toMatch(/Send activation emails/);
    expect(src).toMatch(/<SendActivation\s+accountIds=\{selectedIds\}/);
  });

  test("the API helper posts the ids to the batch endpoint", () => {
    const src = read("../../services/api.js");
    expect(src).toMatch(/sendActivationEmails: \(accountIds\) =>\s+accountcontactApi\.post\("\/api\/clientaccounts\/send-activation-emails", \{ accountIds \}\)/);
  });
});
