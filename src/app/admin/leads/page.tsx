"use client";

import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { gzipFileForUpload } from "@/lib/fileCompression";
import {
  CalendarDays,
  ChevronRight,
  ClipboardList,
  MessageCircle,
  Phone,
  Plus,
  RefreshCw,
  Search,
  UserRound,
} from "lucide-react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

type Role = "superadmin" | "supplier" | "salesperson";

type SupplierRef = {
  _id?: string;
  name?: string;
  companyName?: string;
};

type Supplier = {
  _id: string;
  name: string;
  companyName?: string;
  email?: string;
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
  budget?: number | null;
  message?: string;
  supplier?: SupplierRef | string | null;
  status: LeadStatus | string;
  notes?: Note[];
  assignedTo?: { _id?: string; name?: string; role?: string } | null;
  createdAt: string;
  lastActivityAt?: string;
};

type BulkResult = {
  created: number;
  skippedExisting: number;
  invalid: number;
  errors: { row: number; reason: string }[];
  distribution: { _id: string; name: string; count: number }[];
  supplier?: { _id: string; name: string };
};

type Pagination = {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage?: boolean;
  hasPrevPage?: boolean;
};

type Stats = { total: number; new: number; interest: number; paymentDone: number };
type StatusFilter = "all" | LeadStatus;

const initialStats: Stats = { total: 0, new: 0, interest: 0, paymentDone: 0 };
const initialPagination: Pagination = { total: 0, page: 1, limit: 20, totalPages: 1 };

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

const statusConfig: Record<string, { label: string; style: string; dot: string }> = {
  new: { label: "New", style: "bg-blue-50 text-blue-700 ring-blue-100", dot: "bg-blue-500" },
  cnr_1: { label: "CNR 1", style: "bg-amber-50 text-amber-700 ring-amber-100", dot: "bg-amber-500" },
  cnr_2: { label: "CNR 2", style: "bg-amber-50 text-amber-700 ring-amber-100", dot: "bg-amber-500" },
  cnr_3: { label: "CNR 3", style: "bg-amber-50 text-amber-700 ring-amber-100", dot: "bg-amber-500" },
  not_reachable: { label: "Not Reachable", style: "bg-rose-50 text-rose-700 ring-rose-100", dot: "bg-rose-500" },
  switch_off: { label: "Switch Off", style: "bg-slate-100 text-slate-700 ring-slate-200", dot: "bg-slate-500" },
  details_shared: { label: "Details Shared", style: "bg-cyan-50 text-cyan-700 ring-cyan-100", dot: "bg-cyan-500" },
  office_visit: { label: "Office Visit", style: "bg-violet-50 text-violet-700 ring-violet-100", dot: "bg-violet-500" },
  interest: { label: "Interest", style: "bg-indigo-50 text-indigo-700 ring-indigo-100", dot: "bg-indigo-500" },
  payment_done: { label: "Payment Done", style: "bg-emerald-50 text-emerald-700 ring-emerald-100", dot: "bg-emerald-500" },
  contacted: { label: "Contacted", style: "bg-amber-50 text-amber-700 ring-amber-100", dot: "bg-amber-500" },
  closed: { label: "Closed", style: "bg-emerald-50 text-emerald-700 ring-emerald-100", dot: "bg-emerald-500" },
};

const emptyForm = {
  buyerName: "",
  buyerPhone: "",
  quantity: "",
  budget: "",
  message: "",
  supplier: "",
  assignedTo: "",
};

