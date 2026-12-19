"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { buildBuyerWhatsAppMessage, getStoredSupplierName } from "@/lib/contact";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

type Note = {
  _id?: string;
  message: string;
  authorType: "admin" | "supplier";
  authorName?: string;
  authorRole?: string;
  createdAt?: string;
};

type Enquiry = {
  _id: string;
  buyerName: string;
  buyerPhone: string;
  quantity?: string;
  message: string;
  status: "new" | "contacted" | "closed";
  createdAt: string;
  lastActivityAt?: string;
  notes?: Note[];
  assignedTo?: { name?: string; role?: string } | null;
  product?: { name?: string; slug?: string; price?: number; unit?: string; city?: string; state?: string };
};

const statusStyles: Record<string, string> = {
  new: "bg-blue-50 text-blue-700 ring-blue-200",
  contacted: "bg-amber-50 text-amber-700 ring-amber-200",
  closed: "bg-emerald-50 text-emerald-700 ring-emerald-200",
};

export default function SupplierEnquiryDetailPage() {
  const params = useParams<{ id: string }>();
  const id = String(params?.id || "");
  const router = useRouter();

  const [enquiry, setEnquiry] = useState<Enquiry | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [savingNote, setSavingNote] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [supplierName, setSupplierName] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => {
      setSupplierName(getStoredSupplierName());
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  const token = () => (typeof window !== "undefined" ? localStorage.getItem("advixio_token") || "" : "");
  const authHeaders = () => ({ Authorization: `Bearer ${token()}`, "Content-Type": "application/json" });

  const load = useCallback(async (showLoading = false) => {
    const t = token();
    if (!t) return router.replace("/login");
    if (showLoading) setLoading(true);
    setError("");
    try {
      const res = await fetch(`${API_URL}/enquiries/my/${id}`, { headers: { Authorization: `Bearer ${t}` }, cache: "no-store" });
      if (res.status === 401) {
        localStorage.removeItem("advixio_token");
        localStorage.removeItem("advixio_user");
        router.replace("/login");
        return;
      }
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message || "Unable to load enquiry.");
      setEnquiry(json.data || null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load enquiry.");
    } finally {
      setLoading(false);
    }
  }, [id, router]);

  useEffect(() => {
    if (!id) return;
    // defer to avoid synchronous setState-in-effect lint; load() sets state asynchronously after fetch
    const timer = setTimeout(() => { void load(false); }, 0);
    return () => clearTimeout(timer);
  }, [id, load]);

  const updateStatus = async (status: "new" | "contacted" | "closed") => {
    if (!enquiry) return;
    setUpdating(true);
    setError("");
    try {
      const res = await fetch(`${API_URL}/enquiries/${enquiry._id}/status`, {
        method: "PATCH",
        headers: authHeaders(),
        body: JSON.stringify({ status }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message || "Unable to update status.");
      setEnquiry(json.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update status.");
    } finally {
      setUpdating(false);
    }
  };

  const addNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!enquiry || note.trim().length < 2) return;
    setSavingNote(true);
    setError("");
    try {
      const res = await fetch(`${API_URL}/enquiries/my/${enquiry._id}/notes`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({ message: note.trim() }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message || "Unable to add note.");
      setEnquiry(json.data);
      setNote("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to add note.");
    } finally {
      setSavingNote(false);
    }
  };

  const fmt = (d?: string) => (d ? new Date(d).toLocaleString("en-IN") : "—");
  const whatsappMessage = enquiry
    ? buildBuyerWhatsAppMessage({
        buyerName: enquiry.buyerName,
        supplierName,
        productName: enquiry.product?.name || "",
        city: enquiry.product?.city || "",
      })
    : "";

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="mb-2 flex items-center gap-2 text-xs text-slate-400">
              <Link href="/dashboard" className="hover:text-indigo-600">Dashboard</Link>
              <span>/</span>
              <Link href="/dashboard/enquiries" className="hover:text-indigo-600">Enquiries</Link>
              <span>/</span>
              <span className="font-bold text-indigo-600">Lead Detail</span>
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Lead Detail</h1>
            <p className="mt-1 text-sm text-slate-500">View the enquiry and keep your follow-up notes in one place.</p>
          </div>
          <Link href="/dashboard/enquiries" className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-600 shadow-sm hover:border-indigo-200 hover:text-indigo-600">← Back to Enquiries</Link>
        </div>

        {error && <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error}</div>}

        {loading ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-sm text-slate-500">Loading lead...</div>
        ) : !enquiry ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-sm text-slate-500">Enquiry not found.</div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
            <section className="space-y-6">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wide text-slate-400">Buyer</p>
                    <h2 className="mt-1 text-xl font-extrabold text-slate-900">{enquiry.buyerName}</h2>
                    <p className="mt-1 text-sm text-slate-600">{enquiry.buyerPhone}</p>
                  </div>
                  <span className={`inline-flex rounded-full px-3 py-1 text-xs font-extrabold ring-1 ${statusStyles[enquiry.status] || statusStyles.new}`}>{enquiry.status}</span>
                </div>

                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  <Info label="Quantity" value={enquiry.quantity || "Not specified"} />
                  <Info label="Created" value={fmt(enquiry.createdAt)} />
                  <Info label="Last activity" value={fmt(enquiry.lastActivityAt)} />
                  <Info label="Assigned by admin" value={enquiry.assignedTo?.name ? `${enquiry.assignedTo.name} (${enquiry.assignedTo.role || "admin"})` : "Not assigned"} />
                </div>

                <div className="mt-4 rounded-xl border border-slate-100 bg-slate-50 p-4">
                  <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Message</p>
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-700">{enquiry.message}</p>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h3 className="text-base font-extrabold text-slate-900">Product</h3>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <Info label="Product" value={enquiry.product?.name || "—"} />
                  <Info label="Location" value={[enquiry.product?.city, enquiry.product?.state].filter(Boolean).join(", ") || "—"} />
                </div>
                {enquiry.product?.slug && (
                  <Link href={`/products/${enquiry.product.slug}`} target="_blank" className="mt-4 inline-flex rounded-xl border border-indigo-100 bg-indigo-50 px-4 py-2.5 text-xs font-bold text-indigo-700 hover:bg-indigo-100">View Product</Link>
                )}
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h3 className="text-base font-extrabold text-slate-900">Notes / Activity</h3>
                <div className="mt-4 space-y-3">
                  {(enquiry.notes || []).length === 0 ? (
                    <p className="text-sm text-slate-400">No notes yet. Add notes after calls or follow-ups.</p>
                  ) : (
                    [...(enquiry.notes || [])].reverse().map((n) => (
                      <div key={String(n._id || n.createdAt + n.message)} className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-xs font-bold text-slate-700">{n.authorName || (n.authorType === "admin" ? "Admin" : "You")} <span className="font-semibold text-slate-400">({n.authorRole || n.authorType})</span></p>
                          <p className="text-[11px] text-slate-400">{fmt(n.createdAt)}</p>
                        </div>
                        <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-700">{n.message}</p>
                      </div>
                    ))
                  )}
                </div>

                <form onSubmit={addNote} className="mt-5 border-t border-slate-100 pt-4">
                  <label className="text-xs font-bold uppercase tracking-wide text-slate-400">Add note</label>
                  <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={4} placeholder="Called buyer, asked for price list, will follow up tomorrow..." className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50" />
                  <div className="mt-3 flex justify-end">
                    <button type="submit" disabled={savingNote || note.trim().length < 2} className="rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-60">{savingNote ? "Saving..." : "Add Note"}</button>
                  </div>
                </form>
              </div>
            </section>

            <aside className="space-y-6">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h3 className="text-base font-extrabold text-slate-900">Update Status</h3>
                <div className="mt-4">
                  <label className="block text-xs font-semibold text-slate-500">Lead status
                    <select value={enquiry.status} disabled={updating} onChange={(e) => updateStatus(e.target.value as "new" | "contacted" | "closed")} className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm font-semibold text-slate-700 outline-none focus:border-indigo-400">
                      <option value="new">New</option>
                      <option value="contacted">Contacted</option>
                      <option value="closed">Closed</option>
                    </select>
                  </label>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h3 className="text-base font-extrabold text-slate-900">Quick Actions</h3>
                <div className="mt-4 flex flex-col gap-2">
                  {enquiry.buyerPhone && <a href={`tel:${enquiry.buyerPhone.replace(/[^\d+]/g, "")}`} className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-bold text-slate-700 hover:border-indigo-200 hover:text-indigo-600">Call Buyer</a>}
                  {enquiry.buyerPhone && <a href={`https://wa.me/${enquiry.buyerPhone.replace(/\D/g, "").length === 10 ? "91" + enquiry.buyerPhone.replace(/\D/g, "") : enquiry.buyerPhone.replace(/\D/g, "")}?text=${encodeURIComponent(whatsappMessage)}`} target="_blank" rel="noopener noreferrer" className="rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white hover:bg-emerald-700">WhatsApp Buyer</a>}
                </div>
              </div>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-slate-100 bg-slate-50 px-4 py-3">
      <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">{label}</p>
      <p className="mt-1 text-sm font-semibold text-slate-700 break-words">{value}</p>
    </div>
  );
}
