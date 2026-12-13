// Settings → Payment options → CPACharge automatic payments (Option C,
// staging, 2026-12-12). A firm admin connects the firm's own CPACharge
// account with its secret key. The server checks the key with CPACharge,
// stores it encrypted and never sends it back - this card only ever shows
// "••••1234". Every 2 minutes the server reads new CPACharge payments and
// marks the invoices named in their reference paid; payments it cannot
// apply safely are listed here for staff.
import React, { useCallback, useEffect, useState } from "react";
import { CheckCircle2, KeyRound, RefreshCw, Unplug } from "lucide-react";
import { invoiceAPI } from "../../services/api";
import { useToastContext } from "../../context/ToastContext";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { Label } from "../../components/ui/label";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "../../components/ui/alert-dialog";
import logger from "../../lib/logger";

const serverMessage = (err, fallback) => err?.response?.data?.message || fallback;

const STATUS_TEXT = {
  unmatched: "No invoice reference",
  needs_review: "Needs review",
  attention: "Voided or refunded",
};

const money = (n) =>
  Number(n || 0).toLocaleString("en-US", { style: "currency", currency: "USD" });

const when = (value) => {
  if (!value) return "";
  const d = new Date(value);
  return Number.isNaN(d.getTime())
    ? ""
    : d.toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
};

