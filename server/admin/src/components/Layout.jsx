import { useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowUpRight,
  CalendarCheck,
  ChevronRight,
  CircleHelp,
  Images,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  RefreshCw,
  Scissors,
  Settings,
  Sparkles,
  Star,
  Users,
  X,
} from "lucide-react";

const navigation = [
  {
    group: "Overview",
    items: [{ label: "Dashboard", to: "/", icon: LayoutDashboard, end: true }],
  },
  {
    group: "Operations",
    items: [
      { label: "Bookings", to: "/bookings", icon: CalendarCheck },
      { label: "Enquiries", to: "/enquiries", icon: Mail },
    ],
  },
  {
    group: "Studio Content",
    items: [
      { label: "Services", to: "/services", icon: Scissors },
      { label: "Barbers", to: "/barbers", icon: Users },
      { label: "Gallery", to: "/gallery", icon: Images },
      { label: "Reviews", to: "/reviews", icon: Star },
    ],
  },
  {
    group: "System",
    items: [{ label: "Settings", to: "/settings", icon: Settings }],
  },
];

const titles = {
  "/": ["Studio", "Overview"],
  "/bookings": ["Appointment", "Book"],
  "/enquiries": ["Client", "Enquiries"],
  "/services": ["Service", "Menu"],
  "/barbers": ["The", "Barbers"],
  "/gallery": ["Studio", "Gallery"],
  "/reviews": ["Client", "Reviews"],
  "/settings": ["Studio", "Settings"],
};

export default function Layout({ admin, onLogout }) {
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const [first, second] = titles[location.pathname] || ["Studio", "Admin"];

  const logout = async () => {
    await onLogout();
    navigate("/login", { replace: true });
  };

  const siteUrl = import.meta.env.VITE_SITE_URL || "https://www.beebaboys.cloud";

  const sidebar = (
    <div className="flex h-full flex-col bg-ink-900/60">
      <div className="flex h-20 items-center gap-3 border-b border-white/[0.07] px-6">
        <span className="flex h-10 w-10 items-center justify-center rounded-full border border-gold-400/40 bg-gold-400/[0.05] text-xs font-semibold tracking-widest text-gold-300">
          BB
        </span>
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.26em] text-bone-50">
            Beeba Boys
          </p>
          <p className="mt-1 text-[0.52rem] uppercase tracking-[0.38em] text-gold-400">
            Studio Admin
          </p>
        </div>
      </div>

      <nav className="no-scrollbar flex-1 space-y-7 overflow-y-auto px-4 py-7">
        {navigation.map((section) => (
          <div key={section.group}>
            <p className="mb-3 px-3 text-[0.56rem] font-semibold uppercase tracking-[0.3em] text-bone-500">
              {section.group}
            </p>
            <div className="space-y-1">
              {section.items.map(({ label, to, icon: Icon, end }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  onClick={() => setOpen(false)}
                  className={({ isActive }) =>
                    `group flex items-center gap-3 rounded-xl px-3 py-3 text-sm transition duration-300 ${
                      isActive
                        ? "border border-gold-400/25 bg-gold-400/[0.09] text-gold-200"
                        : "border border-transparent text-bone-400 hover:bg-white/[0.04] hover:text-bone-50"
                    }`
                  }
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="flex-1">{label}</span>
                  <ChevronRight className="h-3.5 w-3.5 opacity-0 transition group-hover:opacity-60" />
                </NavLink>
              ))}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t border-white/[0.07] p-4">
        <div className="mb-3 flex items-center gap-3 rounded-xl border border-white/[0.07] bg-white/[0.02] p-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-full border border-gold-400/30 bg-gold-400/[0.07] text-xs font-semibold uppercase text-gold-300">
            {(admin?.username || "A").slice(0, 1)}
          </span>
          <div className="min-w-0">
            <p className="truncate text-xs font-medium text-bone-100">
              {admin?.username || "Admin"}
            </p>
            <p className="text-[0.58rem] uppercase tracking-[0.18em] text-bone-500">
              Studio Manager
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={logout}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm text-bone-400 transition hover:bg-red-400/[0.07] hover:text-red-300"
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-ink-950">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[264px] border-r border-white/[0.07] lg:block">
        {sidebar}
      </aside>

      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button
            type="button"
            aria-label="Close menu"
            onClick={() => setOpen(false)}
            className="absolute inset-0 bg-ink-950/85 backdrop-blur-sm"
          />
          <aside className="absolute inset-y-0 left-0 w-[280px] border-r border-white/10">
            {sidebar}
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close menu"
              className="absolute right-3 top-5 flex h-9 w-9 items-center justify-center rounded-full border border-white/10 text-bone-300"
            >
              <X className="h-4 w-4" />
            </button>
          </aside>
        </div>
      )}

      <div className="lg:pl-[264px]">
        <header className="sticky top-0 z-20 flex h-20 items-center justify-between gap-4 border-b border-white/[0.07] bg-ink-950/85 px-5 backdrop-blur-xl sm:px-8">
          <div className="flex min-w-0 items-center gap-4">
            <button
              type="button"
              onClick={() => setOpen(true)}
              aria-label="Open menu"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 text-bone-300 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="hidden items-center gap-2 text-[0.6rem] uppercase tracking-[0.22em] text-bone-500 sm:flex">
              <Sparkles className="h-3.5 w-3.5 text-gold-400" />
              <span>Beeba Boys</span>
              <ChevronRight className="h-3 w-3" />
              <span className="text-bone-300">{first} {second}</span>
            </div>
            <h1 className="text-xl text-bone-50 sm:hidden">
              {first} <span className="text-gold-gradient italic">{second}</span>
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.location.reload()}
              aria-label="Refresh data"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 text-bone-400 transition hover:border-gold-400/40 hover:text-gold-300"
            >
              <RefreshCw className="h-4 w-4" />
            </button>
            <a
              href={siteUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden items-center gap-2 rounded-full border border-white/10 px-4 py-2.5 text-[0.62rem] font-semibold uppercase tracking-[0.16em] text-bone-300 transition hover:border-gold-400/40 hover:text-gold-300 sm:flex"
            >
              View Website
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
            <span className="mx-1 hidden h-6 w-px bg-white/10 sm:block" />
            <button
              type="button"
              onClick={logout}
              aria-label="Sign out"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 text-bone-400 transition hover:border-red-400/40 hover:text-red-300 lg:hidden"
            >
              <LogOut className="h-4 w-4" />
            </button>
            <span
              title="Studio admin"
              className="hidden h-10 w-10 items-center justify-center rounded-full border border-gold-400/25 bg-gold-400/[0.06] text-gold-300 sm:flex"
            >
              <CircleHelp className="h-4 w-4" />
            </span>
          </div>
        </header>

        <main className="relative overflow-hidden px-5 py-9 sm:px-8 sm:py-11">
          <div className="pointer-events-none absolute -right-40 -top-40 h-96 w-96 rounded-full bg-gold-500/[0.045] blur-[150px]" />
          <div className="relative mx-auto max-w-[1400px]">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
