import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  CalendarCheck,
  CalendarClock,
  Mail,
  Scissors,
  Sparkles,
  Star,
  TrendingUp,
} from "lucide-react";

import { api } from "../api";
import { Badge, EmptyState, PageHeader, StatCard, statusTone } from "../components/UI";
import { formatDate, formatDateTime, formatTime, initials } from "../utils";

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    api
      .dashboard()
      .then((result) => active && setData(result))
      .catch((err) => active && setError(err.message));
    return () => {
      active = false;
    };
  }, []);

  const stats = data?.stats;
  const weekMax = Math.max(1, ...(data?.weekly || []).map((day) => day.total));

  return (
    <>
      <PageHeader
        eyebrow="Studio Overview"
        title="Good to see you."
        highlight="Here's today."
        subtitle="A live look at appointments, enquiries and the studio at a glance."
        actions={
          <Link
            to="/bookings"
            className="inline-flex items-center gap-2 rounded-full bg-gold-gradient px-6 py-3.5 text-[0.65rem] font-bold uppercase tracking-[0.18em] text-ink-950 transition hover:-translate-y-1"
          >
            Manage Bookings
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        }
      />

      {error && (
        <p className="mb-6 rounded-xl border border-red-400/20 bg-red-400/[0.06] px-5 py-4 text-sm text-red-200">
          {error}
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icon={CalendarCheck}
          label="Today's Bookings"
          value={stats?.todayBookings}
          hint="Requested for today"
        />
        <StatCard
          icon={CalendarClock}
          label="Upcoming"
          value={stats?.upcomingBookings}
          hint="Pending & confirmed"
        />
        <StatCard
          icon={Mail}
          label="New Enquiries"
          value={stats?.newEnquiries}
          hint="Awaiting a reply"
        />
        <StatCard
          icon={Scissors}
          label="Services Live"
          value={stats?.services}
          hint={`${stats?.testimonials ?? 0} approved reviews`}
        />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <section className="panel overflow-hidden">
          <div className="flex items-center justify-between border-b border-white/[0.07] px-6 py-5">
            <div>
              <p className="text-[0.6rem] font-semibold uppercase tracking-[0.26em] text-gold-400">
                Next In The Chair
              </p>
              <h2 className="mt-2 text-xl text-bone-50">Upcoming Appointments</h2>
            </div>
            <Link
              to="/bookings"
              className="flex items-center gap-1.5 text-[0.62rem] font-semibold uppercase tracking-[0.16em] text-gold-300 transition hover:text-gold-200"
            >
              View all <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {data?.upcoming?.length ? (
            <div className="divide-y divide-white/[0.06]">
              {data.upcoming.map((booking) => (
                <div
                  key={booking.id}
                  className="flex flex-wrap items-center gap-4 px-6 py-4 transition hover:bg-white/[0.02]"
                >
                  <div className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl border border-gold-400/20 bg-gold-400/[0.05]">
                    <span className="text-sm font-semibold leading-none text-gold-300">
                      {formatDate(booking.date).split(" ")[0]}
                    </span>
                    <span className="mt-1 text-[0.52rem] uppercase tracking-widest text-bone-500">
                      {formatDate(booking.date).split(" ")[1]}
                    </span>
                  </div>
                  <div className="min-w-[150px] flex-1">
                    <p className="text-sm text-bone-50">{booking.name}</p>
                    <p className="mt-1 text-xs text-bone-500">
                      {booking.service} · {booking.barber}
                    </p>
                  </div>
                  <span className="text-xs text-bone-300">
                    {formatTime(booking.time)}
                  </span>
                  <Badge tone={statusTone(booking.status)}>{booking.status}</Badge>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              icon={CalendarCheck}
              title="No upcoming appointments"
              text="New requests will appear here as soon as they arrive."
            />
          )}
        </section>

        <section className="panel p-6">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-gold-300" />
            <p className="text-[0.6rem] font-semibold uppercase tracking-[0.26em] text-gold-400">
              Last 7 Days
            </p>
          </div>
          <h2 className="mt-2 text-xl text-bone-50">Booking Activity</h2>

          <div className="mt-8 flex h-40 items-end justify-between gap-2">
            {(data?.weekly?.length ? data.weekly : []).map((day) => (
              <div key={day.day} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
                <span className="text-[0.6rem] text-bone-400">{day.total}</span>
                <div
                  className="w-full max-w-9 rounded-t-lg bg-gold-gradient transition-all duration-700"
                  style={{ height: `${Math.max(8, (day.total / weekMax) * 100)}%` }}
                />
                <span className="text-[0.55rem] uppercase tracking-wider text-bone-500">
                  {day.day.slice(8)}
                </span>
              </div>
            ))}
            {!data?.weekly?.length && (
              <p className="w-full text-center text-sm text-bone-500">No activity yet.</p>
            )}
          </div>

          <div className="mt-8 border-t border-white/[0.07] pt-6">
            <p className="text-[0.6rem] font-semibold uppercase tracking-[0.24em] text-bone-500">
              Booking Status
            </p>
            <div className="mt-4 space-y-3">
              {(data?.bookingsByStatus?.length ? data.bookingsByStatus : []).map(
                (item) => (
                  <div key={item.status} className="flex items-center gap-3">
                    <div className="w-20 shrink-0">
                      <Badge tone={statusTone(item.status)}>{item.status}</Badge>
                    </div>
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/[0.06]">
                      <div
                        className="h-full rounded-full bg-gold-gradient"
                        style={{
                          width: `${Math.max(4, (item.total / Math.max(1, stats?.bookings || 1)) * 100)}%`,
                        }}
                      />
                    </div>
                    <span className="w-6 text-right text-xs text-bone-400">
                      {item.total}
                    </span>
                  </div>
                ),
              )}
              {!data?.bookingsByStatus?.length && (
                <p className="text-sm text-bone-500">No bookings recorded.</p>
              )}
            </div>
          </div>
        </section>
      </div>

      <section className="panel mt-6 overflow-hidden">
        <div className="flex items-center justify-between border-b border-white/[0.07] px-6 py-5">
          <div>
            <p className="text-[0.6rem] font-semibold uppercase tracking-[0.26em] text-gold-400">
              Inbox
            </p>
            <h2 className="mt-2 text-xl text-bone-50">Recent Enquiries</h2>
          </div>
          <Link
            to="/enquiries"
            className="flex items-center gap-1.5 text-[0.62rem] font-semibold uppercase tracking-[0.16em] text-gold-300 transition hover:text-gold-200"
          >
            View all <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {data?.recentEnquiries?.length ? (
          <div className="grid divide-y divide-white/[0.06] lg:grid-cols-2 lg:divide-x lg:divide-y-0">
            {data.recentEnquiries.map((item) => (
              <div key={item.id} className="flex gap-4 px-6 py-5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-gold-400/25 bg-gold-400/[0.05] text-xs text-gold-300">
                  {initials(item.name)}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-3">
                    <p className="truncate text-sm text-bone-50">{item.name}</p>
                    <span className="shrink-0 text-[0.6rem] text-bone-500">
                      {formatDateTime(item.created_at)}
                    </span>
                  </div>
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-bone-400">
                    {item.message}
                  </p>
                  <div className="mt-3">
                    <Badge tone={statusTone(item.status)}>{item.status}</Badge>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={Sparkles}
            title="Inbox is clear"
            text="Client enquiries will show up here."
          />
        )}
      </section>

      <div className="mt-6 flex flex-wrap items-center gap-3 rounded-2xl border border-gold-400/15 bg-gold-400/[0.04] px-6 py-5 text-sm text-bone-300">
        <Star className="h-4 w-4 text-gold-300" fill="currentColor" />
        <span>
          {stats?.bookings ?? 0} total booking requests and {stats?.testimonials ?? 0}{" "}
          published reviews in the studio records.
        </span>
      </div>
    </>
  );
}
