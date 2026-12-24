"use client";

import Link from "next/link";

type Props = {
  message?: string;
};

export default function AccessDenied({ message }: Props) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F6F8FC] px-4 py-12 text-slate-800">
      <div className="w-full max-w-xl rounded-2xl border border-[#BFDBFE] bg-white p-8 shadow-sm">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-2xl">
          🔒
        </div>

        <h1 className="mt-5 text-2xl font-extrabold text-[#172554]">
          Access restricted
        </h1>

        <p className="mt-3 text-sm leading-6 text-slate-600">
          {message ||
            "You do not have access to this CRM section. Suppliers can open Leads after listing at least one product."}
        </p>

        <div className="mt-7 flex flex-wrap gap-3">
          <Link
            href="/dashboard"
            className="rounded-xl bg-[#2563EB] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#1D4ED8]"
          >
            Back to Dashboard
          </Link>

          <Link
            href="/"
            className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-700 transition hover:bg-slate-50"
          >
            Go to Marketplace
          </Link>
        </div>
      </div>
    </main>
  );
}
