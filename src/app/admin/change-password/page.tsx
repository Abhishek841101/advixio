"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api"
).replace(/\/+$/, "");

function getAdminToken(): string {
  if (typeof window === "undefined") return "";
  return (
    localStorage.getItem("advixio_admin_token") ||
    localStorage.getItem("advixio_token") ||
    ""
  );
}

function clearSession() {
  localStorage.removeItem("advixio_admin_token");
  localStorage.removeItem("advixio_admin");
  localStorage.removeItem("advixio_token");
  localStorage.removeItem("advixio_user");
}

export default function AdminChangePasswordPage() {
  const router = useRouter();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);
  const [loading, setLoading] = useState(false);
  const [checkingRole, setCheckingRole] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    const token = getAdminToken();
    if (!token) {
      router.replace("/login");
      return;
    }

    void (async () => {
      try {
        const res = await fetch(`${API_URL}/admin/me`, {
          headers: { Authorization: `Bearer ${token}` },
          cache: "no-store",
        });

        if (res.status === 401) {
          clearSession();
          router.replace("/login");
          return;
        }

        const json = (await res.json().catch(() => null)) as
          | { success?: boolean; admin?: { role?: string }; message?: string }
          | null;

        if (!res.ok || !json?.success) {
          setError(json?.message || "Unable to verify account.");
          return;
        }

        if (json.admin?.role !== "superadmin") {
          router.replace("/admin/dashboard");
          return;
        }
      } catch {
        setError("Unable to verify account.");
      } finally {
        setCheckingRole(false);
      }
    })();
  }, [router]);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    const token = getAdminToken();
    if (!token) {
      router.replace("/login");
      return;
    }

    if (!currentPassword || !newPassword || !confirmPassword) {
      setError("All fields are required.");
      return;
    }

    if (newPassword.length < 8) {
      setError("New password must be at least 8 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("New password and confirm password do not match.");
      return;
    }

    if (currentPassword === newPassword) {
      setError("New password must be different from current password.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/admin/change-password`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ currentPassword, newPassword }),
      });

      const result = (await res.json()) as {
        success?: boolean;
        message?: string;
      };

      if (res.status === 401) {
        clearSession();
        router.replace("/login");
        return;
      }

      if (!res.ok || !result.success) {
        throw new Error(result.message || "Unable to change password.");
      }

      setSuccess(
        result.message || "Password changed successfully. Please login again."
      );
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");

      setTimeout(() => {
        clearSession();
        router.replace("/login");
      }, 1200);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to change password."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#F6F8FC] text-slate-800">
      <div className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6 flex items-center justify-between gap-4">
          <div>
            <div className="mb-2 flex items-center gap-2 text-xs text-slate-400">
              <Link href="/admin/dashboard" className="hover:text-indigo-600">
                Dashboard
              </Link>
              <span>/</span>
              <span className="font-bold text-indigo-600">Change Password</span>
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
              Change Password
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Update your password. You will be logged out after a successful
              change.
            </p>
          </div>
          <Link
            href="/admin/dashboard"
            className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-600 shadow-sm hover:border-indigo-200 hover:text-indigo-600"
          >
            ← Dashboard
          </Link>
        </div>

        <section className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-[0_10px_40px_-20px_rgba(15,23,42,0.2)] sm:p-8">
          {error && (
            <div className="mb-5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
              {error}
            </div>
          )}
          {success && (
            <div className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
              {success}
            </div>
          )}

          {checkingRole ? (
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-6 text-sm text-slate-500">
              Checking access...
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
            <Field label="Current Password">
              <input
                type={showPasswords ? "text" : "password"}
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                autoComplete="current-password"
                placeholder="Enter current password"
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3.5 text-sm font-medium text-slate-900 outline-none transition focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-100"
              />
            </Field>

            <Field label="New Password">
              <input
                type={showPasswords ? "text" : "password"}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                autoComplete="new-password"
                placeholder="Minimum 8 characters"
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3.5 text-sm font-medium text-slate-900 outline-none transition focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-100"
              />
            </Field>

            <Field label="Confirm New Password">
              <input
                type={showPasswords ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                autoComplete="new-password"
                placeholder="Re-enter new password"
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3.5 text-sm font-medium text-slate-900 outline-none transition focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-100"
              />
            </Field>

            <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-600">
              <input
                type="checkbox"
                checked={showPasswords}
                onChange={(e) => setShowPasswords(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-indigo-600"
              />
              Show passwords
            </label>

            <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs leading-5 text-slate-500">
              Use at least 8 characters. The server never stores your password
              in plain text. If you forget this password, use{" "}
              <span className="font-semibold text-slate-700">
                npm run reset-super-admin-password
              </span>{" "}
              on the server terminal.
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="submit"
                disabled={loading}
                className="rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-200 transition hover:bg-indigo-700 disabled:opacity-60"
              >
                {loading ? "Changing..." : "Change Password"}
              </button>
              <Link
                href="/admin/dashboard"
                className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-bold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </Link>
            </div>
            </form>
          )}
        </section>
      </div>
    </main>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold text-slate-700">
        {label}
      </span>
      {children}
    </label>
  );
}
