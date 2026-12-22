"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { buildBuyerWhatsAppMessage } from "@/lib/contact";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

type Role = "superadmin" | "supplier" | "salesperson";

type SupplierRef = {
  _id?: string;
  name?: string;
  companyName?: string;
};

type TeamMember = {
  _id: string;
  name: string;
  email: string;
  role: Role;
  supplier?: SupplierRef | string | null;
  isActive: boolean;
};

type Note = {
  _id?: string;
  message: string;
  authorName?: string;
  authorRole?: string;
  createdAt?: string;
};

type LeadStatus =
  | "new"
  | "cnr_1"
  | "cnr_2"
  | "cnr_3"
  | "not_reachable"
  | "switch_off"
  | "details_shared"
  | "office_visit"
  | "interest"
  | "payment_done";

type Lead = {
  _id: string;
  buyerName: string;
  buyerPhone: string;
  source?: string;
  quantity?: string;
  city?: string;
  productName?: string;
  budget?: number | null;
  message?: string;
  supplier?: SupplierRef | string | null;
  status: LeadStatus | string;
  notes?: Note[];
  assignedTo?: { _id?: string; name?: string; role?: string } | null;
  assignedBy?: { name?: string; role?: string } | null;
  createdBy?: { name?: string } | null;
  createdAt: string;
  lastActivityAt?: string;
};

const statusOptions: { value: LeadStatus; label: string }[] = [
  { value: "new", label: "New" },
  { value: "cnr_1", label: "CNR 1" },
  { value: "cnr_2", label: "CNR 2" },
  { value: "cnr_3", label: "CNR 3" },
  { value: "not_reachable", label: "Not Reachable" },
  { value: "switch_off", label: "Switch Off" },
  { value: "details_shared", label: "Details Shared" },
  { value: "office_visit", label: "Office Visit" },
  { value: "interest", label: "Interest" },
  { value: "payment_done", label: "Payment Done" },
];

const statusStyles: Record<string, string> = {
  new: "bg-blue-50 text-blue-700 ring-blue-200",
  cnr_1: "bg-amber-50 text-amber-700 ring-amber-200",
  cnr_2: "bg-amber-50 text-amber-700 ring-amber-200",
  cnr_3: "bg-amber-50 text-amber-700 ring-amber-200",
  not_reachable: "bg-rose-50 text-rose-700 ring-rose-200",
  switch_off: "bg-slate-100 text-slate-700 ring-slate-200",
  details_shared: "bg-cyan-50 text-cyan-700 ring-cyan-200",
  office_visit: "bg-violet-50 text-violet-700 ring-violet-200",
  interest: "bg-indigo-50 text-indigo-700 ring-indigo-200",
  payment_done: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  contacted: "bg-amber-50 text-amber-700 ring-amber-200",
  closed: "bg-emerald-50 text-emerald-700 ring-emerald-200",
};

const statusLabel = (status: string) =>
  statusOptions.find((option) => option.value === status)?.label ||
  ({ contacted: "Contacted", closed: "Closed" } as Record<string, string>)[status] ||
  status;

