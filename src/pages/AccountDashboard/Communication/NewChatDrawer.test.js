// New Chat drawer (account dashboard): "Create Chat" must never stay stuck
// on its spinner. Before 2026-12-12 the spinner started before the
// "Select account" / "Enter subject" checks, whose early returns never
// stopped it - the button stayed disabled until the page was reloaded.
import React from "react";
import { render, screen, fireEvent, waitFor, act } from "@testing-library/react";
import NewChatDrawer from "./NewChatDrawer";
import { chatAPI } from "../../../services/api";

const mockShowToast = jest.fn();

jest.mock("../../../context/ToastContext", () => ({ useToastContext: () => ({ showToast: mockShowToast }) }));
jest.mock("../../../context/AuthContext", () => ({ useAuth: () => ({ user: { id: "u1", username: "Staff" } }) }));
jest.mock("../../../lib/logger", () => ({ __esModule: true, default: { log: jest.fn(), error: jest.fn(), warn: jest.fn() } }));
jest.mock("../../../services/api", () => ({
  templateAPI: { getAllChatTemplates: jest.fn(async () => ({ data: { chatTemplate: [] } })), getChatTemplateById: jest.fn() },
  chatAPI: { createChat: jest.fn() },
  authAPI: { getGroupedUsers: jest.fn(async () => ({ data: { success: false } })) },
}));
jest.mock("../../../components/AccountMultiSelectDropdown", () => (props) => (
  <button type="button" onClick={() => props.onChange([{ value: "acc1", label: "Acme" }])}>pick account</button>
));
jest.mock("../../../components/ShortcodeTextField", () => (props) => (
  <input aria-label="subject" value={props.value || ""} onChange={props.onChange} />
));
jest.mock("../../../TextEditor/TextEditor", () => () => <div />);
jest.mock("../../../components/GroupUserSelect", () => () => <div />);

const renderDrawer = () =>
  render(<NewChatDrawer open handleClose={jest.fn()} accountwiseChatlist={jest.fn()} data="acc1" isActiveTrue />);

const createButton = () => screen.getByRole("button", { name: /create chat/i });

beforeEach(() => {
  mockShowToast.mockClear();
  chatAPI.createChat.mockReset();
});

it("without a subject: warns, and the button is usable again", async () => {
  renderDrawer();
  fireEvent.click(screen.getByText("pick account"));

  fireEvent.click(createButton());

  expect(mockShowToast).toHaveBeenCalledWith(expect.objectContaining({ title: "Enter subject" }));
  expect(createButton()).not.toBeDisabled();
  expect(chatAPI.createChat).not.toHaveBeenCalled();

  // The user fills in the subject and clicks again: the chat is created.
  chatAPI.createChat.mockResolvedValue({ data: {} });
  fireEvent.change(screen.getByLabelText("subject"), { target: { value: "Documents" } });
  fireEvent.click(createButton());
  await waitFor(() => expect(chatAPI.createChat).toHaveBeenCalledTimes(1));
});

it("without an account: warns, and the button is usable again", () => {
  renderDrawer();
  fireEvent.change(screen.getByLabelText("subject"), { target: { value: "Documents" } });

  fireEvent.click(createButton());

  expect(mockShowToast).toHaveBeenCalledWith(expect.objectContaining({ title: "Select account" }));
  expect(createButton()).not.toBeDisabled();
});

it("a second click while creating does not create a second chat", async () => {
  let finish;
  chatAPI.createChat.mockImplementation(() => new Promise((resolve) => { finish = resolve; }));
  renderDrawer();
  fireEvent.click(screen.getByText("pick account"));
  fireEvent.change(screen.getByLabelText("subject"), { target: { value: "Documents" } });

  fireEvent.click(createButton());
  fireEvent.click(createButton());

  expect(chatAPI.createChat).toHaveBeenCalledTimes(1);
  await act(async () => finish({ data: {} }));
});

it("after a failed create, the button is usable again", async () => {
  chatAPI.createChat.mockRejectedValue(new Error("network"));
  renderDrawer();
  fireEvent.click(screen.getByText("pick account"));
  fireEvent.change(screen.getByLabelText("subject"), { target: { value: "Documents" } });

  fireEvent.click(createButton());

  await waitFor(() => expect(mockShowToast).toHaveBeenCalledWith(expect.objectContaining({ type: "error" })));
  expect(createButton()).not.toBeDisabled();
});
