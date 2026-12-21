"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { normalizePhone } from "@/lib/contact";

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api"
).replace(/\/+$/, "");

const INVALID_PHONE_MESSAGE =
  "Enter a valid phone number with country code, for example +91 85309 55850";

type SettingsForm = {
  whatsappNumber: string;
  callNumber: string;
};

type SettingsResponse = {
  success?: boolean;
  message?: string;
  data?: {
    whatsappNumber?: string;
    callNumber?: string;
  } | null;
};

const emptyForm: SettingsForm = {
  whatsappNumber: "",
  callNumber: "",
};

function getAdminToken(): string {
  if (typeof window === "undefined") {
    return "";
  }

  return localStorage.getItem("advixio_admin_token") || localStorage.getItem("advixio_token") || "";
}

function clearAdminSession() {
  localStorage.removeItem("advixio_admin_token");
  localStorage.removeItem("advixio_admin");
}

type FetchSettingsResult =
  | { status: "ok"; settings: SettingsForm }
  | { status: "unauthorized" }
  | { status: "error"; message: string };

async function fetchSettings(token: string): Promise<FetchSettingsResult> {
  try {
    const response = await fetch(`${API_URL}/admin/settings`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
      cache: "no-store",
    });

    if (response.status === 401 || response.status === 403) {
      return { status: "unauthorized" };
    }

    const result = (await response.json()) as SettingsResponse;

    if (!response.ok || !result.success) {
      return {
        status: "error",
        message: result.message || "Unable to load site settings.",
      };
    }

    return {
      status: "ok",
      settings: {
        whatsappNumber: result.data?.whatsappNumber || "",
        callNumber: result.data?.callNumber || "",
      },
    };
  } catch (err) {
    return {
      status: "error",
      message:
        err instanceof Error
          ? err.message
          : "Unable to load site settings.",
    };
  }
}

