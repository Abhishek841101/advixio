"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api"
).replace(/\/+$/, "");

type ProductCount =
  | number
  | {
      total: number;
      active: number;
      inactive: number;
      pending: number;
    };

type Category = {
  _id: string;
  name: string;
  slug: string;
  parentCategory?: string | { _id: string; name: string } | null;
  h1Heading?: string;
  metaTitle?: string;
  metaDescription?: string;
  description?: string;
  shortDescription?: string;
  longDescription?: string;
  image?: string;
  imageAlt?: string;
  isActive: boolean;
  productCount?: ProductCount;
  faqs?: {
    _id?: string;
    question: string;
    answer: string;
    isVisible: boolean;
    sortOrder?: number;
  }[];
  children?: Category[];
  subcategories?: Category[];
  sortOrder?: number;
  createdAt?: string;
};

type FlatCategory = Category & {
  children: Category[];
  level: number;
};

type SeoFilter =
  | "all"
  | "missingMetaTitle"
  | "missingMetaDescription"
  | "missingH1"
  | "missingDescription"
  | "missingFaq";

function getToken() {
  if (typeof window === "undefined") return "";
  return localStorage.getItem("advixio_admin_token") || localStorage.getItem("advixio_token") || "";
}

function hasText(value?: string | null) {
  return Boolean(value && value.trim().length > 0);
}

function getChildren(category: Category): Category[] {
  return category.children || category.subcategories || [];
}

// Handles both backend formats:
// productCount: 5
// productCount: { total: 5, active: 4, inactive: 1, pending: 0 }
function getProductCount(category: Category): number {
  const count = category.productCount;

  if (typeof count === "number") {
    return count;
  }

  return count?.total ?? 0;
}

function buildTree(items: Category[]): Category[] {
  if (!Array.isArray(items)) return [];

  // API already returned a nested tree.
  if (
    items.some(
      (item) =>
        Array.isArray(item.children) ||
        Array.isArray(item.subcategories)
    )
  ) {
    return items;
  }

  // API returned a flat list. Build parent-child structure.
  const map = new Map<string, Category>();
  const roots: Category[] = [];

  items.forEach((item) => {
    map.set(item._id, {
      ...item,
      children: [],
    });
  });

  items.forEach((item) => {
    const current = map.get(item._id);
    if (!current) return;

    const parentId =
      typeof item.parentCategory === "object"
        ? item.parentCategory?._id
        : item.parentCategory;

    if (parentId && map.has(parentId)) {
      map.get(parentId)!.children!.push(current);
    } else {
      roots.push(current);
    }
  });

  return roots;
}

