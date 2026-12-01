import { useEffect, useState } from "react";
import { ExternalLink, Save, Settings as SettingsIcon } from "lucide-react";

import { api } from "../api";
import { Field, PageHeader } from "../components/UI";

const groups = [
  {
    title: "Brand Identity",
    subtitle: "How the studio introduces itself.",
    fields: [
      { key: "name", label: "Studio Name" },
      { key: "fullName", label: "Full Name" },
      { key: "tagline", label: "Tagline" },
      { key: "about", label: "About The Studio", type: "textarea" },
    ],
  },
  {
    title: "Contact Details",
    subtitle: "Shown across the contact page and footer.",
    fields: [
      { key: "phone", label: "Phone" },
      { key: "email", label: "Email" },
      { key: "address", label: "Address" },
      { key: "hours", label: "Opening Hours" },
      { key: "hoursDetail", label: "Hours Detail" },
    ],
  },
  {
    title: "Links",
    subtitle: "Social profiles and directions.",
    fields: [
      { key: "whatsapp", label: "WhatsApp Link", type: "url" },
      { key: "instagram", label: "Instagram Link", type: "url" },
      { key: "mapsUrl", label: "Google Maps Link", type: "url" },
    ],
  },
];

export default function Settings({ notify }) {
  const [values, setValues] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    api
      .settings()
      .then((data) => active && setValues(data))
      .catch((error) => notify(error.message, "error"))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [notify]);

  const save = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      const payload = Object.fromEntries(
        groups.flatMap((group) =>
          group.fields.map((field) => [field.key, values[field.key] || ""]),
        ),
      );
      await api.saveSettings(payload);
      notify("Studio settings saved.");
    } catch (error) {
      notify(error.message, "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <PageHeader
        eyebrow="System"
        title="Studio"
        highlight="Settings."
        subtitle="Manage the core studio details used across the website and admin dashboard."
      />

      {loading ? (
        <div className="panel px-6 py-16 text-center text-sm text-bone-500">
          Loading settings...
        </div>
      ) : (
        <form onSubmit={save} className="space-y-6">
          {groups.map((group) => (
            <section key={group.title} className="panel p-6 sm:p-8">
              <div className="mb-7 flex items-start gap-3 border-b border-white/[0.07] pb-6">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-gold-400/25 bg-gold-400/[0.06] text-gold-300">
                  <SettingsIcon className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="text-xl text-bone-50">{group.title}</h2>
                  <p className="mt-1 text-xs text-bone-500">{group.subtitle}</p>
                </div>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                {group.fields.map((field) => (
                  <Field
                    key={field.key}
                    label={field.label}
                    className={field.type === "textarea" ? "sm:col-span-2" : ""}
                  >
                    {field.type === "textarea" ? (
                      <textarea
                        rows={4}
                        className="field resize-none"
                        value={values[field.key] || ""}
                        onChange={(event) =>
                          setValues((current) => ({
                            ...current,
                            [field.key]: event.target.value,
                          }))
                        }
                      />
                    ) : (
                      <input
                        type={field.type === "url" ? "url" : "text"}
                        className="field"
                        value={values[field.key] || ""}
                        onChange={(event) =>
                          setValues((current) => ({
                            ...current,
                            [field.key]: event.target.value,
                          }))
                        }
                      />
                    )}
                  </Field>
                ))}
              </div>
            </section>
          ))}

          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-gold-400/20 bg-gold-400/[0.04] px-6 py-5">
            <a
              href={values.whatsapp || "https://wa.me/61492943159"}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 text-xs text-gold-300 transition hover:text-gold-200"
            >
              Check studio WhatsApp <ExternalLink className="h-3.5 w-3.5" />
            </a>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-full bg-gold-gradient px-7 py-3.5 text-[0.65rem] font-bold uppercase tracking-[0.18em] text-ink-950 transition hover:-translate-y-1 disabled:opacity-50"
            >
              <Save className="h-4 w-4" />
              {saving ? "Saving..." : "Save Settings"}
            </button>
          </div>
        </form>
      )}
    </>
  );
}
