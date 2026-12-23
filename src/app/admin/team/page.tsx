"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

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
  lastLogin?: string | null;
};

const emptyForm = {
  name: "",
  email: "",
  password: "",
  role: "salesperson" as Role,
  supplier: "",
};

export default function AdminTeamPage() {
  const router = useRouter();
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [roleEdits, setRoleEdits] = useState<Record<string, Role>>({});
  const [supplierEdits, setSupplierEdits] = useState<Record<string, string>>({});
  const [savingMemberId, setSavingMemberId] = useState("");
  const [accessDenied, setAccessDenied] = useState(false);

  const roleHelp: Record<Role, string> = {
    salesperson: "Sees only assigned leads for the selected supplier. Can update status and notes.",
    supplier: "Sees all leads for the selected supplier. Read-only.",
    superadmin: "Full CRM access. Managed only on the server.",
  };

  const token = () => (typeof window !== "undefined" ? localStorage.getItem("advixio_admin_token") || localStorage.getItem("advixio_token") || "" : "");

  const supplierId = (value?: SupplierRef | string | null) =>
    typeof value === "string" ? value : value?._id || "";

  const supplierLabel = (value?: SupplierRef | string | null) => {
    if (typeof value === "string") {
      const match = suppliers.find((supplier) => supplier._id === value);
      return match?.companyName || match?.name || "Selected supplier";
    }
    return value?.companyName || value?.name || "No supplier";
  };

  const loadSuppliers = async () => {
    const t = token();
    if (!t) return;
    try {
      const res = await fetch(`${API_URL}/admin/users?type=supplier&limit=100`, {
        headers: { Authorization: `Bearer ${t}` },
        cache: "no-store",
      });
      const json = await res.json();
      if (res.ok && json.success && Array.isArray(json.data)) setSuppliers(json.data);
    } catch {}
  };

  const load = useCallback(async () => {
    const t = token();
    if (!t) return router.replace("/login");
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`${API_URL}/admin/team`, { headers: { Authorization: `Bearer ${t}` }, cache: "no-store" });
      const json = await res.json();
      if (res.status === 401 || res.status === 403) {
        setAccessDenied(true);
        setError(json.message || "Only superadmin can manage the CRM team.");
        return;
      }
      if (!res.ok || !json.success) throw new Error(json.message || "Unable to load team.");
      setMembers(Array.isArray(json.data) ? json.data : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load team.");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadSuppliers();
      void load();
    }, 0);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [load]);

  const createMember = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const res = await fetch(`${API_URL}/admin/team`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token()}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          supplier: form.role !== "superadmin" ? form.supplier : undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message || "Unable to create team member.");
      setMessage("Team member created.");
      setForm(emptyForm);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to create team member.");
    } finally {
      setSaving(false);
    }
  };

  const updateMember = async (
    id: string,
    patch: Partial<TeamMember> & { password?: string; supplier?: string | null },
    localOnly = false
  ) => {
    setError("");
    setMessage("");
    setSavingMemberId(id);
    try {
      const res = await fetch(`${API_URL}/admin/team/${id}`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${token()}`, "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message || "Unable to update team member.");
      setMessage("Team member updated.");

      if (localOnly) {
        setMembers((prev) =>
          prev.map((member) =>
            member._id === id ? ({ ...member, ...patch } as TeamMember) : member
          )
        );
      } else {
        await load();
        setRoleEdits((prev) => {
          const next = { ...prev };
          delete next[id];
          return next;
        });
        setSupplierEdits((prev) => {
          const next = { ...prev };
          delete next[id];
          return next;
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update team member.");
    } finally {
      setSavingMemberId("");
    }
  };

  return (
    <main className="min-h-screen bg-[#F4F6FB] text-slate-800">
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="mb-2 flex items-center gap-2 text-xs text-slate-400">
              <Link href="/admin/dashboard" className="hover:text-indigo-600">Dashboard</Link>
              <span>/</span>
              <span className="font-bold text-indigo-600">Team</span>
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">CRM Team & Roles</h1>
            <p className="mt-1 text-sm text-slate-500">
              Supplier accounts are view-only. Sales people see only their assigned leads under one supplier. Only Superadmin can create, assign, upload and manage the team. Superadmin is created on the server, not here.
            </p>
          </div>
          <Link href="/admin/leads" className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-600 shadow-sm hover:border-indigo-200 hover:text-indigo-600">← Leads</Link>
        </div>

        {error && <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error}</div>}
        {message && <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">{message}</div>}

        {accessDenied ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
            <h2 className="text-lg font-extrabold text-slate-900">Access denied</h2>
            <p className="mt-2 text-sm text-slate-500">
              Only the superadmin can manage the CRM team. The superadmin account is created on the server.
            </p>
            <Link href="/admin/leads" className="mt-5 inline-flex rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white hover:bg-indigo-700">← Back to Leads</Link>
          </div>
        ) : (
        <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-base font-extrabold text-slate-900">Add Team Member</h2>
            <form onSubmit={createMember} className="mt-4 space-y-3">
              <Input label="Name" value={form.name} onChange={(v) => setForm({ ...form, name: v })} />
              <Input label="Email" type="email" value={form.email} onChange={(v) => setForm({ ...form, email: v })} />
              <Input label="Password" type="password" value={form.password} onChange={(v) => setForm({ ...form, password: v })} placeholder="Min 12 characters" />
              <label className="block text-xs font-semibold text-slate-500">Role
                <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as Role, supplier: "" })} className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm font-semibold text-slate-700 outline-none focus:border-indigo-400">
                  <option value="salesperson">Sales Person</option>
                  <option value="supplier">Supplier (view-only)</option>
                </select>
              </label>
              <p className="-mt-1 text-[11px] text-slate-400">{roleHelp[form.role]}</p>

              {form.role !== "superadmin" && (
                <label className="block text-xs font-semibold text-slate-500">
                  {form.role === "supplier" ? "Linked Supplier Account" : "Supplier Team"}
                  <select
                    value={form.supplier}
                    onChange={(e) => setForm({ ...form, supplier: e.target.value })}
                    required
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm font-semibold text-slate-700 outline-none focus:border-indigo-400"
                  >
                    <option value="">Select supplier</option>
                    {suppliers.map((supplier) => (
                      <option key={supplier._id} value={supplier._id}>
                        {supplier.companyName || supplier.name}
                      </option>
                    ))}
                  </select>
                  <span className="mt-1 block text-[11px] text-slate-400">
                    {form.role === "supplier"
                      ? "This account can view only this supplier's leads (read-only)."
                      : "This sales person will receive only leads for this supplier."}
                  </span>
                  {suppliers.length === 0 && (
                    <span className="mt-1 block text-[11px] text-rose-500">
                      No suppliers found. Suppliers appear after they list at least one product.
                    </span>
                  )}
                </label>
              )}

              <button type="submit" disabled={saving} className="w-full rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-60">{saving ? "Creating..." : "Create Member"}</button>
            </form>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-base font-extrabold text-slate-900">Team Members</h2>
            {loading ? (
              <p className="mt-4 text-sm text-slate-500">Loading team...</p>
            ) : members.length === 0 ? (
              <p className="mt-4 text-sm text-slate-500">No team members found.</p>
            ) : (
              <div className="mt-4 space-y-3">
                {members.map((m) => {
                  const effectiveRole = roleEdits[m._id] ?? m.role;
                  const effectiveSupplier = supplierEdits[m._id] ?? supplierId(m.supplier);
                  const profileDirty =
                    roleEdits[m._id] !== undefined ||
                    supplierEdits[m._id] !== undefined;
                  const needsSupplier = effectiveRole !== "superadmin";
                  const canSaveProfile = !needsSupplier || Boolean(effectiveSupplier);

                  return (
                    <div key={m._id} className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <p className="text-sm font-extrabold text-slate-900">{m.name}</p>
                          <p className="text-xs text-slate-500">{m.email}</p>
                          {needsSupplier && (
                            <p className="mt-1 text-[11px] font-semibold text-indigo-600">
                              Supplier: {supplierLabel(effectiveSupplier || m.supplier)}
                            </p>
                          )}
                          <p className="mt-1 text-[11px] text-slate-400">Last login: {m.lastLogin ? new Date(m.lastLogin).toLocaleString("en-IN") : "—"}</p>
                        </div>
                        <span className={`rounded-full px-2.5 py-1 text-[10px] font-extrabold ${m.isActive ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"}`}>{m.isActive ? "Active" : "Inactive"}</span>
                      </div>
                      <div className="mt-3 grid gap-2 sm:grid-cols-2">
                        <label className="text-xs font-semibold text-slate-500">Role
                          <select
                            value={effectiveRole}
                            onChange={(e) => {
                              const nextRole = e.target.value as Role;
                              setRoleEdits((prev) => ({ ...prev, [m._id]: nextRole }));
                              setSupplierEdits((prev) => ({
                                ...prev,
                                [m._id]: supplierId(m.supplier),
                              }));
                            }}
                            className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700"
                          >
                            <option value="salesperson">Sales Person</option>
                            <option value="supplier">Supplier (view-only)</option>
                          </select>
                        </label>
                        <label className="text-xs font-semibold text-slate-500">Status
                          <select
                            value={m.isActive ? "active" : "inactive"}
                            onChange={(e) =>
                              void updateMember(
                                m._id,
                                { isActive: e.target.value === "active" },
                                true
                              )
                            }
                            className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700"
                          >
                            <option value="active">Active</option>
                            <option value="inactive">Inactive</option>
                          </select>
                        </label>
                        {needsSupplier && (
                          <label className="text-xs font-semibold text-slate-500 sm:col-span-2">
                            {effectiveRole === "supplier" ? "Linked Supplier Account" : "Supplier Team"}
                            <select
                              value={effectiveSupplier}
                              onChange={(e) =>
                                setSupplierEdits((prev) => ({
                                  ...prev,
                                  [m._id]: e.target.value,
                                }))
                              }
                              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700"
                            >
                              <option value="">Select supplier</option>
                              {suppliers.map((supplier) => (
                                <option key={supplier._id} value={supplier._id}>
                                  {supplier.companyName || supplier.name}
                                </option>
                              ))}
                            </select>
                            {!effectiveSupplier && (
                              <span className="mt-1 block text-[11px] text-rose-500">
                                Select a supplier before saving this role.
                              </span>
                            )}
                          </label>
                        )}
                        {profileDirty && (
                          <div className="sm:col-span-2">
                            <button
                              type="button"
                              disabled={savingMemberId === m._id || !canSaveProfile}
                              onClick={() =>
                                void updateMember(m._id, {
                                  role: effectiveRole,
                                  supplier: needsSupplier ? effectiveSupplier : null,
                                })
                              }
                              className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700 disabled:opacity-60"
                            >
                              {savingMemberId === m._id ? "Saving..." : "Save Access"}
                            </button>
                            <p className="mt-1 text-[11px] text-slate-400">
                              {roleHelp[effectiveRole]}
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
        )}
      </div>
    </main>
  );
}

function Input({ label, value, onChange, type = "text", placeholder }: { label: string; value: string; onChange: (v: string) => void; type?: string; placeholder?: string }) {
  return (
    <label className="block text-xs font-semibold text-slate-500">{label}
      <input type={type} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm font-semibold text-slate-700 outline-none focus:border-indigo-400" />
    </label>
  );
}
