// CPACharge automatic payments card (Option C, 2026-12-12).
import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import CpachargeCard from "./CpachargeCard";

const mockShowToast = jest.fn();
jest.mock("../../context/ToastContext", () => ({ useToastContext: () => ({ showToast: mockShowToast }) }));
jest.mock("../../lib/logger", () => ({ __esModule: true, default: { log: jest.fn(), error: jest.fn(), warn: jest.fn() } }));
jest.mock("../../services/api", () => ({
  invoiceAPI: {
    getCpacharge: jest.fn(),
    connectCpacharge: jest.fn(),
    disconnectCpacharge: jest.fn(),
    checkCpachargeNow: jest.fn(),
    dismissCpachargePayment: jest.fn(),
  },
}));
const { invoiceAPI } = require("../../services/api");

const KEY = "test_secret_key_firm_a_9876";
const CONNECTED = {
  keyHint: "••••9876",
  merchantName: "Firm A LLP",
  accountId: "",
  enabled: true,
  lastCheckedAt: "2026-12-12T10:00:00.000Z",
  lastError: "",
};

beforeEach(() => {
  // CRA resets mock implementations before each test.
  invoiceAPI.getCpacharge.mockResolvedValue({ data: { available: true, connection: null, payments: [] } });
  invoiceAPI.connectCpacharge.mockResolvedValue({
    data: { available: true, connection: { ...CONNECTED, accounts: [{ id: "acct_op", name: "Operating", kind: "card" }] }, payments: [] },
  });
  invoiceAPI.checkCpachargeNow.mockResolvedValue({ data: { available: true, connection: CONNECTED, payments: [] } });
  invoiceAPI.dismissCpachargePayment.mockResolvedValue({ data: {} });
  invoiceAPI.disconnectCpacharge.mockResolvedValue({ data: {} });
});

test("connecting sends the trimmed key, then shows only the hint and clears the field", async () => {
  const { container } = render(<CpachargeCard />);
  const input = await screen.findByLabelText(/CPACharge secret key/i);
  expect(input).toHaveAttribute("type", "password");

  fireEvent.change(input, { target: { value: `  ${KEY} ` } });
  fireEvent.click(screen.getByRole("button", { name: "Connect" }));

  await screen.findByText(/Connected to Firm A LLP/);
  expect(invoiceAPI.connectCpacharge).toHaveBeenCalledWith({ secretKey: KEY, accountId: "" });
  expect(container.innerHTML).not.toContain(KEY);
  expect(screen.getByText(/••••9876/)).toBeInTheDocument();
});

test("an empty key never reaches the server", async () => {
  render(<CpachargeCard />);
  await screen.findByLabelText(/CPACharge secret key/i);
  fireEvent.click(screen.getByRole("button", { name: "Connect" }));
  expect(invoiceAPI.connectCpacharge).not.toHaveBeenCalled();
  expect(mockShowToast).toHaveBeenCalledWith(expect.objectContaining({ type: "error" }));
});

test("the server's refusal is shown and the button is usable again", async () => {
  invoiceAPI.connectCpacharge.mockRejectedValue({ response: { status: 400, data: { message: "CPACharge refused that secret key." } } });
  render(<CpachargeCard />);
  fireEvent.change(await screen.findByLabelText(/CPACharge secret key/i), { target: { value: KEY } });
  fireEvent.click(screen.getByRole("button", { name: "Connect" }));
  await waitFor(() =>
    expect(mockShowToast).toHaveBeenCalledWith({ title: "CPACharge refused that secret key.", type: "error" })
  );
  expect(screen.getByRole("button", { name: "Connect" })).not.toBeDisabled();
});

test("server not set up: says so, no form", async () => {
  invoiceAPI.getCpacharge.mockResolvedValue({ data: { available: false, connection: null, payments: [] } });
  render(<CpachargeCard />);
  await screen.findByText(/isn't set up on this server yet/i);
  expect(screen.queryByLabelText(/CPACharge secret key/i)).not.toBeInTheDocument();
});

test("connected: a check problem is shown; Check now runs once while busy", async () => {
  invoiceAPI.getCpacharge.mockResolvedValue({
    data: { available: true, connection: { ...CONNECTED, lastError: "CPACharge refused the secret key. Reconnect with a current key." }, payments: [] },
  });
  let release;
  invoiceAPI.checkCpachargeNow.mockImplementation(() => new Promise((r) => { release = r; }));
  render(<CpachargeCard />);
  expect(await screen.findByRole("alert")).toHaveTextContent(/refused the secret key/i);

  const button = screen.getByRole("button", { name: /Check now/i });
  fireEvent.click(button);
  fireEvent.click(button);
  expect(invoiceAPI.checkCpachargeNow).toHaveBeenCalledTimes(1);
  release({ data: { available: true, connection: CONNECTED, payments: [] } });
  await screen.findByRole("button", { name: /Check now/i });
});

test("payments that need a look are listed and can be marked done", async () => {
  invoiceAPI.getCpacharge.mockResolvedValue({
    data: {
      available: true,
      connection: CONNECTED,
      payments: [{ _id: "p1", transactionId: "txn_1", status: "unmatched", amount: 125, method: "Credit Card", reason: "No PMS invoice reference on this payment.", reference: "" }],
    },
  });
  render(<CpachargeCard />);
  expect(await screen.findByText("$125.00")).toBeInTheDocument();
  expect(screen.getByText("No invoice reference")).toBeInTheDocument();

  fireEvent.click(screen.getByRole("button", { name: "Done" }));
  await waitFor(() => expect(screen.queryByText("$125.00")).not.toBeInTheDocument());
  expect(invoiceAPI.dismissCpachargePayment).toHaveBeenCalledWith("p1");
});
