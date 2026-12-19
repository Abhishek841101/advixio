"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { buildBuyerWhatsAppMessage, getStoredSupplierName } from "@/lib/contact";
import {
  Building2,
  CalendarDays,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  MessageCircle,
  Package,
  Phone,
  RefreshCw,
  Search,
  UserRound,
} from "lucide-react";

type Enquiry = {
  _id: string;
  buyerName: string;
  buyerPhone: string;
  quantity?: string;
  message: string;
  status: "new" | "contacted" | "closed";
  createdAt: string;
  product?: {
    _id?: string;
    name?: string;
    slug?: string;
    city?: string;
    state?: string;
    supplier?: {
      _id?: string;
      name?: string;
      email?: string;
      companyName?: string;
      phone?: string;
    };
  } | null;
};

type Pagination = {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
};

type Stats = {
  total: number;
  new: number;
  contacted: number;
  closed: number;
};

type StatusFilter = "all" | "new" | "contacted" | "closed";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

const initialStats: Stats = {
  total: 0,
  new: 0,
  contacted: 0,
  closed: 0,
};

const statusConfig = {
  new: {
    label: "New",
    style: "bg-blue-50 text-blue-700 ring-blue-200",
    dot: "bg-blue-500",
  },
  contacted: {
    label: "Contacted",
    style: "bg-amber-50 text-amber-700 ring-amber-200",
    dot: "bg-amber-500",
  },
  closed: {
    label: "Closed",
    style: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    dot: "bg-emerald-500",
  },
};

const filterOptions: { label: string; value: StatusFilter }[] = [
  { label: "All", value: "all" },
  { label: "New", value: "new" },
  { label: "Contacted", value: "contacted" },
  { label: "Closed", value: "closed" },
];

function cleanPhone(phone: string) {
  return phone.replace(/[^\d+]/g, "");
}

function whatsappPhone(phone: string) {
  const digits = phone.replace(/\D/g, "");

  if (digits.length === 10) {
    return `91${digits}`;
  }

  return digits;
}

