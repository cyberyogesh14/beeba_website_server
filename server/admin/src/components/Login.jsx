import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Eye,
  EyeOff,
  LockKeyhole,
  Scissors,
  ShieldCheck,
  UserRound,
} from "lucide-react";

import { api } from "../api";
import { Field } from "./UI";

export default function Login({ onLogin }) {
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const submit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError("");

    try {
      const data = await api.login(username, password);
      onLogin(data.admin);
      navigate("/", { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-ink-950 px-4 py-12">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -left-52 -top-40 h-[36rem] w-[36rem] rounded-full bg-gold-500/[0.09] blur-[170px]" />
        <div className="absolute -bottom-52 -right-40 h-[34rem] w-[34rem] rounded-full bg-gold-500/[0.06] blur-[170px]" />
        <div className="absolute inset-0 opacity-[0.025] [background-image:linear-gradient(rgba(255,255,255,0.5)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.5)_1px,transparent_1px)] [background-size:80px_80px]" />
      </div>

      <div className="relative grid w-full max-w-5xl overflow-hidden rounded-[32px] border border-white/[0.08] bg-ink-900/50 shadow-[0_50px_150px_-60px_rgba(0,0,0,1)] backdrop-blur-xl lg:grid-cols-2">
        <div className="relative hidden flex-col justify-between overflow-hidden border-r border-white/[0.07] p-11 lg:flex">
          <div className="pointer-events-none absolute -right-28 top-20 h-80 w-80 rounded-full bg-gold-500/[0.1] blur-[100px]" />

          <div className="relative flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-full border border-gold-400/40 bg-gold-400/[0.05] text-sm font-semibold tracking-widest text-gold-300">
              BB
            </span>
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.3em] text-bone-50">
                Beeba Boys
              </p>
              <p className="mt-1 text-[0.55rem] uppercase tracking-[0.42em] text-bone-500">
                Hair Studio
              </p>
            </div>
          </div>

          <div className="relative">
            <div className="flex h-24 w-24 items-center justify-center rounded-full border border-gold-400/25 bg-gold-400/[0.04]">
              <Scissors className="h-8 w-8 text-gold-300" strokeWidth={1.4} />
            </div>
            <h1 className="mt-8 text-5xl leading-[1.06] text-bone-50">
              The Chair.
              <br />
              <span className="text-gold-gradient italic">
                Your Command.
              </span>
            </h1>
            <p className="mt-6 max-w-sm text-sm leading-7 text-bone-400">
              Appointments, enquiries and everything happening inside the
              studio — all in one place.
            </p>
          </div>

          <div className="relative flex items-center gap-2 text-[0.62rem] uppercase tracking-[0.2em] text-bone-500">
            <ShieldCheck className="h-4 w-4 text-gold-400" />
            Secure studio access
          </div>
        </div>

        <div className="p-8 sm:p-12">
          <div className="mb-9">
            <span className="text-[0.62rem] font-semibold uppercase tracking-[0.32em] text-gold-400">
              Admin Access
            </span>
            <h2 className="mt-4 text-3xl text-bone-50">Welcome back.</h2>
            <p className="mt-2 text-sm text-bone-400">
              Sign in to manage your studio.
            </p>
          </div>

          <form onSubmit={submit} className="space-y-5">
            <Field label="Username">
              <div className="relative">
                <UserRound className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-gold-400" />
                <input
                  className="field pl-11"
                  type="text"
                  autoComplete="username"
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                  placeholder="Your username"
                  required
                />
              </div>
            </Field>

            <Field label="Password">
              <div className="relative">
                <LockKeyhole className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-gold-400" />
                <input
                  className="field px-11"
                  type={visible ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Your password"
                  required
                />
                <button
                  type="button"
                  onClick={() => setVisible((current) => !current)}
                  aria-label={visible ? "Hide password" : "Show password"}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-bone-500 transition hover:text-gold-300"
                >
                  {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </Field>

            {error && (
              <p className="rounded-xl border border-red-400/20 bg-red-400/[0.06] px-4 py-3 text-sm text-red-200">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="group flex w-full items-center justify-center gap-3 rounded-full bg-gold-gradient px-7 py-4 text-[0.68rem] font-bold uppercase tracking-[0.22em] text-ink-950 transition duration-300 hover:-translate-y-1 hover:shadow-[0_15px_35px_-15px_rgba(201,162,39,0.7)] disabled:opacity-50"
            >
              {loading ? "Signing in..." : "Enter Studio"}
              {!loading && <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />}
            </button>
          </form>

          <p className="mt-7 text-center text-xs leading-relaxed text-bone-500">
            Credentials are configured in the server environment.
            <br />
            Set <span className="text-gold-400">ADMIN_USERNAME</span> and{" "}
            <span className="text-gold-400">ADMIN_PASSWORD</span> in{" "}
            <span className="text-bone-300">server/.env</span>.
          </p>
        </div>
      </div>
    </div>
  );
}
