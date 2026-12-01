import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  Inbox,
  Mail,
  MailCheck,
  Phone,
  Search,
  Trash2,
} from "lucide-react";

import { api } from "../api";
import {
  Badge,
  ConfirmDialog,
  EmptyState,
  PageHeader,
  Pagination,
  statusTone,
} from "../components/UI";
import { formatDateTime, initials } from "../utils";

const statuses = ["new", "read", "replied", "archived"];
const limit = 12;

export default function Enquiries({ notify }) {
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [offset, setOffset] = useState(0);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    api
      .list("enquiries", { search, status, limit, offset })
      .then((data) => {
        setItems(data.items);
        setTotal(data.total);
      })
      .catch((error) => notify(error.message, "error"))
      .finally(() => setLoading(false));
  }, [search, status, offset, notify]);

  useEffect(() => {
    load();
  }, [load]);

  const changeStatus = async (enquiry, nextStatus) => {
    try {
      const updated = await api.update("enquiries", enquiry.id, {
        status: nextStatus,
      });
      setSelected(updated);
      notify(`Enquiry marked ${nextStatus}.`);
      load();
    } catch (error) {
      notify(error.message, "error");
    }
  };

  const confirmDelete = async () => {
    setBusy(true);
    try {
      await api.remove("enquiries", deleting.id);
      notify("Enquiry deleted.");
      setDeleting(null);
      setSelected(null);
      load();
    } catch (error) {
      notify(error.message, "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader
        eyebrow="Operations"
        title="Client"
        highlight="Enquiries."
        subtitle="Every message sent from the website, ready for your team to follow up."
      />

      <div className="panel overflow-hidden">
        <div className="flex flex-col gap-4 border-b border-white/[0.07] p-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative w-full lg:max-w-sm">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-gold-400" />
            <input
              className="field pl-11"
              placeholder="Search messages..."
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setOffset(0);
              }}
            />
          </div>
          <div className="no-scrollbar flex gap-2 overflow-x-auto">
            {["", ...statuses].map((item) => (
              <button
                key={item || "all"}
                type="button"
                onClick={() => {
                  setStatus(item);
                  setOffset(0);
                }}
                className={`shrink-0 rounded-full border px-4 py-2 text-[0.6rem] font-semibold uppercase tracking-[0.16em] transition ${
                  status === item
                    ? "border-gold-400 bg-gold-gradient text-ink-950"
                    : "border-white/10 text-bone-400 hover:border-gold-400/40 hover:text-gold-300"
                }`}
              >
                {item || "All"}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <p className="px-6 py-16 text-center text-sm text-bone-500">Loading enquiries...</p>
        ) : items.length ? (
          <div className="divide-y divide-white/[0.05]">
            {items.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelected(item)}
                className="flex w-full flex-wrap items-start gap-4 px-6 py-5 text-left transition hover:bg-white/[0.025]"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-gold-400/20 bg-gold-400/[0.05] text-[0.6rem] text-gold-300">
                  {initials(item.name)}
                </span>
                <div className="min-w-[200px] flex-1">
                  <div className="flex flex-wrap items-center gap-3">
                    <p className="text-sm text-bone-50">{item.name}</p>
                    <Badge tone={statusTone(item.status)}>{item.status}</Badge>
                    <span className="text-[0.62rem] text-bone-500">
                      {formatDateTime(item.created_at)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-bone-500">
                    {item.phone} {item.email && `· ${item.email}`}
                  </p>
                  <p className="mt-2 line-clamp-2 max-w-3xl text-sm leading-relaxed text-bone-300/80">
                    {item.message}
                  </p>
                </div>
                <Mail className="h-4 w-4 shrink-0 text-gold-400/60" />
              </button>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={Inbox}
            title="No enquiries found"
            text="Messages from the contact form will appear here."
          />
        )}
        <Pagination total={total} limit={limit} offset={offset} onChange={setOffset} />
      </div>

      <div className="mt-4 flex items-center gap-3 rounded-2xl border border-gold-400/15 bg-gold-400/[0.04] px-6 py-4 text-sm text-bone-300">
        <MailCheck className="h-4 w-4 text-gold-300" />
        Mark messages as replied once your team has followed up.
      </div>

      <ConfirmDialog
        open={Boolean(deleting)}
        message={`Delete the enquiry from ${deleting?.name || ""}?`}
        onCancel={() => setDeleting(null)}
        onConfirm={confirmDelete}
        loading={busy}
      />

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-ink-950/90 p-4 backdrop-blur-md">
          <div className="panel relative my-auto w-full max-w-2xl bg-ink-900/95 p-7 sm:p-9">
            <div className="flex items-start justify-between gap-5">
              <div>
                <p className="text-[0.6rem] font-semibold uppercase tracking-[0.28em] text-gold-400">
                  Enquiry #{selected.id}
                </p>
                <h2 className="mt-3 text-3xl text-bone-50">{selected.name}</h2>
                <p className="mt-2 text-xs text-bone-500">
                  {formatDateTime(selected.created_at)} · {selected.service}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 text-bone-300 transition hover:border-gold-400/50"
              >
                ✕
              </button>
            </div>

            <div className="mt-7 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-5">
              <p className="whitespace-pre-wrap text-sm leading-7 text-bone-200">
                {selected.message}
              </p>
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <a
                href={`tel:${selected.phone}`}
                className="flex items-center gap-3 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4 text-sm text-bone-200 transition hover:border-gold-400/40"
              >
                <Phone className="h-4 w-4 text-gold-300" /> {selected.phone}
              </a>
              {selected.email && (
                <a
                  href={`mailto:${selected.email}`}
                  className="flex items-center gap-3 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4 text-sm text-bone-200 transition hover:border-gold-400/40"
                >
                  <Mail className="h-4 w-4 text-gold-300" /> {selected.email}
                </a>
              )}
            </div>

            <div className="mt-7 border-t border-white/[0.07] pt-6">
              <p className="mb-3 text-[0.62rem] font-semibold uppercase tracking-[0.2em] text-bone-300">
                Update Status
              </p>
              <div className="flex flex-wrap gap-2">
                {statuses.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => changeStatus(selected, item)}
                    className={`rounded-full border px-4 py-2.5 text-[0.6rem] font-semibold uppercase tracking-[0.16em] transition ${
                      selected.status === item
                        ? "border-gold-400 bg-gold-gradient text-ink-950"
                        : "border-white/10 text-bone-400 hover:border-gold-400/40 hover:text-gold-300"
                    }`}
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-8 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setDeleting(selected)}
                className="mr-auto flex items-center gap-2 rounded-full border border-red-400/20 px-5 py-3 text-[0.62rem] font-semibold uppercase tracking-[0.16em] text-red-300 transition hover:bg-red-400/[0.08]"
              >
                <Trash2 className="h-3.5 w-3.5" /> Delete
              </button>
              <button
                type="button"
                onClick={() => changeStatus(selected, "replied")}
                className="flex items-center gap-2 rounded-full bg-gold-gradient px-6 py-3 text-[0.62rem] font-bold uppercase tracking-[0.16em] text-ink-950"
              >
                <CheckCircle2 className="h-3.5 w-3.5" /> Mark Replied
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