export default function AdminLeadDetailPage() {
  const params = useParams<{ id: string }>();
  const id = String(params?.id || "");
  const router = useRouter();

  const [admin, setAdmin] = useState<{ role?: string; supplier?: SupplierRef | null } | null>(null);
  const [team, setTeam] = useState<TeamMember[]>([]);
  const [lead, setLead] = useState<Lead | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [savingNote, setSavingNote] = useState(false);
  const [updating, setUpdating] = useState(false);

  const token = () =>
    typeof window !== "undefined" ? localStorage.getItem("advixio_admin_token") || localStorage.getItem("advixio_token") || "" : "";

  const authHeaders = () => ({
    Authorization: `Bearer ${token()}`,
    "Content-Type": "application/json",
  });

  const load = useCallback(
    async (showLoading = false) => {
      const t = token();
      if (!t) {
        router.replace("/login");
        return;
      }
      if (showLoading) setLoading(true);
      setError("");

      try {
        const [meRes, leadRes, teamRes] = await Promise.all([
          fetch(`${API_URL}/admin/me`, {
            headers: { Authorization: `Bearer ${t}` },
            cache: "no-store",
          }),
          fetch(`${API_URL}/leads/${id}`, {
            headers: { Authorization: `Bearer ${t}` },
            cache: "no-store",
          }),
          fetch(`${API_URL}/admin/team`, {
            headers: { Authorization: `Bearer ${t}` },
            cache: "no-store",
          }),
        ]);

        if (meRes.status === 401 || leadRes.status === 401) {
          localStorage.removeItem("advixio_admin_token");
          localStorage.removeItem("advixio_admin");
          router.replace("/login");
          return;
        }

        const meJson = await meRes.json();
        if (meRes.ok && meJson.success) setAdmin(meJson.admin || null);

        const leadJson = await leadRes.json();
        if (!leadRes.ok || !leadJson.success) {
          throw new Error(leadJson.message || "Unable to load lead.");
        }
        setLead(leadJson.data || null);

        if (teamRes.ok) {
          const teamJson = await teamRes.json();
          if (teamJson.success && Array.isArray(teamJson.data)) setTeam(teamJson.data);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Unable to load lead.");
      } finally {
        setLoading(false);
      }
    },
    [id, router]
  );

  useEffect(() => {
    if (!id) return;
    const timer = setTimeout(() => {
      void load(false);
    }, 0);
    return () => clearTimeout(timer);
  }, [id, load]);

  const updateStatus = async (status: LeadStatus) => {
    if (!lead) return;
    setUpdating(true);
    setError("");
    try {
      const res = await fetch(`${API_URL}/leads/${lead._id}/status`, {
        method: "PATCH",
        headers: authHeaders(),
        body: JSON.stringify({ status }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message || "Unable to update status.");
      setLead(json.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update status.");
    } finally {
      setUpdating(false);
    }
  };

  const assignLead = async (assignedTo: string) => {
    if (!lead) return;
    setUpdating(true);
    setError("");
    try {
      const res = await fetch(`${API_URL}/leads/${lead._id}/assign`, {
        method: "PATCH",
        headers: authHeaders(),
        body: JSON.stringify({ assignedTo: assignedTo || null }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message || "Unable to assign lead.");
      setLead(json.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to assign lead.");
    } finally {
      setUpdating(false);
    }
  };

  const addNote = async (e: FormEvent) => {
    e.preventDefault();
    if (!lead || note.trim().length < 2) return;
    setSavingNote(true);
    setError("");
    try {
      const res = await fetch(`${API_URL}/leads/${lead._id}/notes`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({ message: note.trim() }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message || "Unable to add note.");
      setLead(json.data);
      setNote("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to add note.");
    } finally {
      setSavingNote(false);
    }
  };

  const canAssign = admin?.role === "superadmin";
  const canEditStatus = admin?.role === "superadmin" || admin?.role === "salesperson";

  const supplierIdOf = (value?: SupplierRef | string | null) =>
    typeof value === "string" ? value : value?._id || "";

  const supplierNameOf = (value?: SupplierRef | string | null) =>
    typeof value === "string"
      ? "Selected supplier"
      : value?.companyName || value?.name || "No supplier";

  const supplierLabel = (value?: SupplierRef | string | null) =>
    typeof value === "string" ? "" : value?.companyName || value?.name || "";

  const assignableTeam = team.filter(
    (member) =>
      member.isActive &&
      member.role === "salesperson" &&
      Boolean(lead) &&
      Boolean(supplierIdOf(lead?.supplier)) &&
      supplierIdOf(member.supplier) === supplierIdOf(lead?.supplier)
  );

  const fmt = (d?: string) => (d ? new Date(d).toLocaleString("en-IN") : "—");
  const formatBudget = (value?: number | null) =>
    value === null || value === undefined
      ? "Not specified"
      : `\u20B9${Number(value).toLocaleString("en-IN")}`;
  const digits = lead?.buyerPhone.replace(/\D/g, "") || "";
  const whatsappNumber = digits.length === 10 ? `91${digits}` : digits;
  const whatsappMessage = lead
    ? buildBuyerWhatsAppMessage({
        buyerName: lead.buyerName,
        supplierName: supplierLabel(lead.supplier) || supplierLabel(admin?.supplier),
        productName: lead.productName,
        city: lead.city,
      })
    : "";

  return (
    <main className="min-h-screen bg-[#F4F6FB] text-slate-800">
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="mb-2 flex items-center gap-2 text-xs text-slate-400">
              <Link href="/admin/dashboard" className="hover:text-indigo-600">Dashboard</Link>
              <span>/</span>
              <Link href="/admin/leads" className="hover:text-indigo-600">Leads</Link>
              <span>/</span>
              <span className="font-bold text-indigo-600">Lead Detail</span>
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">External Lead Detail</h1>
            <p className="mt-1 text-sm text-slate-500">
              Assign owner, update status and track activity notes.
            </p>
          </div>
          <Link
            href="/admin/leads"
            className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-600 shadow-sm hover:border-indigo-200 hover:text-indigo-600"
          >
            ← Back to Leads
          </Link>
        </div>

        {error && (
          <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
            {error}
          </div>
        )}

        {loading ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-sm text-slate-500">
            Loading lead...
          </div>
        ) : !lead ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-sm text-slate-500">
            Lead not found.
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
            <section className="space-y-6">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wide text-slate-400">Buyer</p>
                    <h2 className="mt-1 text-xl font-extrabold text-slate-900">{lead.buyerName}</h2>
                    <p className="mt-1 text-sm text-slate-600">{lead.buyerPhone}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {lead.budget !== null && lead.budget !== undefined && (
                      <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-extrabold text-amber-700">
                        {formatBudget(lead.budget)}
                      </span>
                    )}
                    {lead.supplier && (
                      <span className="rounded-full bg-violet-50 px-3 py-1 text-xs font-extrabold text-violet-700">
                        {supplierNameOf(lead.supplier)}
                      </span>
                    )}
                    <span
                      className={`inline-flex rounded-full px-3 py-1 text-xs font-extrabold ring-1 ${
                        statusStyles[lead.status] || statusStyles.new
                      }`}
                    >
                      {statusLabel(lead.status)}
                    </span>
                  </div>
                </div>

                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  <Info label="Supplier" value={supplierNameOf(lead.supplier)} />
                  <Info label="City" value={lead.city || "Not specified"} />
                  <Info label="Product / Service" value={lead.productName || "Not specified"} />
                  <Info label="Quantity" value={lead.quantity || "Not specified"} />
                  <Info label="Budget" value={formatBudget(lead.budget)} />
                  <Info label="Created" value={fmt(lead.createdAt)} />
                  <Info label="Last activity" value={fmt(lead.lastActivityAt)} />
                  <Info
                    label="Assigned to"
                    value={
                      lead.assignedTo?.name
                        ? `${lead.assignedTo.name} (${lead.assignedTo.role || "admin"})`
                        : "Unassigned"
                    }
                  />
                  <Info label="Created by" value={lead.createdBy?.name || "Admin"} />
                  <Info
                    label="Assigned by"
                    value={lead.assignedBy?.name || "—"}
                  />
                </div>

                <div className="mt-4 rounded-xl border border-slate-100 bg-slate-50 p-4">
                  <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                    Requirement / Notes
                  </p>
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-700">
                    {lead.message || "No requirement provided."}
                  </p>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h3 className="text-base font-extrabold text-slate-900">Notes / Activity</h3>
                <div className="mt-4 space-y-3">
                  {(lead.notes || []).length === 0 ? (
                    <p className="text-sm text-slate-400">No notes yet.</p>
                  ) : (
                    [...(lead.notes || [])].reverse().map((item) => (
                      <div
                        key={String(item._id || `${item.createdAt}-${item.message}`)}
                        className="rounded-xl border border-slate-100 bg-slate-50 p-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-xs font-bold text-slate-700">
                            {item.authorName || "Admin"}{" "}
                            <span className="font-semibold text-slate-400">
                              ({item.authorRole || "admin"})
                            </span>
                          </p>
                          <p className="text-[11px] text-slate-400">{fmt(item.createdAt)}</p>
                        </div>
                        <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-700">
                          {item.message}
                        </p>
                      </div>
                    ))
                  )}
                </div>

                {canEditStatus ? (
                  <form onSubmit={addNote} className="mt-5 border-t border-slate-100 pt-4">
                    <label className="text-xs font-bold uppercase tracking-wide text-slate-400">
                      Add note
                    </label>
                    <textarea
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      rows={4}
                      placeholder="Call outcome, next step, follow-up detail..."
                      className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50"
                    />
                    <div className="mt-3 flex justify-end">
                      <button
                        type="submit"
                        disabled={savingNote || note.trim().length < 2}
                        className="rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-60"
                      >
                        {savingNote ? "Saving..." : "Add Note"}
                      </button>
                    </div>
                  </form>
                ) : (
                  <p className="mt-5 border-t border-slate-100 pt-4 text-xs text-slate-400">
                    Supplier accounts are read-only. Only Superadmin and Sales Person can add notes.
                  </p>
                )}
              </div>
            </section>

            <aside className="space-y-6">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h3 className="text-base font-extrabold text-slate-900">Manage Lead</h3>
                <div className="mt-4 space-y-4">
                  <label className="block text-xs font-semibold text-slate-500">
                    Status
                    <select
                      value={lead.status}
                      disabled={!canEditStatus || updating}
                      onChange={(e) => void updateStatus(e.target.value as LeadStatus)}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm font-semibold text-slate-700 outline-none focus:border-indigo-400"
                    >
                      {statusOptions.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="block text-xs font-semibold text-slate-500">
                    Assign to (sales person)
                    <select
                      value={lead.assignedTo?._id || ""}
                      disabled={updating || !canAssign}
                      onChange={(e) => void assignLead(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm font-semibold text-slate-700 outline-none focus:border-indigo-400 disabled:bg-slate-50"
                    >
                      <option value="">Unassigned</option>
                      {assignableTeam.map((member) => (
                        <option key={member._id} value={member._id}>
                          {member.name} ({member.role})
                        </option>
                      ))}
                    </select>
                    {!canAssign && (
                      <span className="mt-1 block text-[11px] text-slate-400">
                        Only superadmin can assign leads.
                      </span>
                    )}
                  </label>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h3 className="text-base font-extrabold text-slate-900">Quick Actions</h3>
                <div className="mt-4 flex flex-col gap-2">
                  <a
                    href={`tel:${digits}`}
                    className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-bold text-slate-700 hover:border-indigo-200 hover:text-indigo-600"
                  >
                    Call Buyer
                  </a>
                  <a
                    href={`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(whatsappMessage)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white hover:bg-emerald-700"
                  >
                    WhatsApp Buyer
                  </a>
                </div>
              </div>
            </aside>
          </div>
        )}
      </div>
    </main>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-slate-100 bg-slate-50 px-4 py-3">
      <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">{label}</p>
      <p className="mt-1 break-words text-sm font-semibold text-slate-700">{value}</p>
    </div>
  );
}
