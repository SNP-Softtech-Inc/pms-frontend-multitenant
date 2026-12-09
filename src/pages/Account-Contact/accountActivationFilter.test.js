// Go/No-Go #11: the Accounts list Status filter - Activated accounts,
// Not activated, Pending - read from the summary account-contact v1.19.0 puts
// on each account (account.activation).
import {
  ACTIVATION_FILTER_OPTIONS,
  matchesActivationFilter,
  activationSummaryText,
} from "./accountActivationFilter";

const account = (activation) => ({ accountName: "A", activation });

describe("ACTIVATION_FILTER_OPTIONS", () => {
  it("offers exactly the three options, in this order, with these labels", () => {
    expect(ACTIVATION_FILTER_OPTIONS).toEqual([
      { value: "activated", label: "Activated accounts" },
      { value: "not_activated", label: "Not activated" },
      { value: "pending", label: "Pending" },
    ]);
  });
});

describe("matchesActivationFilter", () => {
  const mixed = account({ total: 3, active: 1, pending: 1, expired: 0, notActivated: 1, statuses: ["activated", "not_activated", "pending"] });
  const allActive = account({ total: 2, active: 2, pending: 0, expired: 0, notActivated: 0, statuses: ["activated"] });
  const none = account({ total: 0, active: 0, pending: 0, expired: 0, notActivated: 0, statuses: [] });

  it("keeps every account when no status is chosen", () => {
    expect(matchesActivationFilter(mixed, "")).toBe(true);
    expect(matchesActivationFilter(none, undefined)).toBe(true);
  });

  it("matches an account in each group one of its contacts is in", () => {
    expect(matchesActivationFilter(mixed, "activated")).toBe(true);
    expect(matchesActivationFilter(mixed, "not_activated")).toBe(true);
    expect(matchesActivationFilter(mixed, "pending")).toBe(true);
    expect(matchesActivationFilter(allActive, "activated")).toBe(true);
    expect(matchesActivationFilter(allActive, "not_activated")).toBe(false);
    expect(matchesActivationFilter(allActive, "pending")).toBe(false);
  });

  it("leaves out an account with no contacts, and one without a summary", () => {
    for (const v of ["activated", "not_activated", "pending"]) {
      expect(matchesActivationFilter(none, v)).toBe(false);
      expect(matchesActivationFilter({ accountName: "old" }, v)).toBe(false);
    }
  });

  it("ignores an unknown stored value instead of hiding everything", () => {
    expect(matchesActivationFilter(allActive, "something-old")).toBe(true);
  });
});

describe("activationSummaryText", () => {
  it("says how many contacts are active", () => {
    expect(activationSummaryText(account({ total: 3, active: 1, pending: 0, expired: 0, notActivated: 2, statuses: [] }))).toBe("1 of 3 active");
  });

  it("adds pending, and expired links, when there are any", () => {
    expect(activationSummaryText(account({ total: 3, active: 1, pending: 2, expired: 1, notActivated: 0, statuses: [] }))).toBe("1 of 3 active · 2 pending (1 expired)");
    expect(activationSummaryText(account({ total: 2, active: 0, pending: 1, expired: 0, notActivated: 1, statuses: [] }))).toBe("0 of 2 active · 1 pending");
  });

  it("is empty when there is nothing to say", () => {
    expect(activationSummaryText(account({ total: 0, active: 0, pending: 0, expired: 0, notActivated: 0, statuses: [] }))).toBe("");
    expect(activationSummaryText({})).toBe("");
  });
});
