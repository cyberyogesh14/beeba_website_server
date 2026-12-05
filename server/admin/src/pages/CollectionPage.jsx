import { useCallback, useEffect, useState } from "react";
import {
  Images,
  Pencil,
  Plus,
  Scissors,
  Search,
  Star,
  Trash2,
  Users,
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
  Toggle,
} from "../components/UI";

const limit = 12;

const configs = {
  services: {
    eyebrow: "Studio Content",
    title: "Service",
    highlight: "Menu.",
    subtitle: "Edit the treatments clients can see and book across the website.",
    icon: Scissors,
    defaults: {
      category: "mens",
      name: "",
      detail: "",
      price: "",
      duration: "",
      sort_order: 0,
      active: 1,
    },
    fields: [
      {
        key: "category",
        label: "Category",
        type: "select",
        options: [
          ["mens", "Men's Hair Services"],
          ["colour", "Hair Colour & Treatment"],
          ["facial", "Facial Treatment"],
        ],
      },
      { key: "name", label: "Service Name", required: true },
      { key: "detail", label: "Description", type: "textarea" },
      { key: "price", label: "Price", placeholder: "From $45" },
      { key: "duration", label: "Duration", placeholder: "45 min" },
      { key: "sort_order", label: "Sort Order", type: "number" },
      { key: "active", label: "Show on website", type: "toggle" },
    ],
    search: ["name", "category", "detail"],
    columns: [
      {
        label: "Service",
        render: (row) => (
          <>
            <p className="text-sm text-bone-50">{row.name}</p>
            <p className="mt-1 max-w-md truncate text-xs text-bone-500">{row.detail}</p>
          </>
        ),
      },
      {
        label: "Category",
        render: (row) => <span className="capitalize">{row.category}</span>,
      },
      { label: "Price", key: "price", accent: true },
      { label: "Duration", key: "duration" },
      {
        label: "Status",
        render: (row) => (
          <Badge tone={row.active ? "green" : "red"}>
            {row.active ? "Live" : "Hidden"}
          </Badge>
        ),
      },
    ],
  },
  barbers: {
    eyebrow: "Studio Content",
    title: "The",
    highlight: "Barbers.",
    subtitle: "Introduce the hands behind the chair and their specialties.",
    icon: Users,
    defaults: { name: "", role: "", specialty: "", sort_order: 0, active: 1 },
    fields: [
      { key: "name", label: "Name", required: true },
      { key: "role", label: "Role" },
      { key: "specialty", label: "Specialty" },
      { key: "sort_order", label: "Sort Order", type: "number" },
      { key: "active", label: "Show on website", type: "toggle" },
    ],
    columns: [
      {
        label: "Barber",
        render: (row) => <p className="text-sm text-bone-50">{row.name}</p>,
      },
      { label: "Role", key: "role" },
      { label: "Specialty", key: "specialty", accent: true },
      {
        label: "Status",
        render: (row) => (
          <Badge tone={row.active ? "green" : "red"}>
            {row.active ? "Live" : "Hidden"}
          </Badge>
        ),
      },
    ],
  },
  gallery: {
    eyebrow: "Studio Content",
    title: "Studio",
    highlight: "Gallery.",
    subtitle: "Curate the work shown in the gallery and across the home page.",
    icon: Images,
    defaults: {
      title: "",
      tag: "Haircut",
      image_url: "",
      sort_order: 0,
      active: 1,
    },
    fields: [
      { key: "title", label: "Title", required: true },
      {
        key: "tag",
        label: "Tag",
        type: "select",
        options: [
          ["Haircut", "Haircut"],
          ["Beard", "Beard"],
          ["Style", "Style"],
          ["Colour", "Colour"],
          ["Grooming", "Grooming"],
          ["Studio", "Studio"],
        ],
      },
      {
        key: "image_url",
        label: "Image URL",
        placeholder: "/site-assets/gallery1.jpg or https://...",
      },
      { key: "sort_order", label: "Sort Order", type: "number" },
      { key: "active", label: "Show on website", type: "toggle" },
    ],
    columns: [
      {
        label: "Image",
        render: (row) =>
          row.image_url ? (
            <img
              src={row.image_url}
              alt={row.title}
              className="h-14 w-14 rounded-xl border border-white/10 object-cover"
            />
          ) : (
            <span className="flex h-14 w-14 items-center justify-center rounded-xl border border-white/10 text-bone-500">
              <Images className="h-5 w-5" />
            </span>
          ),
      },
      {
        label: "Title",
        render: (row) => <p className="text-sm text-bone-50">{row.title}</p>,
      },
      {
        label: "Tag",
        render: (row) => <Badge tone="gold">{row.tag}</Badge>,
      },
      {
        label: "Status",
        render: (row) => (
          <Badge tone={row.active ? "green" : "red"}>
            {row.active ? "Live" : "Hidden"}
          </Badge>
        ),
      },
    ],
  },
  testimonials: {
    eyebrow: "Studio Content",
    title: "Client",
    highlight: "Reviews.",
    subtitle: "Approved reviews appear on the home page and reviews section.",
    icon: Star,
    defaults: {
      name: "",
      role: "",
      rating: 5,
      text: "",
      approved: 1,
      sort_order: 0,
    },
    fields: [
      { key: "name", label: "Client Name", required: true },
      { key: "role", label: "Role / Visit" },
      {
        key: "rating",
        label: "Rating",
        type: "select",
        numeric: true,
        options: [
          [5, "5 Stars"],
          [4, "4 Stars"],
          [3, "3 Stars"],
          [2, "2 Stars"],
          [1, "1 Star"],
        ],
      },
      { key: "text", label: "Review", type: "textarea", required: true },
      { key: "sort_order", label: "Sort Order", type: "number" },
      { key: "approved", label: "Published", type: "toggle" },
    ],
    columns: [
      {
        label: "Client",
        render: (row) => (
          <>
            <p className="text-sm text-bone-50">{row.name}</p>
            <p className="mt-1 text-xs text-bone-500">{row.role}</p>
          </>
        ),
      },
      {
        label: "Rating",
        render: (row) => (
          <span className="flex items-center gap-1 text-xs text-gold-300">
            <Star className="h-3.5 w-3.5" fill="currentColor" /> {row.rating}/5
          </span>
        ),
      },
      {
        label: "Review",
        render: (row) => (
          <p className="max-w-md truncate text-xs text-bone-400">{row.text}</p>
        ),
      },
      {
        label: "Status",
        render: (row) => (
          <Badge tone={row.approved ? "green" : "red"}>
            {row.approved ? "Published" : "Hidden"}
          </Badge>
        ),
      },
    ],
  },
};