function flattenTree(
  categories: Category[],
  level = 0
): FlatCategory[] {
  return categories.flatMap((category) => {
    const children = getChildren(category);

    return [
      {
        ...category,
        children,
        level,
      },
      ...flattenTree(children, level + 1),
    ];
  });
}

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [seoFilter, setSeoFilter] = useState<SeoFilter>("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [updatingId, setUpdatingId] = useState("");
  const [deleteCategory, setDeleteCategory] =
    useState<Category | null>(null);
  const [moveProductsTo, setMoveProductsTo] = useState("");
  const [deleting, setDeleting] = useState(false);

  // ==========================================
  // FETCH CATEGORIES
  // ==========================================

  const fetchCategories = useCallback(async () => {
    const token = getToken();

    if (!token) {
      setError("Admin session not found. Please login again.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${API_URL}/admin/categories`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        cache: "no-store",
      });

      const result = await response.json();

      if (response.status === 401 || response.status === 403) {
        localStorage.removeItem("advixio_admin_token");
        localStorage.removeItem("advixio_admin");
        window.location.href = "/login";
        return;
      }

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to load categories"
        );
      }

      const list = Array.isArray(result.data)
        ? result.data
        : Array.isArray(result.categories)
          ? result.categories
          : [];

      setCategories(buildTree(list));
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to load categories"
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  // ==========================================
  // CATEGORY DATA
  // ==========================================

  const flatCategories = useMemo(
    () => flattenTree(categories),
    [categories]
  );

  const filteredCategories = useMemo(() => {
    return flatCategories.filter((category) => {
      const matchesSearch =
        !search.trim() ||
        category.name.toLowerCase().includes(search.toLowerCase()) ||
        category.slug.toLowerCase().includes(search.toLowerCase());

      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "active" && category.isActive) ||
        (statusFilter === "inactive" && !category.isActive);

      let matchesSeo = true;

      switch (seoFilter) {
        case "missingMetaTitle":
          matchesSeo = !hasText(category.metaTitle);
          break;

        case "missingMetaDescription":
          matchesSeo = !hasText(category.metaDescription);
          break;

        case "missingH1":
          matchesSeo = !hasText(category.h1Heading);
          break;

        case "missingDescription":
          matchesSeo =
            !hasText(category.description) &&
            !hasText(category.longDescription);
          break;

        case "missingFaq":
          matchesSeo = !category.faqs?.some((faq) => faq.isVisible);
          break;

        default:
          matchesSeo = true;
      }

      return matchesSearch && matchesStatus && matchesSeo;
    });
  }, [flatCategories, search, statusFilter, seoFilter]);

  // Total products across all categories and subcategories.
  const totalProducts = flatCategories.reduce(
    (sum, category) => sum + getProductCount(category),
    0
  );

  const activeCount = flatCategories.filter(
    (category) => category.isActive
  ).length;

  const inactiveCount = flatCategories.length - activeCount;

  // ==========================================
  // EXPAND / COLLAPSE
  // ==========================================

  const toggleExpand = (id: string) => {
    setExpanded((previous) => ({
      ...previous,
      [id]: !previous[id],
    }));
  };

  // ==========================================
  // UPDATE CATEGORY STATUS
  // ==========================================

  const updateStatus = async (category: Category) => {
    const token = getToken();
    if (!token) return;

    setUpdatingId(category._id);

    try {
      const response = await fetch(
        `${API_URL}/admin/categories/${category._id}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            isActive: !category.isActive,
          }),
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Status update failed"
        );
      }

      await fetchCategories();
    } catch (err) {
      alert(
        err instanceof Error
          ? err.message
          : "Unable to update category"
      );
    } finally {
      setUpdatingId("");
    }
  };

  // ==========================================
  // DELETE CATEGORY
  // ==========================================

  const handleDelete = async () => {
    if (!deleteCategory) return;

    const token = getToken();

    if (!token) {
      alert("Admin session not found. Please login again.");
      return;
    }

    const productCount = getProductCount(deleteCategory);

    if (productCount > 0 && !moveProductsTo) {
      alert("Please select another category to move the products.");
      return;
    }

    setDeleting(true);

    try {
      const response = await fetch(
        `${API_URL}/admin/categories/${deleteCategory._id}`,
        {
          method: "DELETE",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(
            moveProductsTo ? { moveProductsTo } : {}
          ),
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Category deletion failed"
        );
      }

      setDeleteCategory(null);
      setMoveProductsTo("");

      await fetchCategories();
    } catch (err) {
      alert(
        err instanceof Error
          ? err.message
          : "Unable to delete category"
      );
    } finally {
      setDeleting(false);
    }
  };

  // ==========================================
  // SEO STATUS
  // ==========================================

  const getSeoStatus = (category: Category) => {
    const checks = [
      hasText(category.metaTitle),
      hasText(category.metaDescription),
      hasText(category.h1Heading),
      hasText(category.description) ||
        hasText(category.longDescription),
      Boolean(category.faqs?.some((faq) => faq.isVisible)),
    ];

    const completed = checks.filter(Boolean).length;

    return {
      completed,
      total: checks.length,
      complete: completed === checks.length,
    };
  };

  // ==========================================
  // CATEGORY TABLE ROW
  // ==========================================

  const renderCategoryRow = (category: FlatCategory) => {
    const hasChildren = category.children.length > 0;
    const isExpanded = expanded[category._id] ?? true;
    const seo = getSeoStatus(category);
    const productCount = getProductCount(category);

    return (
      <tr
        key={category._id}
        className="border-b border-slate-100 transition hover:bg-slate-50"
      >
        {/* CATEGORY NAME */}
        <td className="px-5 py-4">
          <div
            className="flex min-w-[240px] items-center gap-2"
            style={{
              paddingLeft: `${category.level * 26}px`,
            }}
          >
            {hasChildren ? (
              <button
                onClick={() => toggleExpand(category._id)}
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-100"
                title={isExpanded ? "Collapse" : "Expand"}
              >
                {isExpanded ? "−" : "+"}
              </button>
            ) : (
              <span className="h-7 w-7 shrink-0" />
            )}

            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              {category.level === 0 ? "▦" : "↳"}
            </div>

            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-slate-800">
                {category.name}
              </p>

              <p className="mt-1 truncate text-xs text-slate-400">
                /{category.slug}
              </p>
            </div>
          </div>
        </td>

        {/* PRODUCTS COUNT */}
        <td className="whitespace-nowrap px-5 py-4">
          <span className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700">
            {productCount.toLocaleString("en-IN")}
          </span>
        </td>

        {/* SEO STATUS */}
        <td className="px-5 py-4">
          <div className="min-w-[115px]">
            <div className="mb-1 flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-600">
                {seo.completed}/{seo.total}
              </span>

              <span
                className={
                  seo.complete
                    ? "font-semibold text-emerald-600"
                    : "font-semibold text-amber-600"
                }
              >
                {seo.complete ? "Complete" : "Incomplete"}
              </span>
            </div>

            <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
              <div
                className={`h-full rounded-full ${
                  seo.complete
                    ? "bg-emerald-500"
                    : "bg-amber-400"
                }`}
                style={{
                  width: `${(seo.completed / seo.total) * 100}%`,
                }}
              />
            </div>
          </div>
        </td>

        {/* STATUS */}
        <td className="px-5 py-4">
          <button
            onClick={() => updateStatus(category)}
            disabled={updatingId === category._id}
            className={`rounded-full px-3 py-1.5 text-xs font-bold transition disabled:opacity-50 ${
              category.isActive
                ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            {updatingId === category._id
              ? "Updating..."
              : category.isActive
                ? "Active"
                : "Inactive"}
          </button>
        </td>

        {/* ACTIONS */}
        <td className="px-5 py-4">
          <div className="flex items-center gap-2">
            <Link
              href={`/categories/${category.slug}`}
              target="_blank"
              title="View on website"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-600"
            >
              ↗
            </Link>

            <Link
              href={`/admin/categories/${category._id}/edit`}
              title="Edit category"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-600"
            >
              ✎
            </Link>

            <button
              onClick={() => {
                setDeleteCategory(category);
                setMoveProductsTo("");
              }}
              title="Delete category"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-rose-500 transition hover:border-rose-200 hover:bg-rose-50"
            >
              ×
            </button>
          </div>
        </td>
      </tr>
    );
  };

  // ==========================================
  // VISIBLE ROWS
  // ==========================================

  const visibleRows = useMemo(() => {
    const visibleIds = new Set(
      filteredCategories.map((category) => category._id)
    );

    const rows: FlatCategory[] = [];

    const walk = (items: Category[], level = 0) => {
      items.forEach((item) => {
        const children = getChildren(item);
        const isExpanded = expanded[item._id] ?? true;

        if (visibleIds.has(item._id)) {
          rows.push({
            ...item,
            children,
            level,
          });
        }

        if (children.length && isExpanded) {
          walk(children, level + 1);
        }
      });
    };

    walk(categories);

    return rows;
  }, [categories, filteredCategories, expanded]);

  // ==========================================
  // PAGE UI
  // ==========================================

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="mx-auto max-w-[1600px] px-4 py-7 sm:px-7 lg:px-9">

        {/* PAGE HEADER */}
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-[2px] text-indigo-600">
              Marketplace Management
            </p>

            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              Category Management
            </h1>

            <p className="mt-2 text-sm text-slate-500">
              Manage your categories, subcategories and SEO information.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              onClick={fetchCategories}
              disabled={loading}
              className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-indigo-300 hover:text-indigo-600 disabled:opacity-50"
            >
              ↻ Refresh
            </button>

            <Link
              href="/admin/categories/add"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-600/20 transition hover:bg-indigo-700"
            >
              <span className="text-lg">+</span>
              Add Category
            </Link>
          </div>
        </div>

        {/* ERROR */}
        {error && (
          <div className="mb-6 flex flex-col justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 sm:flex-row sm:items-center">
            <span>{error}</span>

            <button
              onClick={fetchCategories}
              className="font-bold underline"
            >
              Try again
            </button>
          </div>
        )}

        {/* SUMMARY CARDS */}
        <div className="mb-7 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <SummaryCard
            title="Total Categories"
            value={flatCategories.length}
            icon="▦"
            color="indigo"
          />

          <SummaryCard
            title="Active Categories"
            value={activeCount}
            icon="✓"
            color="emerald"
          />

          <SummaryCard
            title="Inactive Categories"
            value={inactiveCount}
            icon="◷"
            color="amber"
          />

          <SummaryCard
            title="Products Assigned"
            value={totalProducts}
            icon="▣"
            color="blue"
          />
        </div>

        {/* CATEGORY TABLE */}
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col justify-between gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:p-6">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                All Categories
              </h2>

              <p className="mt-1 text-xs text-slate-500">
                All categories, subcategories and products managed in your marketplace.
              </p>
            </div>

            <span className="w-fit rounded-lg bg-indigo-50 px-3 py-2 text-xs font-bold text-indigo-700">
              {flatCategories.length} Categories
            </span>
          </div>

          {/* SEARCH AND FILTERS */}
          <div className="grid grid-cols-1 gap-3 border-b border-slate-100 p-4 md:grid-cols-3">
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                ⌕
              </span>

              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search category or slug..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-9 pr-4 text-sm outline-none transition focus:border-indigo-400 focus:bg-white focus:ring-2 focus:ring-indigo-100"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none focus:border-indigo-400"
            >
              <option value="all">All Status</option>
              <option value="active">Active Only</option>
              <option value="inactive">Inactive Only</option>
            </select>

            <select
              value={seoFilter}
              onChange={(e) =>
                setSeoFilter(e.target.value as SeoFilter)
              }
              className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none focus:border-indigo-400"
            >
              <option value="all">All SEO Status</option>
              <option value="missingMetaTitle">
                Missing Meta Title
              </option>
              <option value="missingMetaDescription">
                Missing Meta Description
              </option>
              <option value="missingH1">
                Missing H1 Heading
              </option>
              <option value="missingDescription">
                Missing Description
              </option>
              <option value="missingFaq">
                Missing Visible FAQ
              </option>
            </select>
          </div>

          {/* TABLE */}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left">
              <thead>
                <tr className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="px-5 py-4">
                    Category / Subcategory
                  </th>
                  <th className="px-5 py-4">Products</th>
                  <th className="px-5 py-4">SEO Status</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-5 py-20 text-center"
                    >
                      <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-indigo-100 border-t-indigo-600" />

                      <p className="mt-3 text-sm text-slate-500">
                        Loading categories...
                      </p>
                    </td>
                  </tr>
                ) : visibleRows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-5 py-20 text-center"
                    >
                      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-2xl text-slate-400">
                        ▦
                      </div>

                      <p className="mt-4 font-semibold text-slate-700">
                        No categories found
                      </p>

                      <p className="mt-1 text-xs text-slate-400">
                        Add a new category or change your search filters.
                      </p>

                      <Link
                        href="/admin/categories/new"
                        className="mt-4 inline-flex rounded-lg bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700"
                      >
                        + Add Category
                      </Link>
                    </td>
                  </tr>
                ) : (
                  visibleRows.map(renderCategoryRow)
                )}
              </tbody>
            </table>
          </div>

          {/* TABLE FOOTER */}
          <div className="flex flex-col justify-between gap-2 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center">
            <p className="text-xs text-slate-500">
              Showing{" "}
              <strong className="text-slate-800">
                {visibleRows.length}
              </strong>{" "}
              categories and subcategories
            </p>

            <p className="text-xs text-slate-400">
              Category data from your marketplace database
            </p>
          </div>
        </section>

        {/* DELETE CONFIRMATION */}
        {deleteCategory && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/50 p-4">
            <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
              <div className="mb-5 flex items-start gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-xl text-rose-600">
                  !
                </div>

                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    Delete Category?
                  </h3>

                  <p className="mt-1 text-sm text-slate-500">
                    You are about to delete{" "}
                    <strong className="text-slate-800">
                      {deleteCategory.name}
                    </strong>
                    .
                  </p>
                </div>
              </div>

              <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50 p-4">
                <p className="text-sm font-bold text-amber-800">
                  Product reassignment
                </p>

                <p className="mt-1 text-sm text-amber-700">
                  This category has{" "}
                  <strong>
                    {getProductCount(deleteCategory).toLocaleString(
                      "en-IN"
                    )}
                  </strong>{" "}
                  associated products.
                </p>
              </div>

              {getProductCount(deleteCategory) > 0 && (
                <div className="mb-5">
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Move products to another category
                  </label>

                  <select
                    value={moveProductsTo}
                    onChange={(e) =>
                      setMoveProductsTo(e.target.value)
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-indigo-400"
                  >
                    <option value="">
                      Select destination category
                    </option>

                    {flatCategories
                      .filter(
                        (category) =>
                          category._id !== deleteCategory._id &&
                          category.isActive
                      )
                      .map((category) => (
                        <option
                          key={category._id}
                          value={category._id}
                        >
                          {category.name}
                        </option>
                      ))}
                  </select>
                </div>
              )}

              <p className="mb-6 text-xs leading-5 text-slate-500">
                This action cannot be undone. If the category has
                subcategories, the backend may require you to move or
                delete those first.
              </p>

              <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                <button
                  onClick={() => {
                    setDeleteCategory(null);
                    setMoveProductsTo("");
                  }}
                  disabled={deleting}
                  className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>

                <button
                  onClick={handleDelete}
                  disabled={
                    deleting ||
                    (getProductCount(deleteCategory) > 0 &&
                      !moveProductsTo)
                  }
                  className="rounded-xl bg-rose-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {deleting ? "Deleting..." : "Confirm Delete"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* FOOTER */}
        <footer className="mt-7 pb-5 text-xs text-slate-400">
          © {new Date().getFullYear()} Advixio360 Admin Panel
        </footer>
      </div>
    </div>
  );
}

// ==========================================
// SUMMARY CARD COMPONENT
// ==========================================

function SummaryCard({
  title,
  value,
  icon,
  color,
}: {
  title: string;
  value: number;
  icon: string;
  color: "indigo" | "emerald" | "amber" | "blue";
}) {
  const colors = {
    indigo: "bg-indigo-50 text-indigo-600",
    emerald: "bg-emerald-50 text-emerald-600",
    amber: "bg-amber-50 text-amber-600",
    blue: "bg-blue-50 text-blue-600",
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-semibold text-slate-500">
            {title}
          </p>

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
    </div>
  );
}