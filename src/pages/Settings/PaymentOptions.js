// Settings → Payment options (go-live #7, Option B).
// Firm admins list the links to their own payment pages (AffiniPay, PayPal,
// ...). Clients see the enabled ones as buttons that open the page in a new
// tab. Nothing secret is stored; staff still mark invoices paid once the
// money arrives.
import React, { useCallback, useEffect, useState } from "react";
import { CreditCard, ExternalLink, Pencil, Plus, Trash2 } from "lucide-react";
import { invoiceAPI } from "../../services/api";
import { useToastContext } from "../../context/ToastContext";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { Label } from "../../components/ui/label";
import { Textarea } from "../../components/ui/textarea";
import { Switch } from "../../components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../components/ui/dialog";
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
import {
  PAYMENT_OPTION_LIMITS as LIMITS,
  hasErrors,
  isSafePaymentLink,
  paymentOptionErrors,
} from "../../lib/paymentOptions";
import logger from "../../lib/logger";
import CpachargeCard from "./CpachargeCard";

const EMPTY = { label: "", url: "", note: "", enabled: true };
const NO_ERRORS = { label: "", url: "", note: "" };

const serverMessage = (err, fallback) => err?.response?.data?.message || fallback;

const formatDate = (value) => {
  if (!value) return "";
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric" });
};

