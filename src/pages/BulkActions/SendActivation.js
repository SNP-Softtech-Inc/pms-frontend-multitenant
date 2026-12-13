// Accounts list → More actions → Send activation emails (v1.107.0).
//
// Confirm → send (the server works through the batch, seconds for 15
// accounts) → summary of every contact who was not sent an email and why.
// Nothing is sent until the admin presses Send; more than 15 accounts cannot
// be sent at all (the server refuses too).
import React, { useState } from "react";
import { MailPlus, Loader2, X } from "lucide-react";
import { accountsAPI } from "../../services/api";
import {
  MAX_ACTIVATION_ACCOUNTS,
  batchProblem,
  summaryParts,
  rowsNeedingAttention,
  requestErrorText,
  OUTCOME_LABELS,
} from "./bulkActivation";

export default function SendActivation({ accountIds = [], onClose, onDone }) {
  const [phase, setPhase] = useState("confirm"); // confirm | sending | done
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  const problem = batchProblem(accountIds.length);
  const sending = phase === "sending";

  const send = async () => {
    if (problem || sending) return;
    setPhase("sending");
    setError("");
    try {
      const { data } = await accountsAPI.sendActivationEmails(accountIds);
      setResult(data);
      setPhase("done");
      onDone?.(data);
    } catch (err) {
      setError(requestErrorText(err));
      setPhase("confirm");
    }
  };

  const close = () => {
    if (!sending) onClose?.();
  };

  const attention = rowsNeedingAttention(result?.results);
  const count = accountIds.length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
      <div className="absolute inset-0 bg-background/70 backdrop-blur-sm" onClick={close} />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="send-activation-title"
        className="relative w-full max-w-lg overflow-hidden rounded-2xl border border-border bg-card text-card-foreground shadow-2xl animate-in fade-in zoom-in-95 duration-200"
      >
        <div className="flex items-center gap-3 border-b border-border px-6 py-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
            <MailPlus className="h-5 w-5 text-primary" />
          </div>
          <div className="flex-1">
            <h3 id="send-activation-title" className="text-base font-semibold text-foreground">
              Send activation emails
            </h3>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {count} account{count === 1 ? "" : "s"} selected · up to {MAX_ACTIVATION_ACCOUNTS} at a time
            </p>
          </div>
          <button
            type="button"
            onClick={close}
            disabled={sending}
            aria-label="Close"
            className="rounded-md p-1 text-muted-foreground hover:bg-muted disabled:opacity-50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[60vh] space-y-4 overflow-y-auto px-6 py-5 text-sm">
          {phase !== "done" && (
            <>
              {problem ? (
                <p className="rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-foreground">{problem}</p>
              ) : (
                <div className="space-y-2 text-muted-foreground">
                  <p>
                    An activation email goes to every contact on these accounts who has <b className="text-foreground">Login on</b>,{" "}
                    <b className="text-foreground">is not activated yet</b> and <b className="text-foreground">has an email address</b>.
                    Everyone else is skipped and listed afterwards.
                  </p>
                  <p>Each email has a new link; any earlier activation link for that contact stops working. The Login checkbox is not changed.</p>
                </div>
              )}
              {error && (
                <p role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-foreground">
                  {error}
                </p>
              )}
            </>
          )}

          {phase === "done" && result && (
            <>
              <p className="font-medium text-foreground">{summaryParts(result.summary).join(" · ")}</p>
              {attention.length > 0 ? (
                <div className="space-y-2">
                  <p className="text-muted-foreground">Not sent:</p>
                  <ul className="divide-y divide-border rounded-xl border border-border">
                    {attention.map((r) => (
                      <li key={r.contactId} className="px-3 py-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-medium text-foreground">{r.contactName}</span>
                          <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
                            {OUTCOME_LABELS[r.outcome]}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {(r.accounts || []).join(", ")}
                          {r.reason ? ` - ${r.reason}` : ""}
                        </p>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
              <p className="text-xs text-muted-foreground">
                Contacts who were sent an email now show as Pending in the Status filter. Select the next batch when you're ready.
              </p>
            </>
          )}
        </div>

        <div className="flex justify-end gap-2 border-t border-border px-6 py-4">
          {phase === "done" ? (
            <button
              type="button"
              onClick={close}
              className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
            >
              Done
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={close}
                disabled={sending}
                className="rounded-lg border border-border px-4 py-2 text-sm font-medium text-foreground hover:bg-muted disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={send}
                disabled={Boolean(problem) || sending}
                className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
              >
                {sending && <Loader2 className="h-4 w-4 animate-spin" />}
                {sending ? "Sending…" : "Send activation emails"}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
