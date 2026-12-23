// Accounts list → Activate from file (v1.108.0).
//
// Upload a CSV / Excel file (or paste emails) → the server previews what
// will happen (nothing changes) → Send: for each matched contact, Login is
// turned on for all their accounts and the activation email goes out. Sent
// in groups of SEND_GROUP so progress shows; Stop halts after the current
// group; the firm mailbox being disconnected stops it too. Afterwards the
// full result can be downloaded as a CSV.
//
// v1.110.0: mode="welcome" is the same dialog for Send welcome email - the
// portal welcome email (account-contact v1.26.0), sent before activation; it
// changes no settings.
//
// v1.114.0: emails the mail service refuses for sending too fast
// (RATE_LIMITED, 60 a minute per firm) are waited for and sent again.
import React, { useRef, useState } from "react";
import { FileUp, Loader2, X, Download } from "lucide-react";
import { accountsAPI } from "../../services/api";
import {
  SEND_GROUP,
  MAX_FILE_EMAILS,
  emailsFromFile,
  extractEmails,
  listProblem,
  groups,
  previewParts,
  resultParts,
  reportCsv,
  OUTCOME_LABELS,
} from "./activationFile";

const errorText = (err) =>
  err?.response?.data?.error || "The server could not be reached. Please try again.";

const SKIPPED = ["failed", "not_attempted", "multiple", "not_found", "no_accounts", "already_welcomed", "already_activated", "invalid", "duplicate"];

// What differs between Activate from file and Send welcome email.
const MODES = {
  activation: {
    title: "Activate clients from a file",
    subtitle: `Turns on Login, Notify and Email sync and sends the activation email · up to ${MAX_FILE_EMAILS} emails per file`,
    preview: (list) => accountsAPI.previewActivationByEmail(list),
    send: (list) => accountsAPI.sendActivationByEmail(list),
    sendLabel: (n) => `Turn on access and send (${n})`,
    nothing: "None of these emails can be sent an activation email.",
    report: "activation-results.csv",
  },
  welcome: {
    title: "Send the welcome email from a file",
    subtitle: `Sends the new-portal welcome email, before the activation email · up to ${MAX_FILE_EMAILS} emails per file`,
    preview: (list) => accountsAPI.previewWelcomeByEmail(list),
    send: (list) => accountsAPI.sendWelcomeByEmail(list),
    sendLabel: (n) => `Send welcome email (${n})`,
    nothing: "None of these emails can be sent a welcome email.",
    report: "welcome-results.csv",
  },
};

function RowList({ rows }) {
  if (!rows.length) return null;
  return (
    <ul className="divide-y divide-border rounded-xl border border-border">
      {rows.map((r, i) => (
        <li key={`${r.email}-${i}`} className="px-3 py-2">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate font-medium text-foreground">{r.email}</span>
            <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
              {OUTCOME_LABELS[r.outcome] || r.outcome}
            </span>
          </div>
          {(r.contactName || r.reason) && (
            <p className="mt-0.5 text-xs text-muted-foreground">
              {[r.contactName, r.reason].filter(Boolean).join(" - ")}
            </p>
          )}
        </li>
      ))}
    </ul>
  );
}