export default function CollectionPage({ resource, notify }) {
  const config = configs[resource];
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [offset, setOffset] = useState(0);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(config.defaults);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    api
      .list(resource, { search, limit, offset })
      .then((data) => {
        setItems(data.items);
        setTotal(data.total);
      })
      .catch((error) => notify(error.message, "error"))
      .finally(() => setLoading(false));
  }, [resource, search, offset, notify]);

  useEffect(() => {
    load();
  }, [load]);

  const openCreate = () => {
    setForm({ ...config.defaults });
    setEditing({ id: null });
  };

  const openEdit = (row) => {
    setForm({ ...config.defaults, ...row });
    setEditing(row);
  };

  const save = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      const payload = { ...form };
      for (const field of config.fields) {
        if (field.type === "number" || field.type === "toggle" || field.numeric) {
          payload[field.key] = Number(form[field.key]);
        }
      }
      if (editing.id) {
        await api.update(resource, editing.id, payload);
        notify(`${config.title} updated.`);
      } else {
        await api.create(resource, payload);
        notify(`${config.title} created.`);
      }
      setEditing(null);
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
      await api.remove(resource, deleting.id);
      notify(`${config.title} deleted.`);
      setDeleting(null);
      load();
    } catch (error) {
      notify(error.message, "error");
    } finally {
      setBusy(false);
    }
  };

  const Icon = config.icon;

  const renderField = (field) => {
    const value = form[field.key] ?? "";
    const setValue = (next) => setForm((current) => ({ ...current, [field.key]: next }));

    if (field.type === "toggle") {
      return (
        <Field key={field.key} label={field.label}>
          <Toggle checked={Boolean(Number(value))} onChange={setValue} />
        </Field>
      );
    }

    if (field.type === "textarea") {
      return (
        <Field key={field.key} label={field.label} className={field.key === "text" ? "sm:col-span-2" : ""}>
          <textarea
            rows={4}
            required={field.required}
            className="field resize-none"
            placeholder={field.placeholder}
            value={value}
            onChange={(event) => setValue(event.target.value)}
          />
        </Field>
      );
    }

    if (field.type === "select") {
      return (
        <Field key={field.key} label={field.label}>
          <select
            className="field"
            value={value}
            onChange={(event) => setValue(event.target.value)}
          >
            {field.options.map(([optionValue, label]) => (
              <option key={optionValue} value={optionValue}>
                {label}
              </option>
            ))}
          </select>
        </Field>
      );
    }

    return (
      <Field key={field.key} label={field.label}>
        <input
          type={field.type === "number" ? "number" : "text"}
          required={field.required}
          className="field"
          placeholder={field.placeholder}
          value={value}
          onChange={(event) => setValue(event.target.value)}
        />
      </Field>
    );
  };

  return (
    <>
      <PageHeader
        eyebrow={config.eyebrow}
        title={config.title}
        highlight={config.highlight}
        subtitle={config.subtitle}
        actions={
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 rounded-full bg-gold-gradient px-6 py-3.5 text-[0.65rem] font-bold uppercase tracking-[0.18em] text-ink-950 transition hover:-translate-y-1"
          >
            <Plus className="h-4 w-4" /> Add {config.title}
          </button>
        }
      />

      <div className="panel overflow-hidden">
        <div className="border-b border-white/[0.07] p-5">
          <div className="relative w-full sm:max-w-sm">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-gold-400" />
            <input
              className="field pl-11"
              placeholder={`Search ${resource}...`}
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setOffset(0);
              }}
            />
          </div>
        </div>

        {loading ? (
          <p className="px-6 py-16 text-center text-sm text-bone-500">Loading...</p>
        ) : items.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left">
              <thead>
                <tr className="border-b border-white/[0.06] text-[0.58rem] uppercase tracking-[0.2em] text-bone-500">
                  {config.columns.map((column) => (
                    <th key={column.label} className="px-6 py-4 font-semibold">
                      {column.label}
                    </th>
                  ))}
                  <th className="px-6 py-4 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {items.map((row) => (
                  <tr key={row.id} className="transition hover:bg-white/[0.025]">
                    {config.columns.map((column) => (
                      <td key={column.label} className="px-6 py-4 align-middle">
                        {column.render ? (
                          column.render(row)
                        ) : (
                          <span
                            className={`text-sm ${column.accent ? "text-gold-300" : "text-bone-300"}`}
                          >
                            {row[column.key] || "—"}
                          </span>
                        )}
                      </td>
                    ))}
                    <td className="px-6 py-4">
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => openEdit(row)}
                          aria-label="Edit"
                          className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 text-bone-400 transition hover:border-gold-400/50 hover:text-gold-300"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleting(row)}
                          aria-label="Delete"
                          className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 text-bone-400 transition hover:border-red-400/40 hover:text-red-300"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState icon={Icon} title="Nothing here yet" text="Add your first entry to get started." />
        )}
        <Pagination total={total} limit={limit} offset={offset} onChange={setOffset} />
      </div>

      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={editing?.id ? `Edit ${config.title}` : `Add ${config.title}`}
        subtitle="Changes are saved to the website immediately."
        wide
        footer={
          <>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="rounded-full border border-white/12 px-6 py-3 text-[0.62rem] font-semibold uppercase tracking-[0.16em] text-bone-200"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="collection-form"
              disabled={saving}
              className="rounded-full bg-gold-gradient px-7 py-3 text-[0.62rem] font-bold uppercase tracking-[0.16em] text-ink-950 disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </>
        }
      >
        <form id="collection-form" onSubmit={save} className="grid gap-5 sm:grid-cols-2">
          {config.fields.map(renderField)}
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        message={`Delete "${deleting?.name || deleting?.title || ""}"?`}
        onCancel={() => setDeleting(null)}
        onConfirm={confirmDelete}
        loading={busy}
      />
    </>
  );
}