export default function AdminLeadsPage() {
  const router = useRouter();

  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [page, setPage] = useState(1);

  const [stats, setStats] = useState<Stats>(initialStats);
  const [pagination, setPagination] = useState<Pagination>(initialPagination);
  const [admin, setAdmin] = useState<{ role?: string } | null>(null);
  const [team, setTeam] = useState<TeamMember[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [updatingId, setUpdatingId] = useState("");
  const [assigningId, setAssigningId] = useState("");

  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [creating, setCreating] = useState(false);

  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [bulkSupplier, setBulkSupplier] = useState("");
  const [fileKey, setFileKey] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState<BulkResult | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const getToken = () =>
    typeof window !== "undefined" ? localStorage.getItem("advixio_admin_token") || "" : "";

  const authHeaders = () => ({
    Authorization: `Bearer ${getToken()}`,
    "Content-Type": "application/json",
  });

  const canAssign = admin?.role === "superadmin";
  const canEditStatus = admin?.role === "superadmin" || admin?.role === "salesperson";

  const supplierIdOf = (value?: SupplierRef | string | null) =>
    typeof value === "string" ? value : value?._id || "";

  const supplierNameOf = (value?: SupplierRef | string | null) => {
    if (typeof value === "string") {
      const match = suppliers.find((supplier) => supplier._id === value);
      return match?.companyName || match?.name || "Selected supplier";
    }
    return value?.companyName || value?.name || "No supplier";
  };

  const assignableTeam = (value?: SupplierRef | string | null) => {
    const selectedSupplier = supplierIdOf(value);
    return team.filter(
      (member) =>
        member.isActive &&
        member.role === "salesperson" &&
        Boolean(selectedSupplier) &&
        supplierIdOf(member.supplier) === selectedSupplier
    );
  };

  const formatBudget = (value?: number | null) =>
    value === null || value === undefined
      ? ""
      : `₹${Number(value).toLocaleString("en-IN")}`;

  const loadMe = async () => {
    const token = getToken();
    if (!token) return;
    try {
      const res = await fetch(`${API_URL}/admin/me`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      });
      const json = await res.json();
      if (res.ok && json.success) setAdmin(json.admin || null);
    } catch {}
  };

  const loadTeam = async () => {
    const token = getToken();
    if (!token) return;
    try {
      const res = await fetch(`${API_URL}/admin/team`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      });
      const json = await res.json();
      if (res.ok && json.success && Array.isArray(json.data)) setTeam(json.data);
    } catch {}
  };

  const loadSuppliers = async () => {
    const token = getToken();
    if (!token) return;
    try {
      const res = await fetch(`${API_URL}/admin/users?type=supplier&limit=100`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      });
      const json = await res.json();
      if (res.ok && json.success && Array.isArray(json.data)) setSuppliers(json.data);
    } catch {}
  };

  const fetchLeads = useCallback(async () => {
    const token = getToken();
    if (!token) {
      router.replace("/login");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: "20",
        search,
        status,
        refreshKey: String(refreshKey),
      });

      const response = await fetch(`${API_URL}/leads?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      });

      if (response.status === 401 || response.status === 403) {
        localStorage.removeItem("advixio_admin_token");
        localStorage.removeItem("advixio_admin");
        router.replace("/login");
        return;
      }

      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to load leads.");
      }

      setLeads(Array.isArray(result.data) ? result.data : []);
      if (result.pagination) setPagination({ ...initialPagination, ...result.pagination });
      if (result.stats) {
        setStats({
          total: Number(result.stats.total) || 0,
          new: Number(result.stats.new) || 0,
          interest: Number(result.stats.interest) || 0,
          paymentDone: Number(result.stats.paymentDone) || 0,
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load leads.");
    } finally {
      setLoading(false);
    }
  }, [page, search, status, router, refreshKey]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadMe();
      void loadTeam();
      void loadSuppliers();
      void fetchLeads();
    }, 0);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fetchLeads]);

  const createLead = async (e: FormEvent) => {
    e.preventDefault();
    setError("");

    if (form.buyerName.trim().length < 2) {
      setError("Please enter the buyer's name.");
      return;
    }
    if (form.buyerPhone.replace(/\D/g, "").length < 10) {
      setError("Please enter a valid mobile number.");
      return;
    }

    const budgetRaw = form.budget.trim();
    if (
      budgetRaw &&
      (!/^\d+(\.\d{1,2})?$/.test(budgetRaw) || Number(budgetRaw) < 0)
    ) {
      setError("Budget must be a numeric amount.");
      return;
    }

    setCreating(true);
    try {
      const payload = {
        buyerName: form.buyerName.trim(),
        buyerPhone: form.buyerPhone.trim(),
        quantity: form.quantity.trim(),
        budget: budgetRaw ? Number(budgetRaw) : null,
        message: form.message.trim(),
        supplier: canAssign ? form.supplier || null : undefined,
        assignedTo: canAssign ? form.assignedTo || null : undefined,
      };

      const res = await fetch(`${API_URL}/leads`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message || "Unable to create lead.");

      const created = json.data as Lead;
      setLeads((prev) => [created, ...prev].slice(0, pagination.limit));
      setStats((prev) => ({ ...prev, total: prev.total + 1, new: prev.new + 1 }));
      setPagination((prev) => ({ ...prev, total: prev.total + 1 }));
      setForm(emptyForm);
      setShowCreate(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to create lead.");
    } finally {
      setCreating(false);
    }
  };

  const downloadTemplate = async () => {
    setError("");
    try {
      const res = await fetch(`${API_URL}/leads/template`, {
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      if (!res.ok) throw new Error("Unable to download template.");

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "lead-bulk-template.xlsx";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to download template.");
    }
  };

  const uploadBulkLeads = async () => {
    if (!bulkSupplier) {
      setError("Please select the supplier these leads belong to.");
      return;
    }
    if (!uploadFile) {
      setError("Please choose an Excel file first.");
      return;
    }

    setUploading(true);
    setError("");
    setUploadResult(null);

    try {
      const { file } = await gzipFileForUpload(uploadFile);
      const formData = new FormData();
      formData.append("supplier", bulkSupplier);
      formData.append("file", file, uploadFile.name);

      const res = await fetch(`${API_URL}/leads/bulk`, {
        method: "POST",
        headers: { Authorization: `Bearer ${getToken()}` },
        body: formData,
      });
      const json = await res.json();

      if (!res.ok || !json.success) {
        throw new Error(json.message || "Unable to upload leads.");
      }

      setUploadResult(json.data as BulkResult);
      setUploadFile(null);
      setFileKey((value) => value + 1);
      setPage(1);
      setSearch("");
      setSearchInput("");
      setStatus("all");
      setRefreshKey((value) => value + 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to upload leads.");
    } finally {
      setUploading(false);
    }
  };

  const updateStatus = async (id: string, nextStatus: LeadStatus) => {
    setUpdatingId(id);
    setError("");
    try {
      const res = await fetch(`${API_URL}/leads/${id}/status`, {
        method: "PATCH",
        headers: authHeaders(),
        body: JSON.stringify({ status: nextStatus }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message || "Unable to update status.");
      const updated = json.data as Lead;
      setLeads((prev) => prev.map((lead) => (lead._id === id ? updated : lead)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update status.");
    } finally {
      setUpdatingId("");
    }
  };

  const assignLead = async (id: string, assignedTo: string) => {
    setAssigningId(id);
    setError("");
    try {
      const res = await fetch(`${API_URL}/leads/${id}/assign`, {
        method: "PATCH",
        headers: authHeaders(),
        body: JSON.stringify({ assignedTo: assignedTo || null }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message || "Unable to assign lead.");
      const updated = json.data as Lead;
      setLeads((prev) => prev.map((lead) => (lead._id === id ? updated : lead)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to assign lead.");
    } finally {
      setAssigningId("");
    }
  };

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  };

  const clearFilters = () => {
    setSearchInput("");
    setSearch("");
    setStatus("all");
    setPage(1);
  };

  const formatDate = (date?: string) => {
    if (!date) return "Date unavailable";
    const parsed = new Date(date);
    if (Number.isNaN(parsed.getTime())) return "Date unavailable";
    return parsed.toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const whatsappHref = (name: string, phone: string) => {
    const digits = phone.replace(/\D/g, "");
    const number = digits.length === 10 ? `91${digits}` : digits;
    return `https://wa.me/${number}?text=${encodeURIComponent(
      `Hello ${name}, regarding your enquiry on Advixio360.`
    )}`;
  };

  const statCards = [
    { title: "Total Leads", value: stats.total, icon: ClipboardList, color: "indigo" },
    { title: "New Leads", value: stats.new, icon: UserRound, color: "blue" },
    { title: "Interest", value: stats.interest, icon: ClipboardList, color: "amber" },
    { title: "Payment Done", value: stats.paymentDone, icon: ClipboardList, color: "emerald" },
  ];

  const colorClasses = {
    indigo: { bg: "bg-indigo-50", text: "text-indigo-600", line: "bg-indigo-500" },
    blue: { bg: "bg-blue-50", text: "text-blue-600", line: "bg-blue-500" },
    amber: { bg: "bg-amber-50", text: "text-amber-600", line: "bg-amber-500" },
    emerald: { bg: "bg-emerald-50", text: "text-emerald-600", line: "bg-emerald-500" },
  };

  return (
    <main className="min-h-screen bg-[#F4F6FB] text-slate-800">
      <div className="mx-auto w-full max-w-[1500px] px-3 py-5 sm:px-6 sm:py-8 lg:px-9">
        <header className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="mb-2 flex items-center gap-2 text-xs text-slate-400">
              <Link href="/admin/dashboard" className="hover:text-indigo-600">Dashboard</Link>
              <span>/</span>
              <span className="font-bold text-indigo-600">Leads</span>
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              External Leads
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Leads captured outside website enquiries.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {canAssign && (
              <Link
                href="/admin/enquiries"
                className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-600 shadow-sm hover:border-indigo-200 hover:text-indigo-600"
              >
                Enquiries
              </Link>
            )}
            {canAssign && (
              <Link
                href="/admin/team"
                className="rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-3 text-sm font-bold text-indigo-700 hover:bg-indigo-100"
              >
                Team
              </Link>
            )}
            {canAssign && (
              <button
                onClick={() => setShowCreate((value) => !value)}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-600/20 hover:bg-indigo-700"
              >
                <Plus size={16} /> {showCreate ? "Close Form" : "Add Lead"}
              </button>
            )}
            <button
              onClick={() => void fetchLeads()}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-600 shadow-sm hover:border-indigo-200 hover:text-indigo-600 disabled:opacity-60"
            >
              <RefreshCw size={16} className={loading ? "animate-spin" : ""} /> Refresh
            </button>
          </div>
        </header>

        {canAssign && showCreate && (
          <section className="mb-7 rounded-2xl border border-indigo-100 bg-white p-5 shadow-sm sm:p-6">
            <h2 className="text-lg font-extrabold text-slate-900">Add External Lead</h2>
            <p className="mt-1 text-xs text-slate-400">
              Select a supplier, then a sales person from that supplier. Only Superadmin can create and assign leads.
            </p>

            <form onSubmit={createLead} className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <Field label="Buyer Name" required>
                <input
                  value={form.buyerName}
                  onChange={(e) => setForm({ ...form, buyerName: e.target.value })}
                  placeholder="Full name"
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50"
                />
              </Field>

              <Field label="Mobile Number" required>
                <input
                  value={form.buyerPhone}
                  onChange={(e) => setForm({ ...form, buyerPhone: e.target.value })}
                  placeholder="10-digit mobile"
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50"
                />
              </Field>

              <Field label="Quantity">
                <input
                  value={form.quantity}
                  onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                  placeholder="e.g. 2 pieces"
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50"
                />
              </Field>

              <Field label="Budget">
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.budget}
                  onChange={(e) => setForm({ ...form, budget: e.target.value })}
                  placeholder="e.g. 500000"
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50"
                />
              </Field>

              {canAssign && (
                <Field label="Supplier">
                  <select
                    value={form.supplier}
                    onChange={(e) =>
                      setForm({ ...form, supplier: e.target.value, assignedTo: "" })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50"
                  >
                    <option value="">No supplier</option>
                    {suppliers.map((supplier) => (
                      <option key={supplier._id} value={supplier._id}>
                        {supplier.companyName || supplier.name}
                      </option>
                    ))}
                  </select>
                </Field>
              )}

              {canAssign && (
                <Field label="Assign To">
                  <select
                    value={form.assignedTo}
                    onChange={(e) => setForm({ ...form, assignedTo: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50"
                  >
                    <option value="">Unassigned</option>
                    {assignableTeam(form.supplier).map((member) => (
                      <option key={member._id} value={member._id}>
                        {member.name} ({member.role})
                      </option>
                    ))}
                  </select>
                </Field>
              )}

              <div className={canAssign ? "sm:col-span-2 lg:col-span-3" : "sm:col-span-2 lg:col-span-2"}>
                <Field label="Requirement / Notes">
                  <textarea
                    value={form.message}
                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                    rows={3}
                    placeholder="What does the buyer need?"
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50"
                  />
                </Field>
              </div>

              <div className="flex items-end">
                <button
                  type="submit"
                  disabled={creating}
                  className="w-full rounded-xl bg-slate-900 px-5 py-3 text-sm font-bold text-white hover:bg-indigo-600 disabled:opacity-60"
                >
                  {creating ? "Saving..." : "Save Lead"}
                </button>
              </div>
            </form>
          </section>
        )}

        {canAssign && (
          <section className="mb-7 rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h2 className="text-lg font-extrabold text-slate-900">Bulk Upload Leads</h2>
                <p className="mt-1 text-xs text-slate-500">
                  Choose a supplier first. Leads are split equally among that supplier&apos;s active sales people and duplicate mobile numbers are skipped.
                </p>
                <p className="mt-1 text-[11px] text-slate-400">
                  Columns: Buyer Name, Mobile Number, Quantity, Budget, Requirement / Notes
                </p>
              </div>
              <button
                type="button"
                onClick={() => void downloadTemplate()}
                className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-700 hover:bg-emerald-100"
              >
                Download Template
              </button>
            </div>

            <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-end">
              <label className="flex-1 text-xs font-bold uppercase tracking-wider text-slate-400">
                Supplier
                <select
                  value={bulkSupplier}
                  onChange={(e) => {
                    setBulkSupplier(e.target.value);
                    setUploadResult(null);
                  }}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50"
                >
                  <option value="">Select supplier</option>
                  {suppliers.map((supplier) => (
                    <option key={supplier._id} value={supplier._id}>
                      {supplier.companyName || supplier.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex-1 text-xs font-bold uppercase tracking-wider text-slate-400">
                Excel File (.xlsx / .xls)
                <input
                  key={fileKey}
                  type="file"
                  accept=".xlsx,.xls"
                  onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 outline-none focus:border-indigo-400 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-900 file:px-4 file:py-2 file:text-xs file:font-bold file:text-white"
                />
              </label>
              <button
                type="button"
                onClick={() => void uploadBulkLeads()}
                disabled={uploading || !uploadFile || !bulkSupplier}
                className="rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
              >
                {uploading ? "Uploading..." : "Upload Leads"}
              </button>
            </div>

            {uploadResult && (
              <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                <p className="text-sm font-bold text-emerald-800">
                  {uploadResult.created} lead{uploadResult.created === 1 ? "" : "s"} created and distributed among sales people
                  {uploadResult.supplier ? ` for ${uploadResult.supplier.name}` : ""}.
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <span className="rounded-full bg-white px-3 py-1 text-xs font-bold text-emerald-700">
                    Skipped duplicates: {uploadResult.skippedExisting}
                  </span>
                  <span className="rounded-full bg-white px-3 py-1 text-xs font-bold text-emerald-700">
                    Invalid rows: {uploadResult.invalid}
                  </span>
                </div>

                {uploadResult.distribution.length > 0 && (
                  <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {uploadResult.distribution.map((item) => (
                      <div
                        key={item._id}
                        className="rounded-lg border border-emerald-100 bg-white px-3 py-2 text-xs font-bold text-emerald-800"
                      >
                        {item.name}: {item.count} lead{item.count === 1 ? "" : "s"}
                      </div>
                    ))}
                  </div>
                )}

                {uploadResult.errors.length > 0 && (
                  <details className="mt-3 text-xs text-emerald-900">
                    <summary className="cursor-pointer font-bold">View row errors</summary>
                    <ul className="mt-2 space-y-1">
                      {uploadResult.errors.map((item, index) => (
                        <li key={`${item.row}-${index}`}>
                          Row {item.row}: {item.reason}
                        </li>
                      ))}
                    </ul>
                  </details>
                )}
              </div>
            )}
          </section>
        )}

        <section className="mb-7 grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
          {statCards.map((card) => {
            const color = colorClasses[card.color as keyof typeof colorClasses];
            const Icon = card.icon;
            return (
              <div
                key={card.title}
                className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm font-semibold text-slate-500">{card.title}</p>
                    <p className={`mt-3 text-3xl font-extrabold ${colorClasses[card.color as keyof typeof colorClasses].text}`}>
                      {card.value.toLocaleString("en-IN")}
                    </p>
                  </div>
                  <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${color.bg} ${color.text}`}>
                    <Icon size={22} />
                  </div>
                </div>
                <div className={`absolute bottom-0 left-0 h-1 w-full ${color.line}`} />
              </div>
            );
          })}
        </section>

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col gap-2 border-b border-slate-100 px-4 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div>
              <h2 className="text-lg font-extrabold text-slate-900">Lead Pipeline</h2>
              <p className="mt-1 text-xs text-slate-400">Assign, update and track every external lead</p>
            </div>
            <span className="w-fit rounded-lg bg-indigo-50 px-3 py-2 text-xs font-bold text-indigo-700">
              {pagination.total.toLocaleString("en-IN")} Records
            </span>
          </div>

          <div className="border-b border-slate-100 bg-slate-50/70 p-4 sm:px-6 sm:py-5">
            <form onSubmit={handleSearch} className="flex flex-col gap-2 sm:flex-row">
              <div className="relative min-w-0 flex-1">
                <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search name, phone, quantity or notes..."
                  className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-3 text-sm outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50"
                />
              </div>
              <button
                type="submit"
                className="rounded-xl bg-slate-900 px-5 py-3 text-sm font-bold text-white hover:bg-indigo-600"
              >
                Search
              </button>
            </form>

            <div className="mt-4 flex flex-wrap gap-2">
              {([{ value: "all", label: "All Leads" } as const, ...statusOptions]).map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => {
                    setStatus(option.value);
                    setPage(1);
                  }}
                  className={`rounded-lg px-4 py-2.5 text-xs font-bold transition ${
                    status === option.value
                      ? "bg-indigo-600 text-white shadow-sm"
                      : "border border-slate-200 bg-white text-slate-500 hover:border-indigo-200 hover:text-indigo-600"
                  }`}
                >
                  {option.label}
                </button>
              ))}

              {(search || status !== "all") && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="rounded-lg px-3 py-2 text-xs font-bold text-rose-600 hover:bg-rose-50"
                >
                  Clear Filters
                </button>
              )}
            </div>
          </div>

          {error && (
            <div className="m-4 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 sm:m-6">
              <p>{error}</p>
              <button onClick={() => void fetchLeads()} className="mt-2 font-bold underline">Try again</button>
            </div>
          )}

          {loading ? (
            <div className="space-y-4 p-5 sm:p-6">
              {[1, 2, 3].map((item) => (
                <div key={item} className="h-40 animate-pulse rounded-2xl border border-slate-100 bg-slate-50" />
              ))}
            </div>
          ) : leads.length === 0 ? (
            <div className="px-4 py-16 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
                <ClipboardList size={28} />
              </div>
              <h3 className="mt-4 text-lg font-extrabold text-slate-800">No leads found</h3>
              <p className="mx-auto mt-2 max-w-sm text-sm text-slate-400">
                Add a lead manually or clear your current filters.
              </p>
              <button
                onClick={() => setShowCreate(true)}
                className="mt-5 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white hover:bg-indigo-700"
              >
                Add Lead
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {leads.map((lead) => {
                const currentStatus = statusConfig[lead.status] || statusConfig.new;
                return (
                  <article key={lead._id} className="p-4 sm:p-6">
                    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
                      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-100 to-violet-100 text-lg font-extrabold text-indigo-700">
                            {lead.buyerName?.charAt(0)?.toUpperCase() || "L"}
                          </div>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="text-base font-extrabold text-slate-900 sm:text-lg">
                                {lead.buyerName}
                              </h3>
                              {lead.budget !== null && lead.budget !== undefined && (
                                <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-extrabold text-amber-700">
                                  {formatBudget(lead.budget)}
                                </span>
                              )}
                              {lead.supplier && (
                                <span className="rounded-full bg-violet-50 px-2.5 py-1 text-[10px] font-extrabold text-violet-700">
                                  {supplierNameOf(lead.supplier)}
                                </span>
                              )}
                              <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-extrabold ring-1 ${currentStatus.style}`}>
                                <span className={`h-1.5 w-1.5 rounded-full ${currentStatus.dot}`} />
                                {currentStatus.label}
                              </span>
                            </div>
                            <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-400">
                              <CalendarDays size={13} /> {formatDate(lead.createdAt)}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-2 sm:justify-end">
                          <a
                            href={`tel:${lead.buyerPhone.replace(/[^\d+]/g, "")}`}
                            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-green-600 px-4 py-3 text-xs font-extrabold text-white hover:bg-green-700 sm:flex-none sm:text-sm"
                          >
                            <Phone size={16} /> Call
                          </a>
                          <a
                            href={whatsappHref(lead.buyerName, lead.buyerPhone)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-xs font-extrabold text-white hover:bg-emerald-700 sm:flex-none sm:text-sm"
                          >
                            <MessageCircle size={16} /> WhatsApp
                          </a>
                        </div>
                      </div>

                      <div className="mt-5 grid gap-3 sm:grid-cols-2">
                        <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-4">
                          <p className="mb-2 text-xs font-extrabold uppercase tracking-wider text-slate-400">Buyer</p>
                          <p className="text-sm font-bold text-slate-800">{lead.buyerName}</p>
                          <p className="mt-1 break-all text-sm text-slate-500">{lead.buyerPhone}</p>
                        </div>
                        <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-4">
                          <p className="mb-2 text-xs font-extrabold uppercase tracking-wider text-slate-400">Requirement</p>
                          <p className="whitespace-pre-wrap text-sm leading-6 text-slate-600">
                            {lead.message || "No notes provided."}
                          </p>
                          {lead.quantity && (
                            <p className="mt-2 text-xs font-bold text-indigo-600">Quantity: {lead.quantity}</p>
                          )}
                          {lead.budget !== null && lead.budget !== undefined && (
                            <p className="mt-1 text-xs font-bold text-amber-600">
                              Budget: {formatBudget(lead.budget)}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="mt-4 grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-3">
                        <label className="block text-xs font-bold uppercase tracking-wider text-slate-400">
                          Status
                          <select
                            value={lead.status}
                            disabled={!canEditStatus || updatingId === lead._id}
                            onChange={(e) => void updateStatus(lead._id, e.target.value as LeadStatus)}
                            className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm font-bold text-slate-700 outline-none focus:border-indigo-400 disabled:opacity-60"
                          >
                            {statusOptions.map((option) => (
                              <option key={option.value} value={option.value}>
                                {option.label}
                              </option>
                            ))}
                          </select>
                        </label>

                        {canAssign ? (
                          <label className="block text-xs font-bold uppercase tracking-wider text-slate-400">
                            Assigned To
                            <select
                              value={lead.assignedTo?._id || ""}
                              disabled={assigningId === lead._id}
                              onChange={(e) => void assignLead(lead._id, e.target.value)}
                              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm font-bold text-slate-700 outline-none focus:border-indigo-400 disabled:opacity-60"
                            >
                              <option value="">Unassigned</option>
                              {assignableTeam(lead.supplier).map((member) => (
                                <option key={member._id} value={member._id}>
                                  {member.name} ({member.role})
                                </option>
                              ))}
                            </select>
                          </label>
                        ) : (
                          <div className="rounded-lg border border-slate-100 bg-slate-50 px-3 py-2">
                            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Assigned To</p>
                            <p className="mt-1 text-sm font-bold text-slate-700">
                              {lead.assignedTo?.name || "Unassigned"}
                            </p>
                          </div>
                        )}

                        <Link
                          href={`/admin/leads/${lead._id}`}
                          className="flex items-center justify-center gap-2 self-end rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 transition hover:bg-slate-900 hover:text-white"
                        >
                          Open Lead <ChevronRight size={15} />
                        </Link>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {!loading && pagination.totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/70 px-4 py-5 sm:px-6">
              <button
                disabled={!pagination.hasPrevPage}
                onClick={() => setPage((value) => Math.max(1, value - 1))}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-600 disabled:opacity-40"
              >
                Previous
              </button>
              <span className="text-xs font-bold text-slate-500">
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <button
                disabled={!pagination.hasNextPage}
                onClick={() => setPage((value) => value + 1)}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-600 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}

function Field({
  label,
  required,
  children,
}: {
  label: string;
  required?: boolean;
  children: ReactNode;
}) {
  return (
    <label className="block text-xs font-bold uppercase tracking-wider text-slate-400">
      {label} {required && <span className="text-rose-500">*</span>}
      <div className="mt-1">{children}</div>
    </label>
  );
}