// Rate-limit retry (v1.114.0). The mail service's window is one minute, so a
// 65-second wait always starts a fresh one.
const RETRY_WAIT_SECONDS = 65;
const MAX_IDLE_WAITS = 3;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export default function ActivationFromFile({ onClose, onDone, mode = "activation", retryWaitSeconds = RETRY_WAIT_SECONDS }) {
  const M = MODES[mode] || MODES.activation;
  const [waiting, setWaiting] = useState(0); // seconds left in a rate-limit pause
  const [phase, setPhase] = useState("choose"); // choose | checking | preview | sending | done
  const [pasted, setPasted] = useState("");
  const [fileName, setFileName] = useState("");
  const [preview, setPreview] = useState(null);
  const [results, setResults] = useState([]);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [error, setError] = useState("");
  const stopRef = useRef(false);
  const fileInput = useRef(null);

  const busy = phase === "checking" || phase === "sending";

  const check = async (list) => {
    setError("");
    const problem = listProblem(list);
    if (problem) {
      setError(problem);
      return;
    }
    setPhase("checking");
    try {
      const { data } = await M.preview(list);
      setPreview(data);
      setPhase("preview");
    } catch (err) {
      setError(errorText(err));
      setPhase("choose");
    }
  };

  const onFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setFileName(file.name);
    try {
      await check(await emailsFromFile(file));
    } catch {
      setError("The file could not be read. Use a CSV or Excel (.xlsx) file.");
    }
  };

  // Counts down `seconds`, one tick a second; ends early when Stop is pressed.
  const pause = async (seconds) => {
    for (let left = seconds; left > 0 && !stopRef.current; left--) {
      setWaiting(left);
      await sleep(1000);
    }
    setWaiting(0);
  };

  // v1.114.0: the mail service sends at most 60 emails a minute per firm and
  // refuses the rest (code RATE_LIMITED). A refused email changed nothing on
  // the server (not marked welcomed / activated), so it is safe to send again:
  // wait for the minute to pass, then send just those emails, ahead of the
  // rest. Three waits in a row that send nothing → stop and say so.
  const send = async () => {
    const ready = preview.results.filter((r) => r.outcome === "ready").map((r) => r.email);
    const skipped = preview.results.filter((r) => r.outcome !== "ready");
    const queue = groups(ready, SEND_GROUP);
    stopRef.current = false;
    setResults(skipped);
    setProgress({ done: 0, total: ready.length });
    setPhase("sending");
    setError("");

    let collected = [...skipped];
    let done = 0;
    let idleWaits = 0;
    const notAttempted = (emails, reason) => emails.map((email) => ({ email, outcome: "not_attempted", reason }));

    while (queue.length) {
      if (stopRef.current) {
        collected = [...collected, ...notAttempted(queue.flat(), "Stopped before sending.")];
        break;
      }
      const part = queue.shift();
      try {
        const { data } = await M.send(part);
        const limited = data.results.filter((r) => r.outcome === "failed" && r.code === "RATE_LIMITED");
        const settled = data.results.filter((r) => !limited.includes(r));
        collected = [...collected, ...settled];
        done += settled.length;
        setResults(collected);
        setProgress({ done, total: ready.length });

        // The firm's mailbox is not connected: the rest would fail too.
        if (data.results.some((r) => r.code === "NO_MAILBOX")) {
          collected = [
            ...collected,
            ...notAttempted(
              [...limited.map((r) => r.email), ...queue.flat()],
              "Not sent: the firm's email account needs to be reconnected first (Settings → Email).",
            ),
          ];
          break;
        }

        if (!limited.length) {
          idleWaits = 0;
          continue;
        }
        idleWaits = settled.some((r) => r.outcome === "sent") ? 0 : idleWaits + 1;
        if (idleWaits > MAX_IDLE_WAITS) {
          collected = [...collected, ...limited, ...notAttempted(queue.flat(), "Stopped: the mail service kept refusing emails.")];
          setError(
            "The mail service kept refusing emails for several minutes, so sending stopped. Wait a few minutes, then send the same file again - clients who already got the email are skipped.",
          );
          break;
        }
        queue.unshift(limited.map((r) => r.email));
        await pause(retryWaitSeconds);
      } catch (err) {
        collected = [...collected, ...notAttempted([...part, ...queue.flat()], errorText(err))];
        setError(`Sending stopped: ${errorText(err)}`);
        break;
      }
    }
    setResults(collected);
    setPhase("done");
    onDone?.();
  };

  const download = () => {
    const blob = new Blob([reportCsv(results)], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = M.report;
    a.click();
    URL.revokeObjectURL(url);
  };

  const close = () => {
    if (!busy) onClose?.();
  };

  const readyCount = preview?.summary?.ready || 0;
  const turnsOn = (preview?.results || []).reduce((n, r) => n + (r.outcome === "ready" ? r.accountsChanging || 0 : 0), 0);
  const sorted = (rows) => [...rows].sort((a, b) => SKIPPED.indexOf(a.outcome) - SKIPPED.indexOf(b.outcome));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
      <div className="absolute inset-0 bg-background/70 backdrop-blur-sm" onClick={close} />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="activation-file-title"
        className="relative w-full max-w-xl overflow-hidden rounded-2xl border border-border bg-card text-card-foreground shadow-2xl animate-in fade-in zoom-in-95 duration-200"
      >
        <div className="flex items-center gap-3 border-b border-border px-6 py-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
            <FileUp className="h-5 w-5 text-primary" />
          </div>
          <div className="flex-1">
            <h3 id="activation-file-title" className="text-base font-semibold text-foreground">
              {M.title}
            </h3>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {M.subtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={close}
            disabled={busy}
            aria-label="Close"
            className="rounded-md p-1 text-muted-foreground hover:bg-muted disabled:opacity-50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[60vh] space-y-4 overflow-y-auto px-6 py-5 text-sm">
          {(phase === "choose" || phase === "checking") && (
            <>
              <p className="text-muted-foreground">
                Upload a CSV or Excel file with your clients' email addresses (any column), or paste them below. Nothing is
                changed until you press Send.
              </p>
              <input
                ref={fileInput}
                type="file"
                accept=".csv,.txt,.xlsx,.xls"
                className="hidden"
                data-testid="activation-file-input"
                onChange={onFile}
              />
              <button
                type="button"
                disabled={busy}
                onClick={() => fileInput.current?.click()}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-border px-4 py-6 text-foreground hover:bg-muted disabled:opacity-50"
              >
                <FileUp className="h-4 w-4" />
                {fileName ? `Choose another file (${fileName})` : "Choose a CSV or Excel file"}
              </button>
              <div className="space-y-2">
                <label htmlFor="activation-paste" className="text-xs text-muted-foreground">
                  Or paste email addresses
                </label>
                <textarea
                  id="activation-paste"
                  rows={4}
                  value={pasted}
                  disabled={busy}
                  onChange={(e) => setPasted(e.target.value)}
                  placeholder="ann@example.com&#10;bob@example.com"
                  className="w-full rounded-lg border border-border bg-background p-2 text-sm text-foreground"
                />
              </div>
            </>
          )}

          {phase === "preview" && preview && (
            <>
              <p className="font-medium text-foreground">{previewParts(preview.summary).join(" · ") || "Nothing to send"}</p>
              {readyCount > 0 && mode === "welcome" ? (
                <p className="text-muted-foreground">
                  Send emails the new-portal welcome email to {readyCount} client{readyCount === 1 ? "" : "s"}. Nothing else
                  changes - Login stays as it is. Send the activation email afterwards with Activate from file.
                </p>
              ) : readyCount > 0 ? (
                <p className="text-muted-foreground">
                  Send turns on <b className="text-foreground">Login, Notify and Email sync</b> for {readyCount} client
                  {readyCount === 1 ? "" : "s"} on all their accounts
                  {turnsOn ? ` (${turnsOn} account${turnsOn === 1 ? "" : "s"} will change)` : ""} and emails each an activation
                  link. Other contacts on the same accounts are not changed.
                </p>
              ) : (
                <p className="text-muted-foreground">{M.nothing}</p>
              )}
              <RowList rows={sorted(preview.results.filter((r) => r.outcome !== "ready"))} />
            </>
          )}

          {(phase === "sending" || phase === "done") && (
            <>
              <div className="space-y-1">
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>{phase === "sending" ? "Sending…" : "Finished"}</span>
                  <span>
                    {progress.done} of {progress.total}
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-muted">
                  <div
                    role="progressbar"
                    aria-valuenow={progress.done}
                    aria-valuemax={progress.total}
                    className="h-full bg-primary transition-all"
                    style={{ width: `${progress.total ? (100 * progress.done) / progress.total : 100}%` }}
                  />
                </div>
              </div>
              {phase === "sending" && waiting > 0 && (
                <p role="status" className="rounded-xl border border-border bg-muted/50 p-3 text-muted-foreground">
                  Waiting {waiting} s - the mail service sends at most 60 emails a minute. The rest go out
                  automatically; keep this window open.
                </p>
              )}
              {phase === "done" && (
                <>
                  <p className="font-medium text-foreground">{resultParts(results).join(" · ")}</p>
                  <RowList rows={sorted(results.filter((r) => r.outcome !== "sent"))} />
                  <p className="text-xs text-muted-foreground">
                    Clients who were sent an email now show as Pending in the Status filter.
                  </p>
                </>
              )}
            </>
          )}

          {error && (
            <p role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-foreground">
              {error}
            </p>
          )}
        </div>

        <div className="flex justify-end gap-2 border-t border-border px-6 py-4">
          {(phase === "choose" || phase === "checking") && (
            <>
              <button type="button" onClick={close} disabled={busy} className="rounded-lg border border-border px-4 py-2 text-sm font-medium text-foreground hover:bg-muted disabled:opacity-50">
                Cancel
              </button>
              <button
                type="button"
                onClick={() => check(extractEmails(pasted))}
                disabled={busy || !pasted.trim()}
                className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
              >
                {phase === "checking" && <Loader2 className="h-4 w-4 animate-spin" />}
                {phase === "checking" ? "Checking…" : "Check pasted emails"}
              </button>
            </>
          )}
          {phase === "preview" && (
            <>
              <button
                type="button"
                onClick={() => {
                  setPreview(null);
                  setPhase("choose");
                }}
                className="rounded-lg border border-border px-4 py-2 text-sm font-medium text-foreground hover:bg-muted"
              >
                Back
              </button>
              <button
                type="button"
                onClick={send}
                disabled={readyCount === 0}
                className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
              >
                {M.sendLabel(readyCount)}
              </button>
            </>
          )}
          {phase === "sending" && (
            <button
              type="button"
              onClick={() => {
                stopRef.current = true;
              }}
              className="inline-flex items-center gap-2 rounded-lg border border-border px-4 py-2 text-sm font-medium text-foreground hover:bg-muted"
            >
              <Loader2 className="h-4 w-4 animate-spin" />
              {waiting > 0 ? "Stop" : "Stop after this group"}
            </button>
          )}
          {phase === "done" && (
            <>
              <button type="button" onClick={download} className="inline-flex items-center gap-2 rounded-lg border border-border px-4 py-2 text-sm font-medium text-foreground hover:bg-muted">
                <Download className="h-4 w-4" />
                Download report
              </button>
              <button type="button" onClick={close} className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90">
                Done
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