export default function PaymentOptions() {
  const { showToast } = useToastContext();
  const [options, setOptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState(NO_ERRORS);
  const [saving, setSaving] = useState(false);

  const [toDelete, setToDelete] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const res = await invoiceAPI.listPaymentOptions();
      setOptions(res.data?.options || []);
    } catch (err) {
      logger.error("Could not load payment options:", err);
      setLoadError(serverMessage(err, "Could not load payment options. Please try again."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const openAdd = () => {
    setEditingId(null);
    setForm(EMPTY);
    setErrors(NO_ERRORS);
    setFormOpen(true);
  };

  const openEdit = (option) => {
    setEditingId(option._id);
    setForm({ label: option.label, url: option.url, note: option.note || "", enabled: option.enabled !== false });
    setErrors(NO_ERRORS);
    setFormOpen(true);
  };

  const setField = (key) => (e) => {
    const value = e?.target ? e.target.value : e;
    setForm((f) => ({ ...f, [key]: value }));
    if (errors[key]) setErrors((x) => ({ ...x, [key]: "" }));
  };

  const save = async () => {
    const found = paymentOptionErrors(form);
    setErrors(found);
    if (hasErrors(found)) return;
    const body = { label: form.label.trim(), url: form.url.trim(), note: form.note.trim(), enabled: form.enabled };
    setSaving(true);
    try {
      if (editingId) {
        await invoiceAPI.updatePaymentOption(editingId, body);
        showToast({ title: "Payment option saved" });
      } else {
        await invoiceAPI.createPaymentOption(body);
        showToast({ title: "Payment option added" });
      }
      setFormOpen(false);
      await load();
    } catch (err) {
      logger.error("Could not save payment option:", err);
      showToast({ title: serverMessage(err, "Could not save the payment option."), type: "error" });
    } finally {
      setSaving(false);
    }
  };

  const toggleEnabled = async (option, enabled) => {
    setBusyId(option._id);
    try {
      await invoiceAPI.updatePaymentOption(option._id, { enabled });
      setOptions((list) => list.map((o) => (o._id === option._id ? { ...o, enabled } : o)));
      showToast({ title: enabled ? "Clients can now see this option" : "Hidden from clients" });
      load();
    } catch (err) {
      logger.error("Could not change payment option:", err);
      showToast({ title: serverMessage(err, "Could not change the payment option."), type: "error" });
    } finally {
      setBusyId(null);
    }
  };

  const confirmDelete = async () => {
    const option = toDelete;
    setToDelete(null);
    if (!option) return;
    setBusyId(option._id);
    try {
      await invoiceAPI.deletePaymentOption(option._id);
      showToast({ title: "Payment option removed" });
      await load();
    } catch (err) {
      logger.error("Could not remove payment option:", err);
      showToast({ title: serverMessage(err, "Could not remove the payment option."), type: "error" });
    } finally {
      setBusyId(null);
    }
  };

  const openLink = (url) => {
    if (!isSafePaymentLink(url)) return;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const atLimit = options.length >= LIMITS.maxOptions;

  return (
    <div className="w-full max-w-4xl p-4 sm:p-6 flex flex-col gap-6 text-foreground">
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 border border-primary/20">
            <CreditCard size={16} className="text-primary" strokeWidth={1.8} />
          </div>
          <h1 className="text-2xl font-semibold tracking-tight">Payment options</h1>
        </div>
        <p className="text-sm text-muted-foreground pl-11">
          Clients see these options when they pay an invoice. Each opens your payment page in a new tab. Mark
          invoices paid after the payment arrives.
        </p>
      </div>

      {loading && <p className="text-sm text-muted-foreground">Loading payment options…</p>}

      {!loading && loadError && (
        <div className="rounded-xl border border-destructive/40 bg-destructive/5 p-4 flex items-center justify-between gap-4">
          <p className="text-sm">{loadError}</p>
          <Button variant="outline" size="sm" onClick={load}>Try again</Button>
        </div>
      )}

      {!loading && !loadError && options.length === 0 && (
        <div className="rounded-xl border border-dashed border-border p-8 flex flex-col items-center gap-3 text-center">
          <p className="text-sm text-muted-foreground">
            No payment options yet. Clients won't see a Pay button until you add one.
          </p>
          <Button onClick={openAdd}>
            <Plus size={16} className="mr-1.5" /> Add payment option
          </Button>
        </div>
      )}

      {!loading && !loadError && options.length > 0 && (
        <>
          <ul className="rounded-xl border border-border divide-y divide-border bg-card">
            {options.map((o) => (
              <li key={o._id} className="p-4 flex flex-col sm:flex-row sm:items-start gap-3">
                <div className="flex items-center gap-2 sm:pt-0.5">
                  <Switch
                    checked={o.enabled !== false}
                    disabled={busyId === o._id}
                    onCheckedChange={(v) => toggleEnabled(o, v)}
                    aria-label={`Show "${o.label}" to clients`}
                  />
                  <span className="text-xs text-muted-foreground w-7">{o.enabled !== false ? "On" : "Off"}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm">{o.label}</p>
                  <p className="text-xs text-muted-foreground truncate" title={o.url}>{o.url}</p>
                  {o.note && <p className="text-xs mt-1">{o.note}</p>}
                  {(o.updatedByName || o.updatedAt) && (
                    <p className="text-[11px] text-muted-foreground mt-1">
                      Last changed {formatDate(o.updatedAt)}
                      {o.updatedByName ? ` by ${o.updatedByName}` : ""}
                    </p>
                  )}
                </div>
                <div className="flex gap-2 shrink-0">
                  <Button variant="outline" size="sm" onClick={() => openLink(o.url)}>
                    <ExternalLink size={14} className="mr-1" /> Open
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => openEdit(o)} disabled={busyId === o._id}>
                    <Pencil size={14} className="mr-1" /> Edit
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => setToDelete(o)} disabled={busyId === o._id}>
                    <Trash2 size={14} className="mr-1" /> Delete
                  </Button>
                </div>
              </li>
            ))}
          </ul>
          <div className="flex items-center justify-end gap-3">
            {atLimit && (
              <span className="text-xs text-muted-foreground">A firm can have up to {LIMITS.maxOptions} payment options.</span>
            )}
            <Button onClick={openAdd} disabled={atLimit}>
              <Plus size={16} className="mr-1.5" /> Add payment option
            </Button>
          </div>
        </>
      )}

      <CpachargeCard />

      <Dialog open={formOpen} onOpenChange={(v) => !saving && setFormOpen(v)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingId ? "Edit payment option" : "Add payment option"}</DialogTitle>
            <DialogDescription>Clients open this link to pay. Use the payment page link from your payment provider.</DialogDescription>
          </DialogHeader>

          <div className="flex flex-col gap-4 py-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="po-label">Label (button text clients see)</Label>
              <Input id="po-label" value={form.label} maxLength={LIMITS.labelMax} onChange={setField("label")}
                placeholder="Pay by card or bank (AffiniPay)" />
              {errors.label && <p className="text-xs text-destructive">{errors.label}</p>}
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="po-url">Payment link</Label>
              <Input id="po-url" type="url" value={form.url} maxLength={LIMITS.urlMax} onChange={setField("url")}
                placeholder="https://secure.affinipay.com/pay/..." />
              {errors.url && <p className="text-xs text-destructive">{errors.url}</p>}
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="po-note">Note to client (optional)</Label>
              <Textarea id="po-note" rows={2} value={form.note} maxLength={LIMITS.noteMax} onChange={setField("note")}
                placeholder="Please enter your invoice number on the payment page." />
              <div className="flex justify-between">
                <p className="text-xs text-destructive">{errors.note}</p>
                <p className="text-[11px] text-muted-foreground">{form.note.length}/{LIMITS.noteMax}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Switch id="po-enabled" checked={form.enabled} onCheckedChange={setField("enabled")} />
              <Label htmlFor="po-enabled">Show to clients</Label>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setFormOpen(false)} disabled={saving}>Cancel</Button>
            <Button onClick={save} disabled={saving}>{saving ? "Saving…" : "Save"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={Boolean(toDelete)} onOpenChange={(v) => !v && setToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove this payment option?</AlertDialogTitle>
            <AlertDialogDescription>
              Clients will no longer see "{toDelete?.label}".
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete}>Remove</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
