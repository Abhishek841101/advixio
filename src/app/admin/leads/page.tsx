"use client";

import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import AccessDenied from "@/components/admin/AccessDenied";
import { buildBuyerWhatsAppMessage } from "@/lib/contact";
import { gzipFileForUpload } from "@/lib/fileCompression";
import {
  followUpFilterOptions,
  getFollowUpBadge,
  priorityConfig,
  priorityOptions,
  type FollowUpFilter,
  type LeadPriority,
} from "@/lib/leadPlan";
import {
  BadgeIndianRupee,
  CalendarClock,
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleDot,
  ClipboardList,
  Filter,
  Flame,
  Layers,
  MessageCircle,
  Pencil,
  Phone,
  Plus,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  TrendingUp,
  UserPlus,
  X,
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
  city?: string;
  productName?: string;
  budget?: number | null;
  message?: string;
  supplier?: SupplierRef | string | null;
  status: LeadStatus | string;
  priority?: LeadPriority | null;
  followUpAt?: string | null;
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
type PriorityFilter = "all" | LeadPriority;

type EditForm = {
  buyerName: string;
  buyerPhone: string;
  quantity: string;
  city: string;
  productName: string;
  budget: string;
  source: string;
  message: string;
  supplier: string;
  assignedTo: string;
};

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
  city: "",
  productName: "",
  budget: "",
  source: "Manual",
  message: "",
  supplier: "",
  assignedTo: "",
};

