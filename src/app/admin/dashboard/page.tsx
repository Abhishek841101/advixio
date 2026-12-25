
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import AccessDenied from "@/components/admin/AccessDenied";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

type SupplierRef = {
  _id?: string;
  name?: string;
  companyName?: string;
};

type Admin = {
  id: string;
  name: string;
  email: string;
  role: string;
  supplier?: SupplierRef | string | null;
  lastLogin?: string | null;
};

type Stats = {
  totalProducts: number;
  activeProducts: number;
  inactiveProducts: number;
  pendingProducts: number;
  totalUsers: number;
  suppliers: number;
  buyers: number;
};

type Product = {
  _id: string;
  name: string;
  slug: string;
  images?: string[];
  price?: number;
  unit?: string;
  status: "active" | "inactive" | "pending";
  companyName?: string;
  brand?: string;
  createdAt: string;
  category?: {
    name?: string;
    slug?: string;
  };
  seller?: {
    name?: string;
    email?: string;
    companyName?: string;
    phone?: string;
  } | null;
  location?: {
    city?: string;
    state?: string;
  };
};

type CrmStats = {
  total: number;
  new: number;
  interest: number;
  paymentDone: number;
};

type RecentLead = {
  _id: string;
  buyerName: string;
  buyerPhone: string;
  status: string;
  quantity?: string;
  budget?: number | null;
  createdAt: string;
  supplier?: SupplierRef | string | null;
};



const emptyCrmStats: CrmStats = {
  total: 0,
  new: 0,
  interest: 0,
  paymentDone: 0,
};

const emptyStats: Stats = {
  totalProducts: 0,
  activeProducts: 0,
  inactiveProducts: 0,
  pendingProducts: 0,
  totalUsers: 0,
  suppliers: 0,
  buyers: 0,
};

