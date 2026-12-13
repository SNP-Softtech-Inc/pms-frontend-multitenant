import {
  MAX_ACTIVATION_ACCOUNTS,
  batchProblem,
  summaryParts,
  rowsNeedingAttention,
  requestErrorText,
} from "./bulkActivation";

describe("batchProblem", () => {
  test("nothing selected", () => {
    expect(batchProblem(0)).toMatch(/Select at least one account/);
  });
  test("1 to 15 accounts is fine", () => {
    expect(batchProblem(1)).toBeNull();
    expect(batchProblem(MAX_ACTIVATION_ACCOUNTS)).toBeNull();
  });
  test("more than 15 asks for a smaller batch", () => {
    expect(MAX_ACTIVATION_ACCOUNTS).toBe(15);
    expect(batchProblem(16)).toMatch(/at most 15 accounts/);
    expect(batchProblem(16)).toMatch(/16 are selected/);
  });
});

describe("summaryParts", () => {
  test("lists only the non-zero outcomes, sent first", () => {
    expect(
      summaryParts({ sent: 3, alreadyActivated: 2, loginOff: 0, noEmail: 1, failed: 1, notAttempted: 0, accountsNotFound: 0 }),
    ).toEqual(["Sent 3", "Already activated 2", "No email 1", "Failed 1"]);
  });
  test("nobody to email", () => {
    expect(summaryParts({ sent: 0, alreadyActivated: 0, loginOff: 0, noEmail: 0, failed: 0, notAttempted: 0 })).toEqual([
      "No contacts on these accounts",
    ]);
  });
  test("mentions accounts that were not found", () => {
    expect(summaryParts({ sent: 1, accountsNotFound: 2 })).toContain("Accounts not found 2");
  });
});

describe("rowsNeedingAttention", () => {
  test("failures first, then the skipped; sent and already-activated rows are left out", () => {
    const rows = [
      { contactName: "A", outcome: "sent" },
      { contactName: "B", outcome: "login_off" },
      { contactName: "C", outcome: "failed" },
      { contactName: "D", outcome: "already_activated" },
      { contactName: "E", outcome: "not_attempted" },
      { contactName: "F", outcome: "no_email" },
    ];
    expect(rowsNeedingAttention(rows).map((r) => r.contactName)).toEqual(["C", "E", "B", "F"]);
  });
  test("copes with a missing list", () => {
    expect(rowsNeedingAttention(undefined)).toEqual([]);
  });
});

describe("requestErrorText", () => {
  test("uses the server's plain reason", () => {
    expect(requestErrorText({ response: { data: { error: "Select at most 15 accounts at a time." } } })).toBe(
      "Select at most 15 accounts at a time.",
    );
  });
  test("falls back when the server could not be reached", () => {
    expect(requestErrorText(new Error("Network Error"))).toMatch(/could not be reached/);
  });
});
