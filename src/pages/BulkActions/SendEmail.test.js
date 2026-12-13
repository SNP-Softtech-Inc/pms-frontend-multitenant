// Bulk Actions -> Send Email. The Accounts dropdown holds options
// { value: <id>, label: <name> }; before 2026-12-12 they were sent as-is and
// the server answered 500 on every send. The ids are sent now.
import React, { createRef } from "react";
import { render, screen, fireEvent, waitFor, act } from "@testing-library/react";
import SendEmail from "./SendEmail";
import { accountsAPI, templateAPI, authAPI } from "../../services/api";

const mockShowToast = jest.fn();
const ACCOUNT_ID = "6b129ae648cd65935cb718c1";

jest.mock("../../context/ToastContext", () => ({ useToastContext: () => ({ showToast: mockShowToast }) }));
jest.mock("../../lib/logger", () => ({ __esModule: true, default: { log: jest.fn(), error: jest.fn(), warn: jest.fn() } }));
// CRA resets mock implementations before each test: they are set in beforeEach.
jest.mock("../../services/api", () => ({
  accountsAPI: { sendBulkEmails: jest.fn() },
  templateAPI: { getEmailTemplates: jest.fn(), getEmailTemplateById: jest.fn() },
  authAPI: { getAllUsers: jest.fn() },
}));
jest.mock("../../components/AccountMultiSelectDropdown", () => (props) => (
  <button type="button" onClick={() => props.onChange([{ value: "6b129ae648cd65935cb718c1", label: "Acme" }])}>
    pick account
  </button>
));
jest.mock("../../components/ShortcodeTextField", () => (props) => (
  <input aria-label="subject" value={props.value || ""} onChange={props.onChange} />
));
jest.mock("../../components/EditorShortcodes", () => () => <div />);

const setup = async ({ pickAccount = true, pickTemplate = true } = {}) => {
  const ref = createRef();
  render(<SendEmail ref={ref} selectedAccounts={[]} onClose={jest.fn()} fetchData={jest.fn()} />);
  await screen.findByText("Reminder");
  await screen.findByText("Staff");
  if (pickAccount) fireEvent.click(screen.getByText("pick account"));
  if (pickTemplate) {
    fireEvent.change(screen.getByDisplayValue("Select Template"), { target: { value: "t1" } });
    await waitFor(() => expect(screen.getByLabelText("subject")).toHaveValue("Docs"));
  }
  return ref;
};

beforeEach(() => {
  templateAPI.getEmailTemplates.mockResolvedValue({ data: { emailTemplate: [{ _id: "t1", templatename: "Reminder" }] } });
  templateAPI.getEmailTemplateById.mockResolvedValue({ data: { emailTemplate: { emailsubject: "Docs", emailbody: "<p>Hi</p>", from: "u1" } } });
  authAPI.getAllUsers.mockResolvedValue({ data: { users: [{ _id: "u1", username: "Staff" }] } });
  mockShowToast.mockClear();
  accountsAPI.sendBulkEmails.mockReset();
  accountsAPI.sendBulkEmails.mockResolvedValue({ data: {} });
});

it("sends the account ids, not the dropdown's option objects", async () => {
  const ref = await setup();

  await act(async () => ref.current.submit());

  expect(accountsAPI.sendBulkEmails).toHaveBeenCalledTimes(1);
  expect(accountsAPI.sendBulkEmails.mock.calls[0][0]).toEqual({
    selectedAccounts: [ACCOUNT_ID],
    emailtemplateid: "t1",
    emailsubject: "Docs",
    emailbody: "<p>Hi</p>",
  });
  expect(mockShowToast).toHaveBeenCalledWith(expect.objectContaining({ type: "success" }));
});

it("with no account selected, says so and sends nothing", async () => {
  const ref = await setup({ pickAccount: false });

  await act(async () => ref.current.submit());

  expect(accountsAPI.sendBulkEmails).not.toHaveBeenCalled();
  expect(mockShowToast).toHaveBeenCalledWith(expect.objectContaining({ title: "Select account" }));
});