export default function AdminDashboard() {
  const router = useRouter();

  const [admin, setAdmin] = useState<Admin | null>(null);
  const [stats, setStats] = useState<Stats>(emptyStats);
  const [products, setProducts] = useState<Product[]>([]);

  const [loading, setLoading] = useState(true);
  const [productsLoading, setProductsLoading] = useState(true);
  const [error, setError] = useState("");
  const [accessDenied, setAccessDenied] = useState("");

  const [crmLoading, setCrmLoading] = useState(false);
  const [leadStats, setLeadStats] = useState<CrmStats>(emptyCrmStats);
  const [recentLeads, setRecentLeads] = useState<RecentLead[]>([]);

  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalProducts, setTotalProducts] = useState(0);

  const [updatingId, setUpdatingId] = useState("");

  const [sidebarOpen, setSidebarOpen] = useState(false);

  const isSuperadmin = admin?.role === "superadmin";
  const dashboardTitle =
    admin?.role === "supplier"
      ? "Supplier Dashboard"
      : admin?.role === "salesperson"
        ? "Salesperson Dashboard"
        : "Admin Dashboard";

  const getToken = () => {
    if (typeof window === "undefined") return "";
    return localStorage.getItem("advixio_admin_token") || localStorage.getItem("advixio_token") || "";
  };

  const logout = () => {
    localStorage.removeItem("advixio_admin_token");
    localStorage.removeItem("advixio_admin");
    router.replace("/login");
  };

  // ==========================================
  // VERIFY ADMIN
  // ==========================================

  useEffect(() => {
    const verifyAdmin = async () => {
      const token = getToken();

      if (!token) {
        router.replace("/login");
        return;
      }

      try {
        const response = await fetch(`${API_URL}/admin/me`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          cache: "no-store",
        });

        if (response.status === 401) {
          logout();
          return;
        }

        const result = await response.json().catch(() => null);

        if (response.status === 403) {
          setAccessDenied(
            result?.message ||
              "CRM access requires a listed product or the appropriate role."
          );
          return;
        }

        if (!result) {
          throw new Error("Admin verification failed");
        }

        if (!response.ok || !result.success) {
          throw new Error(result.message || "Admin verification failed");
        }

        const currentAdmin = result.admin || result.data?.admin;

        if (currentAdmin) {
          setAdmin(currentAdmin);
          localStorage.setItem(
            "advixio_admin",
            JSON.stringify(currentAdmin)
          );
        }
      } catch (err) {
        console.error("Admin verification error:", err);
        setError("Unable to verify admin account.");
      } finally {
        setLoading(false);
      }
    };

    verifyAdmin();
  }, [router]);

  // ==========================================
  // FETCH STATISTICS
  // ==========================================

  const fetchStats = useCallback(async () => {
    const token = getToken();

    if (!token || !isSuperadmin) return;

    try {
      const response = await fetch(`${API_URL}/admin/products/stats`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        cache: "no-store",
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to load statistics");
      }

      setStats({
        ...emptyStats,
        ...result.data,
      });
    } catch (err) {
      console.error("Statistics error:", err);
    }
  }, [isSuperadmin]);

  // ==========================================
  // FETCH PRODUCTS
  // ==========================================

  const fetchProducts = useCallback(async () => {
    const token = getToken();

    if (!token || !isSuperadmin) return;

    setProductsLoading(true);

    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: "10",
        search,
        status: statusFilter,
      });

      const response = await fetch(
        `${API_URL}/admin/products?${params.toString()}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          cache: "no-store",
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to load products");
      }

      setProducts(result.data || []);
      setTotalPages(result.pagination?.totalPages || 1);
      setTotalProducts(result.pagination?.total || 0);
    } catch (err) {
      console.error("Products error:", err);
      setError(
        err instanceof Error ? err.message : "Failed to load products"
      );
    } finally {
      setProductsLoading(false);
    }
  }, [page, search, statusFilter, isSuperadmin]);

  useEffect(() => {
    if (!loading && isSuperadmin) {
      const timer = setTimeout(() => {
        void fetchStats();
        void fetchProducts();
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [loading, isSuperadmin, fetchStats, fetchProducts]);

  // ==========================================
  // FETCH CRM SUMMARY (SUPPLIER / SALESPERSON)
  // ==========================================

  const fetchCrm = useCallback(async () => {
    const token = getToken();
    if (!token || isSuperadmin) return;

    setCrmLoading(true);
    setError("");

    try {
      const headers = { Authorization: `Bearer ${token}` };
      const leadRes = await fetch(`${API_URL}/leads?page=1&limit=5&status=all&search=`, {
        headers,
        cache: "no-store",
      });
      const leadJson = await leadRes.json();

      if (!leadRes.ok || !leadJson.success) {
        throw new Error(leadJson.message || "Unable to load leads.");
      }

      setLeadStats({ ...emptyCrmStats, ...(leadJson.stats || {}) });
      setRecentLeads(Array.isArray(leadJson.data) ? leadJson.data : []);
    } catch (err) {
      console.error("CRM dashboard error:", err);
      setError(err instanceof Error ? err.message : "Failed to load CRM dashboard.");
    } finally {
      setCrmLoading(false);
    }
  }, [isSuperadmin]);

  useEffect(() => {
    if (!loading && admin && !isSuperadmin) {
      const timer = setTimeout(() => {
        void fetchCrm();
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [loading, admin, isSuperadmin, fetchCrm]);

  // ==========================================
  // SEARCH
  // ==========================================

  const handleSearch = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  };

  // ==========================================
  // STATUS UPDATE
  // ==========================================

  const updateProductStatus = async (
    productId: string,
    newStatus: Product["status"]
  ) => {
    const token = getToken();

    if (!token) {
      logout();
      return;
    }

    setUpdatingId(productId);

    try {
      const response = await fetch(
        `${API_URL}/admin/products/${productId}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ status: newStatus }),
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Status update failed");
      }

      await Promise.all([fetchStats(), fetchProducts()]);
    } catch (err) {
      alert(
        err instanceof Error ? err.message : "Unable to update product"
      );
    } finally {
      setUpdatingId("");
    }
  };

  const formatDate = (date: string) => {
    if (!date) return "—";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const formatPrice = (price?: number, unit?: string) => {
    if (price === undefined || price === null) {
      return "Price on request";
    }

    return `₹${price.toLocaleString("en-IN")}${unit ? ` / ${unit}` : ""}`;
  };

  const supplierName = (value?: SupplierRef | string | null) => {
    if (typeof value === "string") return "Assigned supplier";
    return value?.companyName || value?.name || "—";
  };

  const statusClass = (status: string) => {
    if (status === "active" || status === "payment_done") {
      return "bg-emerald-50 text-emerald-700 ring-emerald-600/20";
    }

    if (status === "pending" || status === "new") {
      return "bg-amber-50 text-amber-700 ring-amber-600/20";
    }

    if (status === "interest" || status === "office_visit" || status === "details_shared") {
      return "bg-indigo-50 text-indigo-700 ring-indigo-600/20";
    }

    if (status === "not_reachable") {
      return "bg-rose-50 text-rose-700 ring-rose-600/20";
    }

    return "bg-slate-100 text-slate-600 ring-slate-500/20";
  };

  const statusLabel = (status: string) => {
    const labels: Record<string, string> = {
      new: "New",
      cnr_1: "CNR 1",
      cnr_2: "CNR 2",
      cnr_3: "CNR 3",
      not_reachable: "Not Reachable",
      switch_off: "Switch Off",
      details_shared: "Details Shared",
      office_visit: "Office Visit",
      interest: "Interest",
      payment_done: "Payment Done",
      contacted: "Contacted",
      closed: "Closed",
      active: "Active",
      inactive: "Inactive",
      pending: "Pending",
    };
    return labels[status] || status;
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F6F8FC]">
        <div className="text-center">
          <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-indigo-100 border-t-indigo-600" />
          <p className="mt-4 text-sm font-semibold text-slate-700">Loading your workspace</p>
          <p className="mt-1 text-xs text-slate-400">Preparing your dashboard...</p>
        </div>
      </div>
    );
  }

  if (accessDenied) {
    return <AccessDenied message={accessDenied} />;
  }

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-slate-800">
      {/* MOBILE OVERLAY */}
      {sidebarOpen && (
        <button
          aria-label="Close sidebar"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
        />
      )}

      {/* SIDEBAR */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[260px] flex-col overflow-y-auto bg-[#1E3A8A] text-white transition-transform duration-300 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        } lg:translate-x-0`}
      >
        <div className="flex h-[76px] items-center justify-between border-b border-white/10 px-6">
          <Link href="/admin/dashboard" className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500 text-lg font-black">
              A
            </div>
            <div>
              <p className="text-lg font-bold tracking-tight">Advixio360</p>
              <p className="text-[10px] font-semibold uppercase tracking-[2px] text-indigo-300">
                Admin Panel
              </p>
            </div>
          </Link>

          <button
            onClick={() => setSidebarOpen(false)}
            className="text-2xl text-white/70 lg:hidden"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M6 6l12 12M18 6 6 18"/></svg>
          </button>
        </div>

        <div className="px-4 py-7">
          <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[2px] text-slate-500">
            Main Menu
          </p>

          <Link
            href="/admin/dashboard"
            className="flex items-center gap-3 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-950/20"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>
            Dashboard
          </Link>

          {isSuperadmin && (
            <Link
              href="/admin/users"
              className="mt-2 flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-slate-300 transition hover:bg-white/10 hover:text-white"
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
              Manage Users
            </Link>
          )}
          {isSuperadmin && (
            <>
              <Link
                href="/admin/categories"
                onClick={() => setSidebarOpen(false)}
                className="mt-2 flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-slate-300 transition hover:bg-white/10 hover:text-white"
              >
                <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M3 7h18M3 12h18M3 17h18"/></svg>
                Category Management
              </Link>
              <Link
                href="/admin/blogs"
                onClick={() => setSidebarOpen(false)}
                className="mt-2 flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-slate-300 transition hover:bg-white/10 hover:text-white"
              >
                <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
                Blog Management
              </Link>
            </>
          )}



          {isSuperadmin && (
            <Link
              href="/admin/enquiries"
              className="mt-2 flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-slate-300 transition hover:bg-white/10 hover:text-white"
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M4 4h16v16H4z"/><path d="M8 8h8M8 12h8M8 16h5"/></svg>
              All Enquiries
            </Link>
          )}

          <Link
  href="/admin/leads"
  onClick={() => setSidebarOpen(false)}
  className="mt-2 flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-slate-300 transition hover:bg-white/10 hover:text-white"
>
  <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="m19 8 2 2-2 2"/><path d="M17 10h4"/></svg>
  All Leads
</Link>

          {isSuperadmin && (
            <Link
              href="/admin/team"
              onClick={() => setSidebarOpen(false)}
              className="mt-2 flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-slate-300 transition hover:bg-white/10 hover:text-white"
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M12 2 8 6h3v4H8l4 4 4-4h-3V6h3z"/><path d="M5 20h14"/></svg>
              Team & Roles
            </Link>
          )}

          {isSuperadmin && (
            <Link
              href="/admin/settings"
              onClick={() => setSidebarOpen(false)}
              className="mt-2 flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-slate-300 transition hover:bg-white/10 hover:text-white"
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1 1 0 0 0 .2 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1 1 0 0 0-1.8.2 1 1 0 0 0-.2.6V21a2 2 0 0 1-4 0v-.1a1 1 0 0 0-1.8-.2 1 1 0 0 0-1.8-.2l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1 1 0 0 0-.2-1.8 1 1 0 0 0-.6-.2H3a2 2 0 0 1 0-4h.1a1 1 0 0 0 .2-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1 1 0 0 0 1.8-.2 1 1 0 0 0 .2-.6V3a2 2 0 0 1 4 0v.1a1 1 0 0 0 1.8.2 1 1 0 0 0 1.8.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1 1 0 0 0 .2 1.8 1 1 0 0 0 .6.2H21a2 2 0 0 1 0 4h-.1a1 1 0 0 0-.5.2Z"/></svg>
              Settings
            </Link>
          )}

          {isSuperadmin && (
            <Link
              href="/admin/change-password"
              onClick={() => setSidebarOpen(false)}
              className="mt-2 flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-slate-300 transition hover:bg-white/10 hover:text-white"
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="3" y="11" width="18" height="10" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
              Change Password
            </Link>
          )}

          {admin?.role !== "salesperson" && (
            <>
              <a
                href="/products"
                target="_blank"
                rel="noreferrer"
                className="mt-2 flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-slate-300 transition hover:bg-white/10 hover:text-white"
              >
                <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="m3 9 1-5h16l1 5"/><path d="M3 9a2 2 0 0 0 4 0 2 2 0 0 0 4 0 2 2 0 0 0 4 0 2 2 0 0 0 4 0"/><path d="M5 22V11.85M19 22V11.85M9 22v-6h6v6"/></svg>
                Marketplace
              </a>

              <a
                href="/"
                target="_blank"
                rel="noreferrer"
                className="mt-2 flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-slate-300 transition hover:bg-white/10 hover:text-white"
              >
                <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><path d="m15 3 6 0 0 6"/><path d="M10 14 21 3"/></svg>
                Visit Website
              </a>
            </>
          )}
        </div>

        <div className="mt-auto border-t border-white/10 p-4">
          <div className="mb-4 flex items-center gap-3 rounded-xl bg-white/[0.06] p-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-500 text-sm font-bold">
              {admin?.name?.charAt(0)?.toUpperCase() || "A"}
            </div>

            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">
                {admin?.name || "Administrator"}
              </p>
              <p className="truncate text-xs text-slate-400">
                {admin?.email || "Admin Account"}
              </p>
            </div>
          </div>

          <button
            onClick={logout}
            className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-rose-300 transition hover:bg-rose-500/10"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5"/><path d="M21 12H9"/></svg>
            Logout
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="min-h-screen bg-[#F6F8FC] lg:ml-[260px]">
        {/* TOPBAR */}
        <header className="sticky top-0 z-30 flex h-[76px] items-center justify-between border-b border-slate-200 bg-white/90 px-4 backdrop-blur-xl sm:px-7 lg:px-9">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg border border-slate-200 p-2 text-xl lg:hidden"
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M4 7h16M4 12h16M4 17h16"/></svg>
            </button>

            <div>
              <p className="text-sm font-bold text-slate-800">
                {dashboardTitle}
              </p>
              <p className="hidden text-xs text-slate-400 sm:block">
                {isSuperadmin
                  ? "Manage your marketplace from one place"
                  : "Manage your assigned leads"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden items-center gap-2 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 sm:inline-flex">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              System Online
            </span>

            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-100 text-sm font-bold text-indigo-700">
              {admin?.name?.charAt(0)?.toUpperCase() || "A"}
            </div>
          </div>
        </header>

        <div className="mx-auto max-w-[1600px] px-4 py-7 sm:px-7 lg:px-9 lg:py-9">
          {/* PAGE HEADING */}
          <div className="mb-8">
            <div className="flex flex-col gap-4 rounded-3xl border border-slate-200/80 bg-white/80 p-5 shadow-[0_10px_35px_-24px_rgba(15,23,42,0.25)] backdrop-blur sm:flex-row sm:items-center sm:justify-between sm:p-6">
              <div className="flex items-start gap-4">
                <div className="hidden h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-lg shadow-indigo-200 sm:flex">
                  <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
                    <path d="M3 12h18" />
                    <path d="M3 6h18" />
                    <path d="M3 18h18" />
                  </svg>
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center rounded-full border border-indigo-100 bg-indigo-50 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-indigo-700">
                      Overview
                    </span>
                    <span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-100">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                      Live workspace
                    </span>
                  </div>

                  <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                    Welcome back, {admin?.name?.split(" ")[0] || "Admin"}
                    <span className="text-indigo-600">.</span>
                  </h1>

                  <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
                    {isSuperadmin
                      ? "Track marketplace performance, manage products, and keep everything running smoothly."
                      : "Track your assigned leads and stay on top of follow-ups from one place."}
                  </p>
                </div>
              </div>

              <button
                onClick={() => {
                  if (isSuperadmin) {
                    fetchStats();
                    fetchProducts();
                  } else {
                    void fetchCrm();
                  }
                }}
                className="inline-flex items-center justify-center gap-2 self-start rounded-2xl bg-slate-900 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-indigo-600 sm:self-auto"
              >
                <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><path d="M21 3v6h-6"/></svg>
                Refresh Data
              </button>
            </div>
          </div>

          {error && (
            <div className="mb-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {error}
            </div>
          )}

          {isSuperadmin && (
            <>
              {/* PRODUCT STATISTICS */}
              <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">
              Product Overview
            </h2>
            <span className="text-xs text-slate-400">
              Live database statistics
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              title="Total Products"
              value={stats.totalProducts}
              subtitle="All listed products"
              icon="▣"
              color="indigo"
            />

            <StatCard
              title="Active Products"
              value={stats.activeProducts}
              subtitle="Visible in marketplace"
              icon="✓"
              color="emerald"
            />

            <StatCard
              title="Inactive Products"
              value={stats.inactiveProducts}
              subtitle="Currently not active"
              icon="◷"
              color="slate"
            />

            <StatCard
              title="Pending Products"
              value={stats.pendingProducts}
              subtitle="Awaiting approval"
              icon="!"
              color="amber"
            />
          </div>

          {/* USER STATISTICS */}
          <div className="mb-3 mt-9 flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">
              User Overview
            </h2>

            <Link
              href="/admin/users"
              className="text-xs font-bold text-indigo-600 hover:text-indigo-800"
            >
              Manage Users →
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <StatCard
              title="Total Users"
              value={stats.totalUsers}
              subtitle="Registered accounts"
              icon="◉"
              color="indigo"
            />

            <StatCard
              title="Suppliers"
              value={stats.suppliers}
              subtitle="Users with active products"
              icon="◆"
              color="emerald"
            />

            <StatCard
              title="Buyers"
              value={stats.buyers}
              subtitle="Calculated remaining accounts"
              icon="◇"
              color="blue"
            />
          </div>

          {/* PRODUCTS TABLE */}
          <section className="mt-10 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-col justify-between gap-4 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:p-6">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  All Products
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Complete product listings from your marketplace
                </p>
              </div>

              <div className="rounded-lg bg-indigo-50 px-3 py-2 text-xs font-bold text-indigo-700">
                {totalProducts.toLocaleString("en-IN")} Products Found
              </div>
            </div>

            {/* SEARCH AND FILTER */}
            <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
              <form
                onSubmit={handleSearch}
                className="flex w-full gap-2 sm:max-w-md"
              >
                <input
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search product, supplier, category..."
                  className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none transition focus:border-indigo-400 focus:bg-white focus:ring-2 focus:ring-indigo-100"
                />

                <button
                  type="submit"
                  className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
                >
                  Search
                </button>
              </form>

              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 outline-none focus:border-indigo-400"
              >
                <option value="all">All Status</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="pending">Pending</option>
              </select>
            </div>

            {/* TABLE */}
            <div className="overflow-x-auto">
              <table className="w-full min-w-[950px] text-left">
                <thead>
                  <tr className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <th className="px-5 py-4">Product</th>
                    <th className="px-5 py-4">Supplier</th>
                    <th className="px-5 py-4">Category</th>
                    <th className="px-5 py-4">Price</th>
                    <th className="px-5 py-4">Location</th>
                    <th className="px-5 py-4">Date</th>
                    <th className="px-5 py-4">Status</th>
                    <th className="px-5 py-4">Action</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {productsLoading ? (
                    <tr>
                      <td colSpan={8} className="px-5 py-16 text-center">
                        <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-indigo-100 border-t-indigo-600" />
                        <p className="mt-3 text-sm text-slate-500">
                          Loading products...
                        </p>
                      </td>
                    </tr>
                  ) : products.length === 0 ? (
                    <tr>
                      <td
                        colSpan={8}
                        className="px-5 py-16 text-center"
                      >
                        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-2xl text-slate-400">
                          <span className="text-slate-300">No image</span>
                        </div>
                        <p className="mt-4 font-semibold text-slate-700">
                          No products found
                        </p>
                        <p className="mt-1 text-xs text-slate-400">
                          Try another search or status filter.
                        </p>
                      </td>
                    </tr>
                  ) : (
                    products.map((product) => (
                      <tr
                        key={product._id}
                        className="transition hover:bg-slate-50/80"
                      >
                        <td className="px-5 py-4">
                          <div className="flex min-w-[220px] items-center gap-3">
                            <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-slate-100 bg-slate-100">
                              {product.images?.[0] ? (
                                <img
                                  src={product.images[0]}
                                  alt={product.name}
                                  className="h-full w-full object-contain p-1"
                                />
                              ) : (
                                <div className="flex h-full items-center justify-center text-xl text-slate-400">
                                  <span className="text-slate-300">No image</span>
                                </div>
                              )}
                            </div>

                            <div className="min-w-0">
                              <p className="max-w-[200px] truncate text-sm font-bold text-slate-800">
                                {product.name}
                              </p>
                              <p className="mt-1 text-[11px] text-slate-400">
                                {product.brand || "No brand"}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-5 py-4">
                          <p className="max-w-[170px] truncate text-sm font-semibold text-slate-700">
                            {product.seller?.companyName ||
                              product.companyName ||
                              product.seller?.name ||
                              "Unknown"}
                          </p>
                          <p className="mt-1 max-w-[170px] truncate text-xs text-slate-400">
{product.seller?.email || "—"}
                          </p>
                        </td>

                        <td className="px-5 py-4">
  <p className="text-sm text-slate-600">
    {product.category?.name || "Uncategorized"}
  </p>
</td>
                        <td className="whitespace-nowrap px-5 py-4 text-sm font-semibold text-slate-700">
                          {formatPrice(product.price, product.unit)}
                        </td>

                        <td className="px-5 py-4">
                          <p className="text-sm text-slate-600">
{product.location?.city || "—"}
                          </p>
                          <p className="mt-1 text-xs text-slate-400">
                            {product.location?.state || ""}
                          </p>
                        </td>

                        <td className="whitespace-nowrap px-5 py-4 text-xs text-slate-500">
                          {formatDate(product.createdAt)}
                        </td>

                        <td className="px-5 py-4">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold capitalize ring-1 ring-inset ${statusClass(
                              product.status
                            )}`}
                          >
                            {product.status}
                          </span>
                        </td>

                        <td className="px-5 py-4">
                          <div className="flex items-center gap-2">
                            <a
                              href={`/products/${product.slug}`}
                              target="_blank"
                              rel="noreferrer"
                              title="View product"
                              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-600"
                            >
                              View
                            </a>

                            <select
                              aria-label={`Change status for ${product.name}`}
                              value={product.status}
                              disabled={updatingId === product._id}
                              onChange={(e) =>
                                updateProductStatus(
                                  product._id,
                                  e.target.value as Product["status"]
                                )
                              }
                              className="max-w-[105px] rounded-lg border border-slate-200 bg-white px-2 py-2 text-xs font-semibold text-slate-600 outline-none focus:border-indigo-400 disabled:opacity-50"
                            >
                              <option value="active">Active</option>
                              <option value="inactive">Inactive</option>
                              <option value="pending">Pending</option>
                            </select>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* PAGINATION */}
            <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row">
              <p className="text-xs text-slate-500">
                Showing{" "}
                <span className="font-bold text-slate-800">
                  {products.length}
                </span>{" "}
                of{" "}
                <span className="font-bold text-slate-800">
                  {totalProducts.toLocaleString("en-IN")}
                </span>{" "}
                products
              </p>

              <div className="flex items-center gap-2">
                <button
                  disabled={page <= 1 || productsLoading}
                  onClick={() => setPage((current) => current - 1)}
                  className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Previous
                </button>

                <span className="rounded-lg bg-indigo-50 px-3 py-2 text-xs font-bold text-indigo-700">
                  {page} / {totalPages}
                </span>

                <button
                  disabled={page >= totalPages || productsLoading}
                  onClick={() => setPage((current) => current + 1)}
                  className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          </section>
            </>
          )}

          {!isSuperadmin && admin && (
            <>
              <section className="relative overflow-hidden rounded-3xl border border-slate-200/70 bg-gradient-to-br from-slate-950 via-indigo-950 to-indigo-700 p-6 text-white shadow-[0_20px_60px_-20px_rgba(79,70,229,0.55)] sm:p-8">
                <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-white/10 blur-3xl" />
                <div className="pointer-events-none absolute -bottom-20 left-1/3 h-56 w-56 rounded-full bg-indigo-300/20 blur-3xl" />
                <div className="relative flex flex-col gap-6 xl:flex-row xl:items-end xl:justify-between">
                  <div className="max-w-2xl">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.18em] text-indigo-100 backdrop-blur">
                        {admin.role === "supplier" ? "Supplier Workspace" : "Sales Workspace"}
                      </span>
                      <span className="inline-flex items-center rounded-full bg-emerald-400/15 px-3 py-1 text-[11px] font-semibold text-emerald-200 ring-1 ring-inset ring-emerald-300/20">
                        {admin.role === "supplier" ? "Read-only access" : "Assigned leads only"}
                      </span>
                    </div>
                    <h2 className="mt-4 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                      {admin.role === "supplier" ? "Supplier Performance Hub" : "Your Sales Command Center"}
                    </h2>
                    <p className="mt-2 max-w-xl text-sm leading-6 text-indigo-100/85 sm:text-[15px]">
                      {admin.role === "supplier"
                        ? `Track lead activity for ${supplierName(admin.supplier) || "your supplier"} in one clean view.`
                        : `Focus on the leads assigned to you for ${supplierName(admin.supplier) || "your supplier"}, follow up faster, and close with confidence.`}
                    </p>
                    <div className="mt-6 flex flex-wrap gap-3">
                      <Link
                        href="/admin/leads"
                        className="relative z-10 inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold !text-slate-900 shadow-lg shadow-black/20 ring-1 ring-white transition hover:-translate-y-0.5 hover:bg-slate-100 hover:!text-slate-900"
                      >
                        <span>Open Leads</span>
                        <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4 text-slate-900" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M5 12h14" />
                          <path d="m12 5 7 7-7 7" />
                        </svg>
                      </Link>
                      <div className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-sm text-indigo-100 backdrop-blur">
                        <span className="h-2 w-2 rounded-full bg-emerald-400" />
                        {crmLoading ? "Syncing live data..." : "Live CRM data"}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:w-[520px]">
                    {[
                      { label: "Total", value: leadStats.total },
                      { label: "New", value: leadStats.new },
                      { label: "Interest", value: leadStats.interest },
                      { label: "Payment Done", value: leadStats.paymentDone },
                    ].map((item) => (
                      <div key={item.label} className="rounded-2xl border border-white/10 bg-white/10 p-4 backdrop-blur-md">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-indigo-100/75">{item.label}</p>
                        <p className="mt-2 text-2xl font-extrabold text-white">{item.value.toLocaleString("en-IN")}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </section>

              <div className="mt-10">
                <section className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-[0_10px_40px_-20px_rgba(15,23,42,0.25)]">
                  <div className="flex flex-col gap-4 border-b border-slate-100 bg-gradient-to-r from-slate-50 via-white to-indigo-50/40 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-indigo-600">Pipeline</p>
                      <h3 className="mt-1 text-lg font-extrabold tracking-tight text-slate-900">Recent Leads</h3>
                      <p className="mt-1 text-sm text-slate-500">Your latest opportunities, ready for action.</p>
                    </div>
                    <Link href="/admin/leads" className="inline-flex items-center gap-2 self-start rounded-xl border border-indigo-100 bg-white px-4 py-2.5 text-sm font-bold text-indigo-700 shadow-sm transition hover:border-indigo-200 hover:bg-indigo-50">
                      View all leads
                      <span aria-hidden="true">→</span>
                    </Link>
                  </div>

                  <div className="divide-y divide-slate-100">
                    {crmLoading ? (
                      <div className="px-6 py-14 text-center">
                        <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-indigo-100 border-t-indigo-600" />
                        <p className="mt-4 text-sm font-medium text-slate-500">Loading your leads...</p>
                      </div>
                    ) : recentLeads.length === 0 ? (
                      <div className="px-6 py-14 text-center">
                        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-2xl text-slate-400">?</div>
                        <h4 className="mt-4 text-base font-bold text-slate-900">No leads yet</h4>
                        <p className="mx-auto mt-2 max-w-sm text-sm text-slate-500">
                          {admin.role === "supplier"
                            ? "Leads assigned to this supplier will appear here."
                            : "New leads assigned to you will appear here."}
                        </p>
                        <Link href="/admin/leads" className="mt-5 inline-flex rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700">
                          Go to Leads
                        </Link>
                      </div>
                    ) : (
                      recentLeads.map((lead) => {
                        const initial = (lead.buyerName || "L").trim().charAt(0).toUpperCase() || "L";
                        return (
                          <Link key={lead._id} href={`/admin/leads/${lead._id}`} className="group block px-5 py-4 transition hover:bg-slate-50/80 sm:px-6">
                            <div className="flex items-start gap-4">
                              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 text-sm font-extrabold text-white shadow-sm shadow-indigo-200">
                                {initial}
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                                  <div className="min-w-0">
                                    <div className="flex flex-wrap items-center gap-2">
                                      <p className="truncate text-sm font-bold text-slate-900 group-hover:text-indigo-700">{lead.buyerName}</p>
                                      <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ring-1 ring-inset ${statusClass(lead.status)}`}>
                                        {statusLabel(lead.status)}
                                      </span>
                                    </div>
                                    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                                      <span className="font-medium text-slate-600">{lead.buyerPhone}</span>
                                      {lead.quantity && <span className="rounded-md bg-slate-100 px-2 py-0.5 text-slate-600">Qty: {lead.quantity}</span>}
                                      {typeof lead.budget === "number" && <span className="rounded-md bg-emerald-50 px-2 py-0.5 font-medium text-emerald-700">Budget: ₹{lead.budget.toLocaleString("en-IN")}</span>}
                                    </div>
                                  </div>
                                  <div className="flex items-center justify-between gap-3 sm:flex-col sm:items-end sm:justify-start">
                                    <p className="text-[11px] font-medium text-slate-400">{formatDate(lead.createdAt)}</p>
                                    <span className="text-xs font-semibold text-indigo-600 opacity-0 transition group-hover:opacity-100">Open →</span>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </Link>
                        );
                      })
                    )}
                  </div>
                </section>
              </div>
            </>
          )}
          {/* FOOTER */}
          <div className="mt-7 flex flex-col justify-between gap-2 pb-4 text-xs text-slate-400 sm:flex-row">
            <p>© {new Date().getFullYear()} Advixio360 Admin Panel</p>
            <p>Secure Marketplace Administration</p>
          </div>
        </div>
      </main>
    </div>
  );
}