export default function AdminSettingsPage() {
  const router = useRouter();

  const [form, setForm] = useState<SettingsForm>(emptyForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let cancelled = false;

    const token = getAdminToken();

    if (!token) {
      router.replace("/login");
      return;
    }

    void (async () => {
      const result = await fetchSettings(token);

      if (cancelled) {
        return;
      }

      if (result.status === "unauthorized") {
        clearAdminSession();
        router.replace("/login");
        return;
      }

      if (result.status === "error") {
        setError(result.message);
      } else {
        setForm(result.settings);
      }

      setLoading(false);
    })();

    return () => {
      cancelled = true;
    };
  }, [router]);

  const refreshSettings = async () => {
    const token = getAdminToken();

    if (!token) {
      router.replace("/login");
      return;
    }

    setError("");
    setSuccess("");
    setLoading(true);

    const result = await fetchSettings(token);

    if (result.status === "unauthorized") {
      clearAdminSession();
      router.replace("/login");
      return;
    }

    if (result.status === "error") {
      setError(result.message);
    } else {
      setForm(result.settings);
    }

    setLoading(false);
  };

  const handleChange = (field: keyof SettingsForm, value: string) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
    setError("");
    setSuccess("");
  };

  const saveSettings = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const whatsappNumber = normalizePhone(form.whatsappNumber);
    const callNumber = normalizePhone(form.callNumber);

    if (!whatsappNumber || !callNumber) {
      setError(INVALID_PHONE_MESSAGE);
      setSuccess("");
      return;
    }

    const token = getAdminToken();

    if (!token) {
      router.replace("/login");
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const response = await fetch(`${API_URL}/admin/settings`, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ whatsappNumber, callNumber }),
      });

      if (response.status === 401 || response.status === 403) {
        clearAdminSession();
        router.replace("/login");
        return;
      }

      const result = (await response.json()) as SettingsResponse;

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to save site settings."
        );
      }

      setForm({
        whatsappNumber:
          result.data?.whatsappNumber || whatsappNumber,
        callNumber: result.data?.callNumber || callNumber,
      });
      setSuccess(
        "Settings saved successfully. Product pages will start using these numbers within 60 seconds."
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to save site settings."
      );
    } finally {
      setSaving(false);
    }
  };

  const whatsappPreview = normalizePhone(form.whatsappNumber);
  const callPreview = normalizePhone(form.callNumber);

  const whatsappTestUrl = whatsappPreview
    ? `https://wa.me/${whatsappPreview}?text=${encodeURIComponent(
        "Hello Advixio360, I would like to test this WhatsApp contact number."
      )}`
    : "";

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FFFFFF]">
        <div className="text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-indigo-100 border-t-indigo-600" />
          <p className="mt-4 text-sm font-medium text-slate-500">
            Loading site settings...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-slate-800">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white px-5 py-4 sm:px-8">
        <div className="mx-auto flex max-w-[1000px] items-center justify-between gap-4">
          <div>
            <Link
              href="/admin/dashboard"
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-800"
            >
              ← Back to Dashboard
            </Link>

            <h1 className="mt-2 text-xl font-extrabold text-slate-900 sm:text-2xl">
              Site Settings
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              Manage the WhatsApp and call numbers used across the
              marketplace.
            </p>
          </div>

          <button
            onClick={refreshSettings}
            disabled={loading || saving}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
          >
            ↻ Refresh
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-[1000px] p-5 sm:p-8">
        <form
          onSubmit={saveSettings}
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7"
        >
          <div className="border-b border-slate-100 pb-5">
            <h2 className="text-lg font-bold text-slate-900">
              Contact numbers
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              These numbers are used when a product does not have its own
              supplier phone number. A valid supplier number always takes
              priority on the product page.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="mt-5 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
            >
              {error}
            </div>
          )}

          {success && (
            <div
              role="status"
              className="mt-5 rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700"
            >
              {success}
            </div>
          )}

          <div className="mt-6 grid gap-6 sm:grid-cols-2">
            <div>
              <label
                htmlFor="whatsapp-number"
                className="text-sm font-semibold text-slate-800"
              >
                WhatsApp number
              </label>

              <input
                id="whatsapp-number"
                type="tel"
                inputMode="tel"
                value={form.whatsappNumber}
                onChange={(event) =>
                  handleChange("whatsappNumber", event.target.value)
                }
                placeholder="+91 85309 55850"
                disabled={saving}
                aria-describedby="whatsapp-number-help"
                className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 disabled:bg-slate-50"
              />

              <p
                id="whatsapp-number-help"
                className="mt-2 text-xs leading-5 text-slate-500"
              >
                Include the country code, for example +91 85309 55850
              </p>

              <p className="mt-1 text-xs font-medium text-indigo-700">
                Will be used as: {whatsappPreview || "—"}
              </p>

              {whatsappTestUrl ? (
                <a
                  href={whatsappTestUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 inline-flex text-xs font-semibold text-emerald-700 underline-offset-2 hover:underline"
                >
                  Test WhatsApp link
                </a>
              ) : (
                <span className="mt-2 inline-flex text-xs font-medium text-slate-400">
                  Test WhatsApp link
                </span>
              )}
            </div>

            <div>
              <label
                htmlFor="call-number"
                className="text-sm font-semibold text-slate-800"
              >
                Call number
              </label>

              <input
                id="call-number"
                type="tel"
                inputMode="tel"
                value={form.callNumber}
                onChange={(event) =>
                  handleChange("callNumber", event.target.value)
                }
                placeholder="+91 85309 55850"
                disabled={saving}
                aria-describedby="call-number-help"
                className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 disabled:bg-slate-50"
              />

              <p
                id="call-number-help"
                className="mt-2 text-xs leading-5 text-slate-500"
              >
                Include the country code, for example +91 85309 55850
              </p>

              <p className="mt-1 text-xs font-medium text-indigo-700">
                Will be used as: {callPreview || "—"}
              </p>
            </div>
          </div>

          <div className="mt-7 flex flex-col gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs leading-5 text-slate-500">
              Numbers are stored as digits with the country code.
            </p>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex min-h-11 items-center justify-center rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? "Saving..." : "Save Settings"}
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}