export default function CpachargeCard() {
  const { showToast } = useToastContext();
  const [state, setState] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [secretKey, setSecretKey] = useState("");
  const [accountId, setAccountId] = useState("");
  const [accounts, setAccounts] = useState([]);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [checking, setChecking] = useState(false);
  const [confirmDisconnect, setConfirmDisconnect] = useState(false);
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const res = await invoiceAPI.getCpacharge();
      setState(res.data || null);
    } catch (err) {
      logger.error("Could not load CPACharge settings:", err);
      setLoadError(serverMessage(err, "Could not load CPACharge settings."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const connection = state?.connection || null;
  const payments = state?.payments || [];

  const connect = async () => {
    if (saving) return;
    const key = secretKey.trim();
    if (!key) {
      showToast({ title: "Enter the CPACharge secret key.", type: "error" });
      return;
    }
    setSaving(true);
    try {
      const res = await invoiceAPI.connectCpacharge({ secretKey: key, accountId });
      setSecretKey("");
      setEditing(false);
      setState(res.data || null);
      setAccounts(res.data?.connection?.accounts || []);
      showToast({ title: "CPACharge connected" });
    } catch (err) {
      logger.error("Could not connect CPACharge:", err?.response?.status);
      showToast({ title: serverMessage(err, "Could not connect CPACharge."), type: "error" });
    } finally {
      setSaving(false);
    }
  };

  const checkNow = async () => {
    if (checking) return;
    setChecking(true);
    try {
      const res = await invoiceAPI.checkCpachargeNow();
      setState(res.data || null);
      showToast({ title: res.data?.connection?.lastError ? "Check finished with a problem" : "Checked CPACharge" });
    } catch (err) {
      showToast({ title: serverMessage(err, "Could not check CPACharge."), type: "error" });
    } finally {
      setChecking(false);
    }
  };

  const disconnect = async () => {
    setConfirmDisconnect(false);
    try {
      await invoiceAPI.disconnectCpacharge();
      setAccounts([]);
      setAccountId("");
      showToast({ title: "CPACharge disconnected" });
      await load();
    } catch (err) {
      showToast({ title: serverMessage(err, "Could not disconnect CPACharge."), type: "error" });
    }
  };

  const dismiss = async (payment) => {
    setBusyId(payment._id);
    try {
      await invoiceAPI.dismissCpachargePayment(payment._id);
      setState((s) => ({ ...s, payments: (s?.payments || []).filter((p) => p._id !== payment._id) }));
    } catch (err) {
      showToast({ title: serverMessage(err, "Could not update this payment."), type: "error" });
    } finally {
      setBusyId(null);
    }
  };

  const showForm = !connection || editing;

  return (
    <section className="rounded-xl border border-border bg-card p-4 sm:p-5 flex flex-col gap-4" aria-labelledby="cpacharge-title">
      <div className="flex flex-col gap-1">
        <h2 id="cpacharge-title" className="text-lg font-semibold">CPACharge automatic payments</h2>
        <p className="text-sm text-muted-foreground">
          Connect your CPACharge account and invoices paid through it are marked paid automatically, usually within
          2 minutes. Payments without an invoice reference are listed below for you to record.
        </p>
      </div>

      {loading && <p className="text-sm text-muted-foreground">Loading…</p>}

      {!loading && loadError && (
        <div className="rounded-lg border border-destructive/40 bg-destructive/5 p-3 flex items-center justify-between gap-4">
          <p className="text-sm">{loadError}</p>
          <Button variant="outline" size="sm" onClick={load}>Try again</Button>
        </div>
      )}

      {!loading && !loadError && state && !state.available && (
        <p className="text-sm text-muted-foreground">CPACharge connection isn't set up on this server yet.</p>
      )}

      {!loading && !loadError && state?.available && connection && !editing && (
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2 text-sm">
            <CheckCircle2 size={16} className="text-green-600" />
            <span>
              Connected{connection.merchantName ? ` to ${connection.merchantName}` : ""} · key {connection.keyHint}
            </span>
          </div>
          <p className="text-xs text-muted-foreground">
            {connection.lastCheckedAt ? `Last checked ${when(connection.lastCheckedAt)}` : "Not checked yet"}
          </p>
          {connection.lastError && (
            <p role="alert" className="text-sm text-destructive">{connection.lastError}</p>
          )}
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={checkNow} disabled={checking}>
              <RefreshCw size={14} className={`mr-1 ${checking ? "animate-spin" : ""}`} />
              {checking ? "Checking…" : "Check now"}
            </Button>
            <Button variant="outline" size="sm" onClick={() => setEditing(true)}>
              <KeyRound size={14} className="mr-1" /> Replace key
            </Button>
            <Button variant="outline" size="sm" onClick={() => setConfirmDisconnect(true)}>
              <Unplug size={14} className="mr-1" /> Disconnect
            </Button>
          </div>
        </div>
      )}

      {!loading && !loadError && state?.available && showForm && (
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="cpacharge-key">CPACharge secret key</Label>
            <Input
              id="cpacharge-key"
              type="password"
              autoComplete="off"
              spellCheck={false}
              value={secretKey}
              maxLength={300}
              onChange={(e) => setSecretKey(e.target.value)}
              placeholder="From CPACharge → Settings → Developers"
            />
            <p className="text-xs text-muted-foreground">
              Stored encrypted. It is never shown again, here or anywhere else.
            </p>
          </div>
          {accounts.length > 0 && (
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="cpacharge-account">Only payments into (optional)</Label>
              <select
                id="cpacharge-account"
                className="h-9 rounded-md border border-input bg-background px-3 text-sm"
                value={accountId}
                onChange={(e) => setAccountId(e.target.value)}
              >
                <option value="">Any account</option>
                {accounts.map((a) => (
                  <option key={a.id} value={a.id}>{a.name || a.id}{a.trust ? " (trust)" : ""}</option>
                ))}
              </select>
            </div>
          )}
          <div className="flex gap-2">
            <Button onClick={connect} disabled={saving}>{saving ? "Checking key…" : "Connect"}</Button>
            {connection && (
              <Button variant="outline" onClick={() => { setEditing(false); setSecretKey(""); }} disabled={saving}>
                Cancel
              </Button>
            )}
          </div>
        </div>
      )}

      {!loading && !loadError && payments.length > 0 && (
        <div className="flex flex-col gap-2">
          <h3 className="text-sm font-medium">Payments that need a look</h3>
          <ul className="rounded-lg border border-border divide-y divide-border">
            {payments.map((p) => (
              <li key={p._id} className="p-3 flex flex-col sm:flex-row sm:items-center gap-2">
                <div className="flex-1 min-w-0 text-sm">
                  <p>
                    <span className="font-medium">{money(p.amount)}</span>
                    {p.method ? ` · ${p.method}` : ""}
                    {p.paidAt ? ` · ${when(p.paidAt)}` : ""}
                    <span className="ml-2 text-xs rounded bg-muted px-1.5 py-0.5">{STATUS_TEXT[p.status] || p.status}</span>
                  </p>
                  {p.reason && <p className="text-xs text-muted-foreground">{p.reason}</p>}
                  <p className="text-[11px] text-muted-foreground truncate">
                    CPACharge {p.transactionId}{p.reference ? ` · reference "${p.reference}"` : ""}
                  </p>
                </div>
                <Button variant="outline" size="sm" onClick={() => dismiss(p)} disabled={busyId === p._id}>
                  Done
                </Button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <AlertDialog open={confirmDisconnect} onOpenChange={(v) => !v && setConfirmDisconnect(false)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Disconnect CPACharge?</AlertDialogTitle>
            <AlertDialogDescription>
              The secret key is deleted and invoices are no longer marked paid automatically. Payments already
              recorded stay as they are.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={disconnect}>Disconnect</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