// ==========================================
// STATISTICS CARD
// ==========================================

function StatCard({
  title,
  value,
  subtitle,
  icon,
  color,
}: {
  title: string;
  value: number;
  subtitle: string;
  icon: string;
  color: "indigo" | "emerald" | "slate" | "amber" | "blue";
}) {
  const colors = {
    indigo: "bg-indigo-50 text-indigo-600",
    emerald: "bg-emerald-50 text-emerald-600",
    slate: "bg-slate-100 text-slate-600",
    amber: "bg-amber-50 text-amber-600",
    blue: "bg-blue-50 text-blue-600",
  };

  return (
    <div className="group rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_8px_30px_-18px_rgba(15,23,42,0.25)] transition duration-200 hover:-translate-y-1 hover:border-indigo-200 hover:shadow-[0_18px_40px_-20px_rgba(79,70,229,0.35)] sm:p-6">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-semibold text-slate-500">{title}</p>
          <p className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900">
            {value.toLocaleString("en-IN")}
          </p>
        </div>

        <div
          className={`flex h-11 w-11 items-center justify-center rounded-xl text-xl font-bold ${colors[color]}`}
        >
          {icon}
        </div>
      </div>

      <p className="mt-4 text-xs text-slate-400">{subtitle}</p>
    </div>
  );
}