export default function AdminLeadsPage() {
  const router = useRouter();

  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [accessDenied, setAccessDenied] = useState("");

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [assigneeFilter, setAssigneeFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState<PriorityFilter>("all");
  const [followUpFilter, setFollowUpFilter] = useState<FollowUpFilter>("all");
  const [page, setPage] = useState(1);

  const [stats, setStats] = useState<Stats>(initialStats);
  const [pagination, setPagination] = useState<Pagination>(initialPagination);
  const [admin, setAdmin] = useState<{ role?: string; supplier?: SupplierRef | null } | null>(null);
  const [team, setTeam] = useState<TeamMember[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [updatingId, setUpdatingId] = useState("");
  const [assigningId, setAssigningId] = useState("");
  const [deletingId, setDeletingId] = useState("");
  const [editingLead, setEditingLead] = useState<Lead | null>(null);
  const [editForm, setEditForm] = useState<EditForm>(emptyForm);
  const [savingEdit, setSavingEdit] = useState(false);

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
    typeof window !== "undefined" ? localStorage.getItem("advixio_admin_token") || localStorage.getItem("advixio_token") || "" : "";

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

  const supplierLabel = (value?: SupplierRef | string | null) => {
    if (typeof value === "string") {
      const match = suppliers.find((supplier) => supplier._id === value);
      return match?.companyName || match?.name || "";
    }
    return value?.companyName || value?.name || "";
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

  const employeeFilterOptions = () => {
    const map = new Map<string, string>();

    for (const member of team) {
      if (admin?.role === "supplier") {
        if (member.role !== "salesperson" || !member.isActive) continue;
      } else if (admin?.role === "superadmin") {
        if (member.role !== "salesperson") continue;
      } else {
        continue;
      }
      if (member._id) map.set(member._id, member.name || "Employee");
    }

    // Fallback: include assignees from loaded leads so names still appear
    // even if the team endpoint is unavailable/stale.
    for (const lead of leads) {
      const id = lead.assignedTo?._id;
      const name = lead.assignedTo?.name;
      if (id && name && !map.has(id)) map.set(id, name);
    }

    return Array.from(map.entries())
      .map(([id, name]) => ({ id, name }))
      .sort((a, b) => a.name.localeCompare(b.name));
  };

  const formatBudget = (value?: number | null) =>
    value === null || value === undefined
      ? ""
      : `\u20B9${Number(value).toLocaleString("en-IN")}`;

  const loadMe = async () => {
    const token = getToken();
    if (!token) return null;
    try {
      const res = await fetch(`${API_URL}/admin/me`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      });
      const json = await res.json().catch(() => null);
      if (res.status === 401) {
        localStorage.removeItem("advixio_admin_token");
        localStorage.removeItem("advixio_admin");
        router.replace("/login");
        return null;
      }
      if (res.status === 403) {
        setAccessDenied(
          json?.message ||
            "CRM access requires a listed product or the appropriate role."
        );
        return null;
      }
      if (res.ok && json?.success) {
        const currentAdmin = json.admin || null;
        setAdmin(currentAdmin);
        setAccessDenied("");
        return currentAdmin;
      }
    } catch {}
    return null;
  };

  const loadTeam = async () => {
    const token = getToken();
    if (!token) return;
    try {
      const res = await fetch(`${API_URL}/admin/employees`, {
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
        assignedTo: assigneeFilter,
        refreshKey: String(refreshKey),
      });
      if (admin?.role !== "supplier") {
        params.set("priority", priorityFilter);
        params.set("followUp", followUpFilter);
      }

      const response = await fetch(`${API_URL}/leads?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      });

      if (response.status === 401) {
        localStorage.removeItem("advixio_admin_token");
        localStorage.removeItem("advixio_admin");
        router.replace("/login");
        return;
      }

      const result = await response.json();
      if (response.status === 403) {
        setAccessDenied(
          result?.message ||
            "CRM access requires a listed product or the appropriate role."
        );
        return;
      }
      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to load leads.");
      }

      setAccessDenied("");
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
  }, [page, search, status, assigneeFilter, priorityFilter, followUpFilter, admin?.role, router, refreshKey]);

  useEffect(() => {
    let cancelled = false;

    const timer = setTimeout(() => {
      void (async () => {
        const currentAdmin = await loadMe();
        if (cancelled) return;
        if (!currentAdmin) {
          setLoading(false);
          return;
        }

        // Employee/supplier lists: superadmin needs both; supplier needs employees for
        // employee filtering (backend scopes to their salespersons).
        if (currentAdmin?.role === "superadmin") {
          await Promise.all([loadTeam(), loadSuppliers()]);
        } else if (currentAdmin?.role === "supplier") {
          await loadTeam();
        }

        if (!cancelled) await fetchLeads();
      })();
    }, 0);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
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
        city: form.city.trim(),
        productName: form.productName.trim(),
        budget: budgetRaw ? Number(budgetRaw) : null,
        message: form.message.trim(),
        source: form.source.trim() || "Manual",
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
      setAssigneeFilter("all");
      setPriorityFilter("all");
      setFollowUpFilter("all");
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

  const openEdit = (lead: Lead) => {
    setError("");
    setEditingLead(lead);
    setEditForm({
      buyerName: lead.buyerName || "",
      buyerPhone: lead.buyerPhone || "",
      quantity: lead.quantity || "",
      city: lead.city || "",
      productName: lead.productName || "",
      budget: lead.budget === null || lead.budget === undefined ? "" : String(lead.budget),
      source: lead.source || "Manual",
      message: lead.message || "",
      supplier: supplierIdOf(lead.supplier),
      assignedTo: lead.assignedTo?._id || "",
    });
  };

  const saveEdit = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingLead) return;
    setError("");

    if (editForm.buyerName.trim().length < 2) {
      setError("Please enter the buyer's name.");
      return;
    }
    if (editForm.buyerPhone.replace(/\D/g, "").length < 10) {
      setError("Please enter a valid mobile number.");
      return;
    }
    const budgetRaw = editForm.budget.trim();
    if (budgetRaw && (!/^\d+(\.\d{1,2})?$/.test(budgetRaw) || Number(budgetRaw) < 0)) {
      setError("Budget must be a numeric amount.");
      return;
    }

    setSavingEdit(true);
    try {
      const res = await fetch(`${API_URL}/leads/${editingLead._id}`, {
        method: "PATCH",
        headers: authHeaders(),
        body: JSON.stringify({
          buyerName: editForm.buyerName.trim(),
          buyerPhone: editForm.buyerPhone.trim(),
          quantity: editForm.quantity.trim(),
          city: editForm.city.trim(),
          productName: editForm.productName.trim(),
          budget: budgetRaw ? Number(budgetRaw) : null,
          source: editForm.source.trim() || "Manual",
          message: editForm.message.trim(),
          supplier: editForm.supplier || null,
          assignedTo: editForm.assignedTo || null,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message || "Unable to update lead.");
      const updated = json.data as Lead;
      setLeads((prev) => prev.map((lead) => (lead._id === updated._id ? updated : lead)));
      setEditingLead(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update lead.");
    } finally {
      setSavingEdit(false);
    }
  };

  const deleteLead = async (lead: Lead) => {
    if (!window.confirm(`Delete lead for "${lead.buyerName}"? This cannot be undone.`)) {
      return;
    }
    setDeletingId(lead._id);
    setError("");
    try {
      const res = await fetch(`${API_URL}/leads/${lead._id}`, {
        method: "DELETE",
        headers: authHeaders(),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message || "Unable to delete lead.");
      setLeads((prev) => prev.filter((item) => item._id !== lead._id));
      setRefreshKey((value) => value + 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to delete lead.");
    } finally {
      setDeletingId("");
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
    setAssigneeFilter("all");
    setPriorityFilter("all");
    setFollowUpFilter("all");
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

  const whatsappHref = (lead: Lead) => {
    const digits = lead.buyerPhone.replace(/\D/g, "");
    const number = digits.length === 10 ? `91${digits}` : digits;
    const message = buildBuyerWhatsAppMessage({
      buyerName: lead.buyerName,
      supplierName: supplierLabel(lead.supplier) || supplierLabel(admin?.supplier),
      productName: lead.productName,
      city: lead.city,
    });
    return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
  };

  const statCards = [
    { title: "Total Leads", value: stats.total, icon: Layers, color: "indigo", note: "All leads in your scope" },
    { title: "New Leads", value: stats.new, icon: UserPlus, color: "blue", note: "Need first follow-up" },
    { title: "Interest", value: stats.interest, icon: TrendingUp, color: "amber", note: "Showing buying intent" },
    { title: "Payment Done", value: stats.paymentDone, icon: BadgeIndianRupee, color: "emerald", note: "Successfully closed" },
  ];

  const colorClasses = {
    indigo: { bg: "bg-indigo-50", text: "text-indigo-600", line: "bg-indigo-500", ring: "ring-indigo-100", soft: "from-indigo-500/10 to-transparent" },
    blue: { bg: "bg-blue-50", text: "text-blue-600", line: "bg-blue-500", ring: "ring-blue-100", soft: "from-blue-500/10 to-transparent" },
    amber: { bg: "bg-amber-50", text: "text-amber-600", line: "bg-amber-500", ring: "ring-amber-100", soft: "from-amber-500/10 to-transparent" },
    emerald: { bg: "bg-emerald-50", text: "text-emerald-600", line: "bg-emerald-500", ring: "ring-emerald-100", soft: "from-emerald-500/10 to-transparent" },
  };

  if (accessDenied) {
    return <AccessDenied message={accessDenied} />;
  }

  return (
    <main className="min-h-screen bg-[#F6F8FC] text-slate-800">
      <div className="mx-auto w-full max-w-[1500px] px-3 py-5 sm:px-6 sm:py-8 lg:px-9">
        <header className="relative mb-7 overflow-hidden rounded-3xl border border-slate-200/70 bg-gradient-to-br from-slate-950 via-indigo-950 to-indigo-700 p-6 text-white shadow-[0_20px_60px_-20px_rgba(79,70,229,0.55)] sm:p-8">
          <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-white/10 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-20 left-1/3 h-56 w-56 rounded-full bg-indigo-300/20 blur-3xl" />
          <div className="relative flex flex-col gap-6 xl:flex-row xl:items-end xl:justify-between">
            <div>
              <div className="mb-3 flex flex-wrap items-center gap-2 text-xs text-indigo-100/80">
                <Link href="/admin/dashboard" className="font-medium transition hover:text-white">Dashboard</Link>
                <span className="text-indigo-200/60">/</span>
                <span className="font-semibold text-white">Leads</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.18em] text-indigo-100 backdrop-blur">
                  CRM Pipeline
                </span>
                <span className="inline-flex items-center rounded-full bg-emerald-400/15 px-3 py-1 text-[11px] font-semibold text-emerald-200 ring-1 ring-inset ring-emerald-300/20">
                  {pagination.total.toLocaleString("en-IN")} total leads
                </span>
              </div>
              <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                External Leads
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-indigo-100/85 sm:text-[15px]">
                Capture, assign, and follow up on leads from one premium workspace.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {canAssign && (
                <Link
                  href="/admin/enquiries"
                  className="inline-flex items-center rounded-xl border border-white/15 bg-white/10 px-4 py-3 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/15"
                >
                  Enquiries
                </Link>
              )}
              {canAssign && (
                <Link
                  href="/admin/team"
                  className="inline-flex items-center rounded-xl border border-white/15 bg-white/10 px-4 py-3 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/15"
                >
                  Team
                </Link>
              )}
              <Link
                href="/admin/change-password"
                className="inline-flex items-center rounded-xl border border-white/15 bg-white/10 px-4 py-3 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/15"
              >
                Change Password
              </Link>
              {canAssign && (
                <button
                  onClick={() => setShowCreate((value) => !value)}
                  className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-bold !text-slate-900 shadow-lg shadow-black/10 transition hover:-translate-y-0.5 hover:bg-indigo-50"
                >
                  <Plus size={16} /> {showCreate ? "Close Form" : "Add Lead"}
                </button>
              )}
              <button
                onClick={() => void fetchLeads()}
                disabled={loading}
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/10 disabled:opacity-60"
              >
                <RefreshCw size={16} className={loading ? "animate-spin" : ""} /> Refresh
              </button>
            </div>
          </div>
        </header>

        {canAssign && showCreate && (
          <section className="mb-7 rounded-3xl border border-slate-200/80 bg-white p-5 shadow-[0_10px_40px_-20px_rgba(15,23,42,0.2)] sm:p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-indigo-600">New Lead</p>
                <h2 className="mt-1 text-lg font-extrabold tracking-tight text-slate-900">Add External Lead</h2>
                <p className="mt-1 text-sm text-slate-500">
                  Select a supplier, then assign to a sales person from that supplier.
                </p>
              </div>
            </div>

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

              <Field label="City">
                <input
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  placeholder="e.g. Nagpur"
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50"
                />
              </Field>

              <Field label="Product Name">
                <input
                  value={form.productName}
                  onChange={(e) => setForm({ ...form, productName: e.target.value })}
                  placeholder="e.g. Industrial Machinery"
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
          <section className="mb-7 rounded-3xl border border-slate-200/80 bg-white p-5 shadow-[0_10px_40px_-20px_rgba(15,23,42,0.2)] sm:p-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-emerald-600">Bulk Import</p>
                <h2 className="mt-1 text-lg font-extrabold tracking-tight text-slate-900">Bulk Upload Leads</h2>
                <p className="mt-1 text-sm text-slate-500">
                  Choose a supplier first. Leads are split equally among that supplier&apos;s active sales people and duplicate mobile numbers are skipped.
                </p>
                <p className="mt-2 text-[11px] font-medium text-slate-400">
                  Columns: Buyer Name, Mobile Number, City, Product Name, Quantity, Budget, Requirement / Notes (City and Product Name are optional). Meta Ads exports are also accepted: first_name (+ last_name), phone_number, city, which_equipment_are_you_interested_in?, what_is_your_approximate_project_budget? — other Meta columns are ignored.
                </p>
              </div>
              <button
                type="button"
                onClick={() => void downloadTemplate()}
                className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-bold text-slate-700 transition hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700"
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
                Excel / CSV File (.xlsx / .xls / .csv)
                <input
                  key={fileKey}
                  type="file"
                  accept=".xlsx,.xls,.csv"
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

        <section className="mb-7 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
          {statCards.map((card) => {
            const color = colorClasses[card.color as keyof typeof colorClasses];
            const Icon = card.icon;
            return (
              <div
                key={card.title}
                className="group relative overflow-hidden rounded-3xl border border-slate-200/80 bg-white p-4 shadow-[0_10px_35px_-22px_rgba(15,23,42,0.35)] transition duration-200 hover:-translate-y-1 hover:shadow-[0_20px_45px_-24px_rgba(79,70,229,0.3)] sm:p-5"
              >
                <div className={`pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-br ${color.soft}`} />
                <div className="relative flex items-start justify-between gap-3 sm:gap-4">
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400 sm:text-[11px] sm:tracking-[0.16em]">{card.title}</p>
                    <p className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:mt-3 sm:text-4xl">
                      {card.value.toLocaleString("en-IN")}
                    </p>
                    <p className="mt-2 text-[11px] font-medium leading-4 text-slate-500 sm:text-xs">{card.note}</p>
                  </div>
                  <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${color.soft} ${color.text} ring-1 ring-inset ${color.ring} shadow-sm sm:h-12 sm:w-12`}>
                    <Icon className="h-5 w-5 sm:h-[22px] sm:w-[22px]" strokeWidth={2.2} />
                  </div>
                </div>
                <div className="relative mt-3 flex items-center gap-2 sm:mt-4">
                  <span className={`h-1.5 w-8 rounded-full ${color.line} sm:w-10`} />
                  <Sparkles size={11} className="text-slate-400" />
                  <span className="text-[11px] font-semibold text-slate-400">Live</span>
                </div>
              </div>
            );
          })}
        </section>

        <section className="overflow-hidden rounded-[28px] border border-slate-200/80 bg-white shadow-[0_16px_50px_-24px_rgba(15,23,42,0.28)]">
          <div className="flex flex-col gap-4 border-b border-slate-100 bg-gradient-to-r from-slate-50 via-white to-indigo-50/50 px-5 py-5 sm:px-7">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-lg shadow-indigo-200">
                  <SlidersHorizontal size={20} />
                </div>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-indigo-600">Pipeline</p>
                  <h2 className="mt-1 text-xl font-extrabold tracking-tight text-slate-900">Lead Pipeline</h2>
                  <p className="mt-1 text-sm text-slate-500">Assign, update and track every external lead in one place.</p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-600 shadow-sm">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                  {pagination.total.toLocaleString("en-IN")} records
                </span>
                <span className="inline-flex items-center gap-2 rounded-full border border-indigo-100 bg-indigo-50 px-3 py-2 text-xs font-bold text-indigo-700">
                  <Sparkles size={13} />
                  Premium CRM
                </span>
              </div>
            </div>
          </div>

          <div className="border-b border-slate-100 bg-slate-50/40 p-4 sm:px-7 sm:py-6">
            <div className="flex flex-col gap-5">
              <form onSubmit={handleSearch} className="flex flex-col gap-3 lg:flex-row lg:items-center">
                <div className="relative min-w-0 flex-1">
                  <Search size={17} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    placeholder="Search by name, phone, city, product or notes..."
                    className="w-full rounded-2xl border border-slate-200 bg-white py-3.5 pl-11 pr-4 text-sm font-medium text-slate-700 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50"
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl bg-slate-900 px-6 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-indigo-600 lg:flex-none"
                  >
                    <Search size={16} />
                    Search
                  </button>
                  {(searchInput.trim() || search || status !== "all" || assigneeFilter !== "all" || priorityFilter !== "all" || followUpFilter !== "all") && (
                    <button
                      type="button"
                      onClick={clearFilters}
                      className="inline-flex items-center justify-center gap-2 rounded-2xl border border-rose-200 bg-white px-5 py-3.5 text-sm font-bold text-rose-600 transition hover:bg-rose-50"
                    >
                      <X size={15} />
                      Clear
                    </button>
                  )}
                </div>
              </form>

              <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
                <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-2">
                    <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                      <Filter size={15} />
                    </div>
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-slate-400">Filter by status</p>
                      <p className="text-xs text-slate-500">Quickly narrow down your pipeline</p>
                    </div>
                  </div>
                  <p className="inline-flex w-fit items-center gap-2 rounded-full bg-slate-50 px-3 py-1.5 text-[11px] font-medium text-slate-500 ring-1 ring-inset ring-slate-200">
                    <CircleDot size={12} className={status === "all" ? "text-slate-400" : "text-indigo-600"} />
                    {status === "all" ? "Showing all statuses" : `Filtered: ${statusOptions.find((o) => o.value === status)?.label || status}`}
                  </p>
                </div>
                <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  {([{ value: "all", label: "All Leads" } as const, ...statusOptions]).map((option) => {
                    const active = status === option.value;
                    return (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => {
                          setStatus(option.value);
                          setPage(1);
                        }}
                        className={`group inline-flex shrink-0 items-center gap-2 rounded-2xl border px-3.5 py-2.5 text-xs font-bold transition-all duration-200 ${
                          active
                            ? "border-indigo-600 bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-lg shadow-indigo-200"
                            : "border-slate-200 bg-slate-50/80 text-slate-600 hover:-translate-y-0.5 hover:border-indigo-200 hover:bg-white hover:text-indigo-700 hover:shadow-sm"
                        }`}
                      >
                        <span className={`h-1.5 w-1.5 rounded-full ${active ? "bg-white" : "bg-slate-300 group-hover:bg-indigo-500"}`} />
                        {option.label}
                      </button>
                    );
                  })}
                </div>

                {(admin?.role === "superadmin" || admin?.role === "supplier") && (
                  <div className="mt-4 border-t border-slate-100 pt-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-slate-400">Filter by employee</p>
                        <p className="mt-1 text-xs text-slate-500">
                          {admin?.role === "supplier"
                            ? "See leads assigned to a specific salesperson."
                            : "See leads assigned to a specific salesperson/employee."}
                        </p>
                      </div>
                      <div className="w-full sm:w-72">
                        <label className="sr-only" htmlFor="assignee-filter">Assigned employee</label>
                        <div className="relative">
                          <UserPlus size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                          <select
                            id="assignee-filter"
                            value={assigneeFilter}
                            onChange={(e) => {
                              setAssigneeFilter(e.target.value);
                              setPage(1);
                            }}
                            className="w-full appearance-none rounded-2xl border border-slate-200 bg-white py-3 pl-9 pr-10 text-sm font-semibold text-slate-700 shadow-sm outline-none transition focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50"
                          >
                            <option value="all">All employees</option>
                            <option value="unassigned">Unassigned</option>
                            {employeeFilterOptions().map((member) => (
                              <option key={member.id} value={member.id}>
                                {member.name}
                              </option>
                            ))}
                          </select>
                          <ChevronDown size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {canEditStatus && (
                  <div className="mt-4 border-t border-slate-100 pt-4">
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-slate-400">Priority</p>
                        <div className="mt-2 flex flex-wrap gap-2">
                          {([{ value: "all", label: "All Priority" } as const, ...priorityOptions]).map((option) => {
                            const active = priorityFilter === option.value;
                            return (
                              <button
                                key={option.value}
                                type="button"
                                onClick={() => {
                                  setPriorityFilter(option.value);
                                  setPage(1);
                                }}
                                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition ${
                                  active
                                    ? "border-indigo-600 bg-indigo-600 text-white shadow-sm"
                                    : "border-slate-200 bg-white text-slate-600 hover:border-indigo-200 hover:text-indigo-700"
                                }`}
                              >
                                {option.value !== "all" && <Flame size={12} />}
                                {option.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                      <div className="w-full lg:w-64">
                        <label htmlFor="followup-filter" className="text-[11px] font-bold uppercase tracking-[0.16em] text-slate-400">
                          Follow-up
                        </label>
                        <div className="relative mt-2">
                          <CalendarClock size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                          <select
                            id="followup-filter"
                            value={followUpFilter}
                            onChange={(e) => {
                              setFollowUpFilter(e.target.value as FollowUpFilter);
                              setPage(1);
                            }}
                            className="w-full appearance-none rounded-2xl border border-slate-200 bg-white py-3 pl-9 pr-10 text-sm font-semibold text-slate-700 shadow-sm outline-none transition focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50"
                          >
                            {followUpFilterOptions.map((option) => (
                              <option key={option.value} value={option.value}>
                                {option.label}
                              </option>
                            ))}
                          </select>
                          <ChevronDown size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {error && (
            <div className="m-4 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 sm:m-6">
              <p>{error}</p>
              <button onClick={() => void fetchLeads()} className="mt-2 font-bold underline">Try again</button>
            </div>
          )}

          {loading ? (
            <div className="space-y-4 p-5 sm:p-7">
              {[1, 2, 3].map((item) => (
                <div key={item} className="h-44 animate-pulse rounded-3xl border border-slate-100 bg-gradient-to-r from-slate-50 via-white to-slate-50" />
              ))}
            </div>
          ) : leads.length === 0 ? (
            <div className="px-4 py-16 text-center sm:py-20">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-50 to-violet-50 text-indigo-600 ring-1 ring-indigo-100">
                <ClipboardList size={28} />
              </div>
              <p className="mt-5 text-[11px] font-bold uppercase tracking-[0.18em] text-indigo-600">Pipeline Clear</p>
              <h3 className="mt-2 text-xl font-extrabold tracking-tight text-slate-900">No leads found</h3>
              <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500">
                Add a lead manually or adjust your filters to see more results.
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                {canAssign && (
                  <button
                    onClick={() => setShowCreate(true)}
                    className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white shadow-sm shadow-indigo-200 hover:bg-indigo-700"
                  >
                    <Plus size={16} />
                    Add Lead
                  </button>
                )}
                {(search || status !== "all") && (
                  <button
                    onClick={clearFilters}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50"
                  >
                    <X size={15} />
                    Clear Filters
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-2 p-2 sm:gap-4 sm:p-5 lg:grid-cols-2">
              {leads.map((lead) => {
                const currentStatus = statusConfig[lead.status] || statusConfig.new;
                const priorityBadge =
                  canEditStatus && lead.priority ? priorityConfig[lead.priority] : null;
                const followUpBadge = canEditStatus ? getFollowUpBadge(lead.followUpAt) : null;
                return (
                  <article key={lead._id} className="min-w-0">
                    <div className="group overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-[0_8px_30px_-20px_rgba(15,23,42,0.18)] transition duration-200 hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-[0_20px_45px_-24px_rgba(79,70,229,0.28)]">
                      {/* Section 1: overview */}
                      <div className="p-4 sm:p-5">
                        <div className="flex items-start gap-3 sm:gap-4">
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 text-base font-extrabold text-white shadow-sm shadow-indigo-200 sm:h-12 sm:w-12">
                            {lead.buyerName?.charAt(0)?.toUpperCase() || "L"}
                          </div>
                          <div className="min-w-0 flex-1">
                            <h3 className="text-base font-extrabold tracking-tight text-slate-900 sm:text-lg">
                              {lead.buyerName || "-"}
                            </h3>
                            <div className="mt-1 flex flex-wrap items-center gap-2">
                              <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-extrabold ring-1 ${currentStatus.style}`}>
                                <span className={`h-1.5 w-1.5 rounded-full ${currentStatus.dot}`} />
                                {currentStatus.label}
                              </span>
                              {lead.supplier && (
                                <span className="rounded-full bg-violet-50 px-2.5 py-1 text-[10px] font-extrabold text-violet-700 ring-1 ring-violet-100">
                                  {supplierNameOf(lead.supplier)}
                                </span>
                              )}
                              {priorityBadge && (
                                <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-extrabold ring-1 ${priorityBadge.style}`}>
                                  <span className={`h-1.5 w-1.5 rounded-full ${priorityBadge.dot}`} />
                                  {priorityBadge.label}
                                </span>
                              )}
                              {followUpBadge && (
                                <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-extrabold ring-1 ${followUpBadge.style}`}>
                                  <CalendarClock size={11} />
                                  {followUpBadge.label}
                                </span>
                              )}
                            </div>
                            <div className="mt-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-3 sm:p-4">
                              <div className="flex w-full items-center justify-between gap-3">
                                <p className="text-xl font-extrabold tracking-tight text-amber-700 sm:text-2xl">
                                  Budget: {lead.budget !== null && lead.budget !== undefined ? formatBudget(lead.budget) : "-"}
                                </p>
                                <p className="inline-flex items-center gap-1.5 text-right text-xs font-semibold text-slate-500 sm:text-sm sm:whitespace-nowrap">
                                  <CalendarDays size={13} className="shrink-0 text-slate-400" />
                                  <span>{formatDate(lead.createdAt)}</span>
                                </p>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Section 2: buyer details (middle) */}
                      <div className="border-t border-slate-100 bg-slate-50/50 p-4 sm:p-5">
                        <p className="mb-3 inline-flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.14em] text-slate-400">
                          <UserPlus size={13} className="text-indigo-500" />
                          Buyer Details
                        </p>
                        <div className="grid grid-cols-2 gap-2 sm:gap-3">
                          <div className="rounded-2xl border border-slate-200/80 bg-white p-3 sm:p-4">
                            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">Phone</p>
                            {lead.buyerPhone ? (
                              <a href={`tel:${lead.buyerPhone.replace(/[^\d+]/g, "")}`} className="mt-1 block break-all text-sm font-semibold text-indigo-700 hover:underline">
                                {lead.buyerPhone}
                              </a>
                            ) : (
                              <p className="mt-1 text-sm font-semibold text-slate-800">-</p>
                            )}
                          </div>
                          <div className="rounded-2xl border border-slate-200/80 bg-white p-3 sm:p-4">
                            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">City</p>
                            <p className="mt-1 break-words text-sm font-semibold text-slate-800">{lead.city || "-"}</p>
                          </div>
                          <div className="rounded-2xl border border-slate-200/80 bg-white p-3 sm:p-4">
                            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">Product</p>
                            <p className="mt-1 break-words text-sm font-semibold text-slate-800">{lead.productName || "-"}</p>
                          </div>
                          <div className="rounded-2xl border border-slate-200/80 bg-white p-3 sm:p-4">
                            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">Quantity</p>
                            <p className="mt-1 break-words text-sm font-semibold text-slate-800">{lead.quantity || "-"}</p>
                          </div>
                        </div>
                      </div>

                      {/* Section 3: requirement + status/assigned */}
                      <div className="border-t border-slate-100 p-4 sm:p-5">
                        <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
                          <p className="mb-2 inline-flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.14em] text-slate-400">
                            <ClipboardList size={13} className="text-indigo-500" />
                            Requirement
                          </p>
                          <p className="whitespace-pre-wrap text-sm leading-6 text-slate-600">
                            {lead.message || "-"}
                          </p>
                        </div>

                        <div className="mt-4 grid grid-cols-2 gap-3">
                          <label className="block text-[11px] font-bold uppercase tracking-[0.14em] text-slate-400">
                            <span className="inline-flex items-center gap-2"><CircleDot size={13} className="text-indigo-500" />Status</span>
                            <select
                              value={lead.status}
                              disabled={!canEditStatus || updatingId === lead._id}
                              onChange={(e) => void updateStatus(lead._id, e.target.value as LeadStatus)}
                              className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold text-slate-700 outline-none transition focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50 disabled:opacity-60"
                            >
                              {statusOptions.map((option) => (
                                <option key={option.value} value={option.value}>
                                  {option.label}
                                </option>
                              ))}
                            </select>
                          </label>

                          {canAssign ? (
                            <label className="block text-[11px] font-bold uppercase tracking-[0.14em] text-slate-400">
                              <span className="inline-flex items-center gap-2"><UserPlus size={13} className="text-indigo-500" />Assigned To</span>
                              <select
                                value={lead.assignedTo?._id || ""}
                                disabled={assigningId === lead._id}
                                onChange={(e) => void assignLead(lead._id, e.target.value)}
                                className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold text-slate-700 outline-none transition focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50 disabled:opacity-60"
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
                            <div className="rounded-xl border border-slate-100 bg-slate-50 px-4 py-3">
                              <p className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-slate-400"><UserPlus size={13} className="text-indigo-500" />Assigned To</p>
                              <p className="mt-1.5 text-sm font-semibold text-slate-700">
                                {lead.assignedTo?.name || "Unassigned"}
                              </p>
                            </div>
                          )}
                        </div>

                        <div className="mt-4 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
                          <a
                            href={`tel:${lead.buyerPhone.replace(/[^\d+]/g, "")}`}
                            className="inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-extrabold text-emerald-700 transition hover:bg-emerald-600 hover:text-white sm:flex-none sm:text-sm"
                          >
                            <Phone size={16} /> Call
                          </a>
                          <a
                            href={whatsappHref(lead)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-extrabold text-white shadow-sm shadow-emerald-200 transition hover:bg-emerald-700 sm:flex-none sm:text-sm"
                          >
                            <MessageCircle size={16} /> WhatsApp
                          </a>
                          {canAssign && (
                            <>
                              <button
                                type="button"
                                onClick={() => openEdit(lead)}
                                className="inline-flex items-center justify-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-xs font-extrabold text-indigo-700 transition hover:bg-indigo-100 sm:flex-none sm:text-sm"
                              >
                                <Pencil size={15} /> Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => void deleteLead(lead)}
                                disabled={deletingId === lead._id}
                                className="inline-flex items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-extrabold text-rose-700 transition hover:bg-rose-100 disabled:opacity-60 sm:flex-none sm:text-sm"
                              >
                                <Trash2 size={15} /> {deletingId === lead._id ? "Deleting..." : "Delete"}
                              </button>
                            </>
                          )}
                          <Link
                            href={`/admin/leads/${lead._id}`}
                            className="col-span-2 inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold !text-white shadow-sm shadow-indigo-200 transition hover:bg-indigo-700 hover:!text-white sm:col-span-1 sm:ml-auto"
                          >
                            Open Lead <ChevronRight size={15} />
                          </Link>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {!loading && pagination.totalPages > 1 && (
            <div className="flex items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/60 px-4 py-5 sm:px-7">
              <button
                disabled={!pagination.hasPrevPage}
                onClick={() => setPage((value) => Math.max(1, value - 1))}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-600 shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft size={15} />
                Previous
              </button>
              <span className="rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-600 shadow-sm">
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <button
                disabled={!pagination.hasNextPage}
                onClick={() => setPage((value) => value + 1)}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-600 shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
                <ChevronRight size={15} />
              </button>
            </div>
          )}
        </section>

        {canAssign && editingLead && (
          <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-950/60 p-3 backdrop-blur-sm sm:p-6">
            <div className="my-4 w-full max-w-3xl rounded-3xl border border-slate-200 bg-white p-5 shadow-2xl sm:p-7">
              <div className="mb-5 flex items-start justify-between gap-4">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-indigo-600">Superadmin</p>
                  <h2 className="mt-1 text-xl font-extrabold tracking-tight text-slate-900">
                    Edit Lead
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Update buyer details, requirement, supplier and assignment.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingLead(null)}
                  className="rounded-xl border border-slate-200 p-2 text-slate-500 hover:bg-slate-50"
                  aria-label="Close edit form"
                >
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={saveEdit} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <Field label="Buyer Name" required>
                  <input
                    value={editForm.buyerName}
                    onChange={(e) => setEditForm({ ...editForm, buyerName: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50"
                  />
                </Field>
                <Field label="Mobile Number" required>
                  <input
                    value={editForm.buyerPhone}
                    onChange={(e) => setEditForm({ ...editForm, buyerPhone: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50"
                  />
                </Field>
                <Field label="City">
                  <input
                    value={editForm.city}
                    onChange={(e) => setEditForm({ ...editForm, city: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50"
                  />
                </Field>
                <Field label="Product Name">
                  <input
                    value={editForm.productName}
                    onChange={(e) => setEditForm({ ...editForm, productName: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50"
                  />
                </Field>
                <Field label="Quantity">
                  <input
                    value={editForm.quantity}
                    onChange={(e) => setEditForm({ ...editForm, quantity: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50"
                  />
                </Field>
                <Field label="Budget">
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={editForm.budget}
                    onChange={(e) => setEditForm({ ...editForm, budget: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50"
                  />
                </Field>
                <Field label="Source">
                  <input
                    value={editForm.source}
                    onChange={(e) => setEditForm({ ...editForm, source: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50"
                  />
                </Field>
                <Field label="Supplier">
                  <select
                    value={editForm.supplier}
                    onChange={(e) =>
                      setEditForm({ ...editForm, supplier: e.target.value, assignedTo: "" })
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
                <Field label="Assign To">
                  <select
                    value={editForm.assignedTo}
                    onChange={(e) => setEditForm({ ...editForm, assignedTo: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50"
                  >
                    <option value="">Unassigned</option>
                    {assignableTeam(editForm.supplier).map((member) => (
                      <option key={member._id} value={member._id}>
                        {member.name}
                      </option>
                    ))}
                  </select>
                </Field>
                <div className="sm:col-span-2 lg:col-span-3">
                  <Field label="Requirement / Notes">
                    <textarea
                      value={editForm.message}
                      onChange={(e) => setEditForm({ ...editForm, message: e.target.value })}
                      rows={3}
                      className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50"
                    />
                  </Field>
                </div>
                <div className="flex flex-wrap gap-3 sm:col-span-2 lg:col-span-3">
                  <button
                    type="submit"
                    disabled={savingEdit}
                    className="rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-60"
                  >
                    {savingEdit ? "Saving..." : "Save Changes"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingLead(null)}
                    className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-bold text-slate-600 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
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
