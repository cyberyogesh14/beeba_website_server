import { useCallback, useEffect, useState } from "react";
import {
  CalendarCheck,
  Clock,
  Mail,
  MapPin,
  Phone,
  Plus,
  Scissors,
  Search,
  Trash2,
  UserRound,
} from "lucide-react";

import { api } from "../api";
import {
  Badge,
  ConfirmDialog,
  EmptyState,
  Field,
  Modal,
  PageHeader,
  Pagination,
  statusTone,
} from "../components/UI";
import { formatDate, formatDateTime, formatTime, initials } from "../utils";

const statuses = ["pending", "confirmed", "completed", "cancelled"];
const limit = 12;

const sydneyToday = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Australia/Sydney" }).format(
    new Date(),
  );

const emptyForm = {
  name: "",
  phone: "",
  service: "",
  barber: "No Preference",
  date: sydneyToday(),
  time: "10:00",
  notes: "",
};

export default function Bookings({ notify }) {
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [offset, setOffset] = useState(0);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);
  const [barbers, setBarbers] = useState([]);
  const [services, setServices] = useState([]);

  const load = useCallback(() => {
    setLoading(true);
    api
      .list("bookings", { search, status, limit, offset })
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

  useEffect(() => {
    api
      .list("barbers", { limit: 100 })
      .then((data) => setBarbers(data.items))
      .catch(() => {});
    api
      .list("services", { limit: 250 })
      .then((data) => setServices(data.items))
      .catch(() => {});
  }, []);

  const changeStatus = async (booking, nextStatus) => {
    try {
      const updated = await api.update("bookings", booking.id, {
        status: nextStatus,
      });
      setSelected(updated);
      notify(`Booking marked ${nextStatus}.`);
      load();
    } catch (error) {
      notify(error.message, "error");
    }
  };

  const createBooking = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      await api.create("bookings", form);
      notify("Booking created.");
      setFormOpen(false);
      setForm(emptyForm);
      setOffset(0);
      load();
    } catch (error) {
      notify(error.message, "error");
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    setBusy(true);
    try {
      await api.remove("bookings", deleting.id);
      notify("Booking deleted.");
      setDeleting(null);
      setSelected(null);
      load();
    } catch (error) {
      notify(error.message, "error");
    } finally {
      setBusy(false);
    }
  };

  const input = (key) => ({
    value: form[key],
    onChange: (event) => setForm((current) => ({ ...current, [key]: event.target.value })),
  });

  return (
    <>
      <PageHeader
        eyebrow="Operations"
        title="Appointment"
        highlight="Book."
        subtitle="Review requests, confirm slots and keep the studio calendar moving."
        actions={
          <button
            type="button"
            onClick={() => setFormOpen(true)}
            className="inline-flex items-center gap-2 rounded-full bg-gold-gradient px-6 py-3.5 text-[0.65rem] font-bold uppercase tracking-[0.18em] text-ink-950 transition hover:-translate-y-1"
          >
            <Plus className="h-4 w-4" /> New Booking
          </button>
        }
      />

      <div className="panel overflow-hidden">
        <div className="flex flex-col gap-4 border-b border-white/[0.07] p-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative w-full lg:max-w-sm">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-gold-400" />
            <input
              className="field pl-11"
              placeholder="Search name, phone or service..."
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
          <p className="px-6 py-16 text-center text-sm text-bone-500">Loading bookings...</p>
        ) : items.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left">
              <thead>
                <tr className="border-b border-white/[0.06] text-[0.58rem] uppercase tracking-[0.2em] text-bone-500">
                  <th className="px-6 py-4 font-semibold">Client</th>
                  <th className="px-4 py-4 font-semibold">Service</th>
                  <th className="px-4 py-4 font-semibold">Barber</th>
                  <th className="px-4 py-4 font-semibold">Date &amp; Time</th>
                  <th className="px-4 py-4 font-semibold">Status</th>
                  <th className="px-6 py-4 text-right font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {items.map((item) => (
                  <tr
                    key={item.id}
                    onClick={() => setSelected(item)}
                    className="cursor-pointer transition hover:bg-white/[0.025]"
                  >
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-gold-400/20 bg-gold-400/[0.05] text-[0.6rem] text-gold-300">
                          {initials(item.name)}
                        </span>
                        <div>
                          <p className="text-sm text-bone-50">{item.name}</p>
                          <p className="mt-0.5 text-xs text-bone-500">{item.phone}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4 text-sm text-bone-200">{item.service}</td>
                    <td className="px-4 py-4 text-sm text-bone-400">{item.barber}</td>
                    <td className="px-4 py-4">
                      <p className="text-sm text-bone-200">{formatDate(item.date)}</p>
                      <p className="mt-0.5 text-xs text-bone-500">{formatTime(item.time)}</p>
                    </td>
                    <td className="px-4 py-4">
                      <Badge tone={statusTone(item.status)}>{item.status}</Badge>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button
                        type="button"
                        aria-label="Delete booking"
                        onClick={(event) => {
                          event.stopPropagation();
                          setDeleting(item);
                        }}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/10 text-bone-500 transition hover:border-red-400/40 hover:text-red-300"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            icon={CalendarCheck}
            title="No bookings found"
            text="Try a different filter or wait for a new request to arrive."
          />
        )}
        <Pagination total={total} limit={limit} offset={offset} onChange={setOffset} />
      </div>

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.name || "Booking"}
        subtitle={`Request #${selected?.id ?? ""} · ${selected ? formatDateTime(selected.created_at) : ""}`}
        footer={
          <>
            <button
              type="button"
              onClick={() => setDeleting(selected)}
              className="mr-auto flex items-center gap-2 rounded-full border border-red-400/20 px-5 py-3 text-[0.62rem] font-semibold uppercase tracking-[0.16em] text-red-300 transition hover:bg-red-400/[0.08]"
            >
              <Trash2 className="h-3.5 w-3.5" /> Delete
            </button>
            <button
              type="button"
              onClick={() => setSelected(null)}
              className="rounded-full border border-white/12 px-6 py-3 text-[0.62rem] font-semibold uppercase tracking-[0.16em] text-bone-200"
            >
              Close
            </button>
          </>
        }
      >
        {selected && (
          <div className="space-y-5">
            <div className="grid gap-3 sm:grid-cols-2">
              {[
                ["Service", selected.service, Scissors],
                ["Barber", selected.barber, UserRound],
                ["Date", formatDate(selected.date), CalendarCheck],
                ["Time", formatTime(selected.time), Clock],
                ["Phone", selected.phone, Phone],
                ...(selected.email ? [["Email", selected.email, Mail]] : []),
                ["Source", selected.source, Mail],
              ].map(([label, value, Icon]) => (
                <div key={label} className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4">
                  <p className="flex items-center gap-2 text-[0.58rem] uppercase tracking-[0.2em] text-gold-400">
                    <Icon className="h-3.5 w-3.5" /> {label}
                  </p>
                  <p className="mt-2 break-words text-sm text-bone-100">{value}</p>
                </div>
              ))}
            </div>

            {selected.notes && (
              <div className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4">
                <p className="flex items-center gap-2 text-[0.58rem] uppercase tracking-[0.2em] text-gold-400">
                  <MapPin className="h-3.5 w-3.5" /> Notes
                </p>
                <p className="mt-2 text-sm leading-relaxed text-bone-300">{selected.notes}</p>
              </div>
            )}

            <div>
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
          </div>
        )}
      </Modal>

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title="New Appointment"
        subtitle="Add a booking directly from the studio."
        wide
        footer={
          <>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="rounded-full border border-white/12 px-6 py-3 text-[0.62rem] font-semibold uppercase tracking-[0.16em] text-bone-200"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="new-booking-form"
              disabled={saving}
              className="rounded-full bg-gold-gradient px-7 py-3 text-[0.62rem] font-bold uppercase tracking-[0.16em] text-ink-950 disabled:opacity-50"
            >
              {saving ? "Saving..." : "Create Booking"}
            </button>
          </>
        }
      >
        <form id="new-booking-form" onSubmit={createBooking} className="grid gap-5 sm:grid-cols-2">
          <Field label="Full Name">
            <input required className="field" placeholder="Client name" {...input("name")} />
          </Field>
          <Field label="Phone">
            <input required className="field" placeholder="04xx xxx xxx" {...input("phone")} />
          </Field>
          <Field label="Service">
            <input
              required
              className="field"
              list="service-options"
              placeholder="Select or type a service"
              {...input("service")}
            />
            <datalist id="service-options">
              {services.map((service) => (
                <option key={service.id} value={service.name} />
              ))}
            </datalist>
          </Field>
          <Field label="Barber">
            <select className="field" {...input("barber")}>
              <option value="No Preference">No Preference</option>
              {barbers.map((barber) => (
                <option key={barber.id} value={barber.name}>
                  {barber.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Date">
            <input required type="date" className="field" {...input("date")} />
          </Field>
          <Field label="Time">
            <input required type="time" className="field" step="1800" {...input("time")} />
          </Field>
          <Field label="Notes" className="sm:col-span-2">
            <textarea rows={3} className="field resize-none" placeholder="Anything we should know?" {...input("notes")} />
          </Field>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        message={`Delete the booking for ${deleting?.name || ""}?`}
        onCancel={() => setDeleting(null)}
        onConfirm={confirmDelete}
        loading={busy}
      />
    </>
  );
}
