import { useEffect } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";

export function PageHeader({ eyebrow, title, highlight, subtitle, actions }) {
  return (
    <div className="mb-9 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
      <div>
        <div className="flex items-center gap-3">
          <span className="h-px w-8 bg-gold-gradient" />
          <span className="text-[0.62rem] font-semibold uppercase tracking-[0.32em] text-gold-400">
            {eyebrow}
          </span>
        </div>
        <h1 className="mt-4 text-3xl leading-tight text-bone-50 sm:text-[2.6rem]">
          {title} {highlight && <span className="text-gold-gradient italic">{highlight}</span>}
        </h1>
        {subtitle && (
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-bone-400">
            {subtitle}
          </p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-3">{actions}</div>}
    </div>
  );
}

const tones = {
  gold: "border-gold-400/30 bg-gold-400/[0.09] text-gold-300",
  green: "border-emerald-400/25 bg-emerald-400/[0.08] text-emerald-300",
  red: "border-red-400/25 bg-red-400/[0.08] text-red-300",
  blue: "border-sky-400/25 bg-sky-400/[0.08] text-sky-300",
  neutral: "border-white/10 bg-white/[0.04] text-bone-300",
};

export function Badge({ children, tone = "neutral" }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[0.6rem] font-semibold uppercase tracking-[0.16em] ${tones[tone] || tones.neutral}`}
    >
      {children}
    </span>
  );
}

export function statusTone(status) {
  const value = String(status || "").toLowerCase();
  if (["confirmed", "replied", "approved", "active", "completed"].includes(value))
    return "green";
  if (["pending", "new"].includes(value)) return "gold";
  if (["cancelled", "archived", "inactive"].includes(value)) return "red";
  if (["read", "processed"].includes(value)) return "blue";
  return "neutral";
}

export function StatCard({ icon: Icon, label, value, hint }) {
  return (
    <div className="panel group relative overflow-hidden p-5 transition duration-500 hover:-translate-y-1 hover:border-gold-400/35 sm:p-6">
      <div className="pointer-events-none absolute -right-14 -top-16 h-44 w-44 rounded-full bg-gold-500/[0.07] blur-[70px] transition duration-700 group-hover:bg-gold-500/[0.13]" />
      <div className="relative flex items-start justify-between">
        <div>
          <p className="text-[0.62rem] font-semibold uppercase tracking-[0.24em] text-bone-500">
            {label}
          </p>
          <p className="mt-4 text-4xl font-medium tracking-tight text-bone-50">
            {value ?? "—"}
          </p>
          {hint && <p className="mt-2 text-xs text-bone-500">{hint}</p>}
        </div>
        <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-gold-400/25 bg-gold-400/[0.06] text-gold-300">
          <Icon className="h-5 w-5" />
        </span>
      </div>
    </div>
  );
}

export function Modal({ open, onClose, title, subtitle, children, footer, wide }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => event.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-ink-950/90 p-3 backdrop-blur-md sm:p-6"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        className={`panel relative my-auto w-full bg-ink-900/95 p-6 shadow-[0_40px_120px_-40px_rgba(0,0,0,1)] sm:p-8 ${wide ? "max-w-3xl" : "max-w-xl"}`}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="pointer-events-none absolute -right-20 -top-24 h-60 w-60 rounded-full bg-gold-500/[0.08] blur-[90px]" />
        <div className="relative">
          <div className="mb-7 flex items-start justify-between gap-5">
            <div>
              <h2 className="text-2xl text-bone-50 sm:text-3xl">{title}</h2>
              {subtitle && <p className="mt-2 text-sm text-bone-400">{subtitle}</p>}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/10 text-bone-300 transition hover:border-gold-400/50 hover:text-gold-300"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          {children}
          {footer && <div className="mt-8 flex flex-wrap justify-end gap-3">{footer}</div>}
        </div>
      </div>
    </div>
  );
}

export function ConfirmDialog({ open, message, onCancel, onConfirm, loading }) {
  return (
    <Modal
      open={open}
      onClose={onCancel}
      title="Are you sure?"
      subtitle={message}
      footer={
        <>
          <button
            type="button"
            onClick={onCancel}
            className="rounded-full border border-white/12 px-6 py-3 text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-bone-200 transition hover:border-gold-400/50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className="rounded-full bg-red-500/90 px-6 py-3 text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-white transition hover:bg-red-400 disabled:opacity-50"
          >
            {loading ? "Deleting..." : "Delete"}
          </button>
        </>
      }
    >
      <p className="text-sm text-bone-500">This action cannot be undone.</p>
    </Modal>
  );
}

export function EmptyState({ icon: Icon, title, text }) {
  return (
    <div className="flex flex-col items-center justify-center px-5 py-16 text-center">
      {Icon && (
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-gold-400/20 bg-gold-400/[0.05] text-gold-300">
          <Icon className="h-6 w-6" />
        </span>
      )}
      <p className="mt-5 text-lg text-bone-50">{title}</p>
      {text && <p className="mt-2 max-w-sm text-sm text-bone-500">{text}</p>}
    </div>
  );
}

export function Field({ label, children, hint, className = "" }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-2 block text-[0.62rem] font-semibold uppercase tracking-[0.2em] text-bone-300">
        {label}
      </span>
      {children}
      {hint && <span className="mt-2 block text-xs text-bone-500">{hint}</span>}
    </label>
  );
}

export function Pagination({ total, limit, offset, onChange }) {
  if (total <= limit) return null;
  const pages = Math.ceil(total / limit);
  const current = Math.floor(offset / limit) + 1;

  return (
    <div className="flex items-center justify-between border-t border-white/[0.06] px-5 py-4">
      <p className="text-xs text-bone-500">
        Page {current} of {pages} · {total} records
      </p>
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={offset === 0}
          onClick={() => onChange(Math.max(0, offset - limit))}
          className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 text-bone-300 transition hover:border-gold-400/50 disabled:opacity-30"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <button
          type="button"
          disabled={offset + limit >= total}
          onClick={() => onChange(offset + limit)}
          className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 text-bone-300 transition hover:border-gold-400/50 disabled:opacity-30"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

export function Toggle({ checked, onChange, label }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className="flex items-center gap-3"
    >
      <span
        className={`relative h-6 w-11 rounded-full border transition ${checked ? "border-gold-400/60 bg-gold-400/70" : "border-white/10 bg-white/[0.05]"}`}
      >
        <span
          className={`absolute top-1 h-3.5 w-3.5 rounded-full transition-all ${checked ? "left-6 bg-ink-950" : "left-1 bg-bone-400"}`}
        />
      </span>
      {label && <span className="text-xs text-bone-300">{label}</span>}
    </button>
  );
}

export function Toast({ toast, onClose }) {
  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(onClose, 4000);
    return () => clearTimeout(timer);
  }, [toast, onClose]);

  if (!toast) return null;

  return (
    <div className="animate-toast-in fixed bottom-6 right-6 z-[60] flex max-w-sm items-center gap-3 rounded-2xl border border-gold-400/30 bg-ink-900/95 px-5 py-4 text-sm text-bone-100 shadow-[0_20px_60px_-20px_rgba(0,0,0,0.9)] backdrop-blur-xl">
      <span
        className={`h-2 w-2 shrink-0 rounded-full ${toast.type === "error" ? "bg-red-400" : "bg-gold-400"}`}
      />
      <span>{toast.message}</span>
      <button
        type="button"
        onClick={onClose}
        aria-label="Dismiss"
        className="ml-2 text-bone-500 transition hover:text-gold-300"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
