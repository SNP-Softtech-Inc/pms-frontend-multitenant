// Inbox+ one page at a time (robustness #1), through the real page: it asks
// the server for one page, shows the server's counts, and pages on.
import React from "react";
import { render, screen, fireEvent, waitFor, act } from "@testing-library/react";
import InboxPlus from "./InboxPlus";
import { authAPI } from "../services/api";

jest.mock("react-router-dom", () => ({ useNavigate: () => jest.fn() }));
jest.mock("../context/ToastContext", () => ({ useToastContext: () => ({ showToast: jest.fn() }) }));
jest.mock("../hooks/useAutoRefresh", () => ({ useAutoRefresh: () => {} }));
jest.mock("../lib/logger", () => ({ __esModule: true, default: { log: jest.fn(), error: jest.fn(), warn: jest.fn() } }));
jest.mock("../services/api", () => ({
  authAPI: {
    getEmailNotifications: jest.fn(),
    markThreadAsRead: jest.fn(() => Promise.resolve({})),
    archiveThread: jest.fn(() => Promise.resolve({})),
    unarchiveThread: jest.fn(() => Promise.resolve({})),
    getAttachmentData: jest.fn(),
  },
}));

const thread = (n, read = false) => ({
  _id: `t${n}`,
  latest: { _id: `m${n}`, subject: `#PMSNOTIFICATION Notice number ${n}`, body: "<p>x</p>", isRead: read, messageDate: "2026-12-01T08:00:00Z" },
  messages: [{ _id: `m${n}`, subject: `#PMSNOTIFICATION Notice number ${n}`, body: "<p>x</p>", messageDate: "2026-12-01T08:00:00Z" }],
});
const answer = (threads, { matched = threads.length, page = 1 } = {}) =>
  Promise.resolve({
    data: {
      success: true,
      data: {
        threads,
        page,
        limit: 50,
        matched,
        counts: { inbox: { total: 120, unread: 7 }, archived: { total: 4, unread: 1 } },
      },
    },
  });

beforeEach(() => {
  jest.useFakeTimers();
  authAPI.getEmailNotifications.mockReset();
});
afterEach(() => {
  jest.useRealTimers();
});

const lastCall = () => authAPI.getEmailNotifications.mock.calls.at(-1);

it("asks for page 1 of the inbox and shows the server's counts and range", async () => {
  authAPI.getEmailNotifications.mockImplementation(() => answer([thread(1), thread(2)], { matched: 120 }));
  render(<InboxPlus />);
  await screen.findByText(/Notice number 1/);
  expect(lastCall()).toEqual([false, { page: 1, limit: 50 }]);
  expect(screen.getByText("1-2 of 120")).toBeInTheDocument();
  expect(screen.getByTitle("7 new")).toBeInTheDocument();
  expect(screen.getByTitle("120 notifications in total")).toBeInTheDocument();
  expect(screen.getByTitle("4 archived in total")).toBeInTheDocument();
  // Only the inbox is fetched - not both views.
  expect(authAPI.getEmailNotifications.mock.calls.every(([archived]) => archived === false)).toBe(true);
});

it("Next asks for page 2; Prev is off on page 1", async () => {
  authAPI.getEmailNotifications.mockImplementation(() => answer([thread(1)], { matched: 120 }));
  render(<InboxPlus />);
  await screen.findByText(/Notice number 1/);
  expect(screen.getByLabelText("Previous page")).toBeDisabled();
  fireEvent.click(screen.getByLabelText("Next page"));
  await waitFor(() => expect(lastCall()).toEqual([false, { page: 2, limit: 50 }]));
});

it("search goes to the server after typing stops, from page 1", async () => {
  authAPI.getEmailNotifications.mockImplementation(() => answer([thread(1)], { matched: 120 }));
  render(<InboxPlus />);
  await screen.findByText(/Notice number 1/);
  fireEvent.click(screen.getByLabelText("Next page"));
  await waitFor(() => expect(lastCall()[1].page).toBe(2));

  fireEvent.change(screen.getByPlaceholderText("Search notifications"), { target: { value: "w-2" } });
  act(() => {
    jest.advanceTimersByTime(350);
  });
  await waitFor(() => expect(lastCall()).toEqual([false, { page: 1, limit: 50, q: "w-2" }]));
});

it("an older answer never overwrites a newer one", async () => {
  let resolveSlow;
  authAPI.getEmailNotifications
    .mockImplementationOnce(() => new Promise((r) => { resolveSlow = r; })) // page 1, slow
    .mockImplementation(() => answer([thread(9)], { matched: 120, page: 2 }));
  render(<InboxPlus />);
  // The first (slow) request is still out; changing the order asks again.
  fireEvent.click(screen.getByText("Newest first"));
  await screen.findByText(/Notice number 9/);
  await act(async () => {
    resolveSlow((await answer([thread(1)])));
  });
  expect(screen.queryByText(/Notice number 1$/)).not.toBeInTheDocument();
  expect(screen.getByText(/Notice number 9/)).toBeInTheDocument();
});