export default function DashboardEnquiriesPage() {
  const router = useRouter();

  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [page, setPage] = useState(1);

  const [stats, setStats] = useState<Stats>(initialStats);
  const [updatingId, setUpdatingId] = useState<string>("");
  const [supplierName, setSupplierName] = useState("");

  const loadEnquiries = useCallback(async () => {
    const token =
      typeof window !== "undefined"
        ? localStorage.getItem("advixio_token") || ""
        : "";

    if (!token) {
      router.replace("/login");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${API_URL}/enquiries/my`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        cache: "no-store",
      });

      if (response.status === 401) {
        localStorage.removeItem("advixio_token");
        localStorage.removeItem("advixio_user");
        router.replace("/login");
        return;
      }

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to load enquiries.");
      }

      const list: Enquiry[] = Array.isArray(result.data) ? result.data : [];
      setEnquiries(list);

      setStats({
        total: list.length,
        new: list.filter((e) => e.status === "new").length,
        contacted: list.filter((e) => e.status === "contacted").length,
        closed: list.filter((e) => e.status === "closed").length,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load enquiries.");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    const t = setTimeout(() => {
      setSupplierName(getStoredSupplierName());
      void loadEnquiries();
    }, 0);
    return () => clearTimeout(t);
  }, [loadEnquiries]);

  const updateStatus = async (
    id: string,
    nextStatus: "new" | "contacted" | "closed"
  ) => {
    const token =
      typeof window !== "undefined"
        ? localStorage.getItem("advixio_token") || ""
        : "";

    if (!token) {
      router.replace("/login");
      return;
    }

    try {
      setUpdatingId(id);
      setError("");

      const response = await fetch(`${API_URL}/enquiries/${id}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: nextStatus }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to update status.");
      }

      setEnquiries((prev) => {
        const next = prev.map((e) =>
          e._id === id ? { ...e, status: nextStatus } : e
        );
        setStats({
          total: next.length,
          new: next.filter((e) => e.status === "new").length,
          contacted: next.filter((e) => e.status === "contacted").length,
          closed: next.filter((e) => e.status === "closed").length,
        });
        return next;
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update status.");
    } finally {
      setUpdatingId("");
    }
  };

  const handleSearch = (e: React.FormEvent) => {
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

  const handleStatusChange = (value: StatusFilter) => {
    setStatus(value);
    setPage(1);
  };

  const formatDate = (date: string) => {
    const parsed = new Date(date);

    if (Number.isNaN(parsed.getTime())) {
      return "Date unavailable";
    }

    return parsed.toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const filteredEnquiries = useMemo(() => {
    const q = search.trim().toLowerCase();

    return enquiries.filter((enquiry) => {
      const matchesStatus = status === "all" || enquiry.status === status;
      if (!matchesStatus) return false;
      if (!q) return true;

      const haystack = [
        enquiry.buyerName,
        enquiry.buyerPhone,
        enquiry.message,
        enquiry.quantity,
        enquiry.product?.name,
        enquiry.product?.city,
        enquiry.product?.state,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return haystack.includes(q);
    });
  }, [enquiries, search, status]);

  const pageSize = 20;
  const totalPages = Math.max(1, Math.ceil(filteredEnquiries.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const pagedEnquiries = filteredEnquiries.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  const pagination: Pagination = {
    total: filteredEnquiries.length,
    page: currentPage,
    limit: pageSize,
    totalPages,
  };

  const statCards = [
    {
      title: "Total Enquiries",
      value: stats.total,
      description: "All received enquiries",
      icon: ClipboardList,
      color: "indigo",
    },
    {
      title: "New Enquiries",
      value: stats.new,
      description: "Awaiting response",
      icon: UserRound,
      color: "blue",
    },
    {
      title: "Contacted",
      value: stats.contacted,
      description: "Under discussion",
      icon: MessageCircle,
      color: "amber",
    },
    {
      title: "Closed",
      value: stats.closed,
      description: "Completed enquiries",
      icon: Package,
      color: "emerald",
    },
  ];

  const colors = {
    indigo: {
      bg: "bg-indigo-50",
      text: "text-indigo-600",
      value: "text-indigo-700",
      line: "bg-indigo-500",
    },
    blue: {
      bg: "bg-blue-50",
      text: "text-blue-600",
      value: "text-blue-700",
      line: "bg-blue-500",
    },
    amber: {
      bg: "bg-amber-50",
      text: "text-amber-600",
      value: "text-amber-700",
      line: "bg-amber-500",
    },
    emerald: {
      bg: "bg-emerald-50",
      text: "text-emerald-600",
      value: "text-emerald-700",
      line: "bg-emerald-500",
    },
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <header className="mb-8 flex flex-col gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="mb-2 flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-indigo-600" />
              <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-indigo-600">
                CRM / Enquiries
              </span>
            </div>

            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              Enquiries
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              Track buyer enquiries for your products and update their status.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:flex">
            <Link
              href="/dashboard"
              className="flex items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-600 shadow-sm transition hover:border-indigo-200 hover:text-indigo-600"
            >
              ← Dashboard
            </Link>

            <button
              onClick={() => void loadEnquiries()}
              disabled={loading}
              className="flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-600/20 transition hover:bg-indigo-700 disabled:opacity-60"
            >
              <RefreshCw
                size={16}
                className={loading ? "animate-spin" : ""}
              />
              Refresh
            </button>
          </div>
        </header>

        <section className="mb-7 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
          {statCards.map((card) => {
            const color = colors[card.color as keyof typeof colors];
            const Icon = card.icon;

            return (
              <div
                key={card.title}
                className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm transition hover:shadow-md sm:p-5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-slate-500 sm:text-sm">
                      {card.title}
                    </p>
                    <p className={`mt-3 text-2xl font-extrabold sm:text-3xl ${color.value}`}>
                      {card.value.toLocaleString("en-IN")}
                    </p>
                    <p className="mt-2 text-[10px] text-slate-400 sm:text-xs">
                      {card.description}
                    </p>
                  </div>

                  <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${color.bg} ${color.text} sm:h-12 sm:w-12`}>
                    <Icon size={21} />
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
              <h2 className="text-lg font-extrabold text-slate-900">
                Buyer Enquiries
              </h2>
              <p className="mt-1 text-xs text-slate-400">
                Buyer, product and enquiry details
              </p>
            </div>

            <span className="w-fit rounded-lg bg-indigo-50 px-3 py-2 text-xs font-bold text-indigo-700">
              {filteredEnquiries.length.toLocaleString("en-IN")} Enquiries
            </span>
          </div>

          <div className="border-b border-slate-100 bg-slate-50/70 p-4 sm:px-6 sm:py-5">
            <form onSubmit={handleSearch} className="flex gap-2">
              <div className="relative min-w-0 flex-1">
                <Search
                  size={17}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search buyer, phone, product or message..."
                  className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="rounded-xl bg-slate-900 px-5 py-3 text-sm font-bold text-white transition hover:bg-indigo-600 disabled:opacity-60"
              >
                Search
              </button>
            </form>

            <div className="mt-4 flex flex-wrap gap-2">
              {filterOptions.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => handleStatusChange(option.value)}
                  className={`rounded-lg px-4 py-2.5 text-xs font-bold transition ${
                    status === option.value
                      ? "bg-indigo-600 text-white shadow-sm"
                      : "border border-slate-200 bg-white text-slate-500 hover:border-indigo-200 hover:text-indigo-600"
                  }`}
                >
                  {option.label}
                </button>
              ))}

              {(search || searchInput || status !== "all") && (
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
              <button onClick={() => void loadEnquiries()} className="mt-2 font-bold underline">
                Try again
              </button>
            </div>
          )}

          {loading ? (
            <div className="space-y-4 p-5 sm:p-6">
              {[1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="animate-pulse rounded-2xl border border-slate-100 p-5"
                >
                  <div className="h-5 w-40 rounded bg-slate-200" />
                  <div className="mt-4 h-28 rounded-xl bg-slate-100" />
                </div>
              ))}
            </div>
          ) : pagedEnquiries.length === 0 ? (
            <div className="px-4 py-16 text-center sm:py-20">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
                <ClipboardList size={28} />
              </div>

              <h3 className="mt-4 text-lg font-extrabold text-slate-800">
                No enquiries found
              </h3>

              <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-400">
                No enquiries match your current search or filter.
              </p>

              <button
                onClick={clearFilters}
                className="mt-5 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white"
              >
                Clear Filters
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {pagedEnquiries.map((enquiry) => {
                const currentStatus =
                  statusConfig[enquiry.status] || statusConfig.new;

                const phone = cleanPhone(enquiry.buyerPhone || "");
                const waPhone = whatsappPhone(enquiry.buyerPhone || "");

                const whatsappMessage = buildBuyerWhatsAppMessage({
                  buyerName: enquiry.buyerName || "there",
                  supplierName:
                    enquiry.product?.supplier?.companyName ||
                    enquiry.product?.supplier?.name ||
                    supplierName,
                  productName: enquiry.product?.name || "",
                  city: enquiry.product?.city || "",
                });

                const location =
                  enquiry.product?.city || enquiry.product?.state
                    ? [enquiry.product?.city, enquiry.product?.state]
                        .filter(Boolean)
                        .join(", ")
                    : "Location not available";

                return (
                  <article key={enquiry._id} className="p-4 sm:p-6">
                    <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-extrabold ring-1 ${currentStatus.style}`}>
                            <span className={`h-1.5 w-1.5 rounded-full ${currentStatus.dot}`} />
                            {currentStatus.label}
                          </span>

                          <span className="inline-flex items-center gap-1.5 text-[11px] text-slate-400">
                            <CalendarDays size={13} />
                            {formatDate(enquiry.createdAt)}
                          </span>
                        </div>

                        <h3 className="mt-2 truncate text-base font-extrabold text-slate-900 sm:text-lg">
                          {enquiry.buyerName || "Unknown Buyer"}
                        </h3>

                        <p className="mt-1 text-xs text-slate-500">
                          {enquiry.product?.name || "Product not available"}
                        </p>
                      </div>

                      <div className="flex flex-col gap-2 sm:items-end">
                        <div className="flex flex-wrap gap-2">
                          {phone ? (
                            <>
                              <a
                                href={`tel:${phone}`}
                                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 transition hover:border-indigo-200 hover:text-indigo-600"
                              >
                                <Phone size={15} />
                                Call
                              </a>
                              <a
                                href={`https://wa.me/${waPhone}?text=${encodeURIComponent(whatsappMessage)}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-extrabold text-white shadow-sm transition hover:bg-emerald-700"
                              >
                                <MessageCircle size={15} />
                                WhatsApp
                              </a>
                            </>
                          ) : (
                            <span className="rounded-xl bg-slate-100 px-4 py-2.5 text-xs font-semibold text-slate-400">
                              Phone unavailable
                            </span>
                          )}
                        </div>

                        <Link href={`/dashboard/enquiries/${enquiry._id}`} className="inline-flex items-center justify-center rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-xs font-bold text-indigo-700 transition hover:bg-indigo-100">Open Lead</Link>
                        <label className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                          Status
                          <select
                            value={enquiry.status}
                            disabled={updatingId === enquiry._id}
                            onChange={(e) =>
                              updateStatus(
                                enquiry._id,
                                e.target.value as "new" | "contacted" | "closed"
                              )
                            }
                            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 outline-none transition focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50 disabled:opacity-60"
                          >
                            <option value="new">New</option>
                            <option value="contacted">Contacted</option>
                            <option value="closed">Closed</option>
                          </select>
                        </label>
                      </div>
                    </div>

                    <div className="mt-5 grid grid-cols-1 gap-3 lg:grid-cols-2">
                      <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
                        <p className="mb-3 flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-[0.16em] text-slate-400">
                          <UserRound size={13} className="text-indigo-500" />
                          Buyer Information
                        </p>

                        <div className="space-y-3">
                          <InfoRow
                            icon={<UserRound size={15} />}
                            label="Name"
                            value={enquiry.buyerName || "—"}
                          />
                          <InfoRow
                            icon={<Phone size={15} />}
                            label="Phone"
                            value={enquiry.buyerPhone || "—"}
                          />
                          <InfoRow
                            icon={<Package size={15} />}
                            label="Quantity"
                            value={enquiry.quantity || "Not specified"}
                          />
                          <div className="rounded-xl border border-slate-100 bg-white p-3">
                            <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                              Message
                            </p>
                            <p className="mt-1.5 text-sm leading-6 text-slate-700">
                              {enquiry.message || "No message provided."}
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
                        <p className="mb-3 flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-[0.16em] text-slate-400">
                          <Building2 size={13} className="text-indigo-500" />
                          Product / Lead Context
                        </p>

                        <div className="space-y-3">
                          <InfoRow
                            icon={<Package size={15} />}
                            label="Product"
                            value={enquiry.product?.name || "Product unavailable"}
                          />
                          <InfoRow
                            icon={<Building2 size={15} />}
                            label="Location"
                            value={location}
                          />
                          {enquiry.product?.slug ? (
                            <Link
                              href={`/products/${enquiry.product.slug}`}
                              target="_blank"
                              className="inline-flex items-center gap-2 rounded-xl border border-indigo-100 bg-indigo-50 px-4 py-2.5 text-xs font-bold text-indigo-700 transition hover:bg-indigo-100"
                            >
                              View Product
                            </Link>
                          ) : null}
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {!loading && !error && pagination.totalPages > 1 && (
            <div className="flex flex-col gap-3 border-t border-slate-100 bg-slate-50/50 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <p className="text-xs text-slate-500 sm:text-sm">
                Showing page{" "}
                <span className="font-bold text-slate-700">{pagination.page}</span>{" "}
                of{" "}
                <span className="font-bold text-slate-700">
                  {pagination.totalPages}
                </span>
              </p>

              <div className="flex gap-2">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1 || loading}
                  className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-600 transition hover:border-indigo-200 hover:text-indigo-600 disabled:opacity-40 sm:flex-none"
                >
                  <ChevronUp size={16} className="-rotate-90" />
                  Previous
                </button>

                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={currentPage >= totalPages || loading}
                  className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white transition hover:bg-indigo-700 disabled:opacity-40 sm:flex-none"
                >
                  Next
                  <ChevronDown size={16} className="-rotate-90" />
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function InfoRow({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-100 bg-white text-slate-400">
        {icon}
      </div>

      <div className="min-w-0">
        <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
          {label}
        </p>
        <p className="mt-0.5 break-words text-sm font-semibold text-slate-700">
          {value}
        </p>
      </div>
    </div>
  );
}
