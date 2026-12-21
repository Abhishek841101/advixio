
"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

type Category = {
  _id: string;
  name: string;
  slug: string;
  parentCategory?: any;
  h1Heading?: string;
  metaTitle?: string;
  metaDescription?: string;
  shortDescription?: string;
  longDescription?: string;
  description?: string;
  image?: string;
  imageAlt?: string;
  icon?: string;
  isActive?: boolean;
  sortOrder?: number;
  faqs?: any[];
  productCount?: number | {
    total?: number;
    active?: number;
    inactive?: number;
    pending?: number;
  };
  children?: Category[];
  subcategories?: Category[];
};

const initialForm = {
  name: "",
  slug: "",
  parentCategory: "",
  h1Heading: "",
  metaTitle: "",
  metaDescription: "",
  shortDescription: "",
  longDescription: "",
  description: "",
  image: "",
  imageAlt: "",
  icon: "",
  isActive: true,
  sortOrder: 0,
  faqs: "[]",
};

function getCategoryId(value: any): string {
  if (!value) return "";
  if (typeof value === "string") return value;
  return value._id || "";
}

function flattenCategories(categories: Category[]): Category[] {
  const result: Category[] = [];

  const visit = (items: Category[]) => {
    items.forEach((category) => {
      result.push(category);

      const children =
        category.subcategories || category.children || [];

      if (children.length) {
        visit(children);
      }
    });
  };

  visit(categories || []);
  return result;
}

export default function EditCategoryPage() {
  const params = useParams();
  const router = useRouter();

  const id = params.id as string;

  const [form, setForm] = useState(initialForm);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [productCount, setProductCount] = useState(0);

  useEffect(() => {
    if (id) {
      fetchCategoryData();
    }
  }, [id]);

  const fetchCategoryData = async () => {
    try {
      setLoading(true);
      setError("");

      const token = (localStorage.getItem("advixio_admin_token") || localStorage.getItem("advixio_token"));

      if (!token) {
        router.push("/admin/login");
        return;
      }

      const headers = {
        Authorization: `Bearer ${token}`,
      };

      const [categoryResponse, categoriesResponse] =
        await Promise.all([
          fetch(`${API_URL}/admin/categories/${id}`, {
            headers,
            cache: "no-store",
          }),
          fetch(`${API_URL}/admin/categories`, {
            headers,
            cache: "no-store",
          }),
        ]);

      const categoryResult = await categoryResponse.json();
      const categoriesResult = await categoriesResponse.json();

      if (!categoryResponse.ok || !categoryResult.success) {
        throw new Error(
          categoryResult.message || "Category not found"
        );
      }

      if (!categoriesResponse.ok || !categoriesResult.success) {
        throw new Error(
          categoriesResult.message || "Could not load categories"
        );
      }

      const category: Category = categoryResult.data;

      const allCategories = flattenCategories(
        categoriesResult.data || []
      );

      setCategories(allCategories);

      const count =
        typeof category.productCount === "number"
          ? category.productCount
          : category.productCount?.total || 0;

      setProductCount(count);

      setForm({
        name: category.name || "",
        slug: category.slug || "",
        parentCategory: getCategoryId(category.parentCategory),
        h1Heading: category.h1Heading || "",
        metaTitle: category.metaTitle || "",
        metaDescription: category.metaDescription || "",
        shortDescription: category.shortDescription || "",
        longDescription: category.longDescription || "",
        description: category.description || "",
        image: category.image || "",
        imageAlt: category.imageAlt || "",
        icon: category.icon || "",
        isActive: category.isActive !== false,
        sortOrder: category.sortOrder ?? 0,
        faqs: JSON.stringify(category.faqs || [], null, 2),
      });
    } catch (err: any) {
      setError(err.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >
  ) => {
    const { name, value, type } = e.target;

    if (type === "checkbox") {
      const checked = (e.target as HTMLInputElement).checked;

      setForm((prev) => ({
        ...prev,
        [name]: checked,
      }));

      return;
    }

    setForm((prev) => ({
      ...prev,
      [name]: name === "sortOrder" ? Number(value) : value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const token = (localStorage.getItem("advixio_admin_token") || localStorage.getItem("advixio_token"));

      if (!token) {
        router.push("/admin/login");
        return;
      }

      let parsedFaqs;

      try {
        parsedFaqs = JSON.parse(form.faqs || "[]");

        if (!Array.isArray(parsedFaqs)) {
          throw new Error("FAQs must be a JSON array");
        }
      } catch {
        throw new Error(
          "Invalid FAQs JSON. Please enter a valid JSON array."
        );
      }

      const payload = {
        name: form.name.trim(),
        slug: form.slug.trim(),
        parentCategory: form.parentCategory || null,
        h1Heading: form.h1Heading,
        metaTitle: form.metaTitle,
        metaDescription: form.metaDescription,
        shortDescription: form.shortDescription,
        longDescription: form.longDescription,
        description: form.description,
        image: form.image,
        imageAlt: form.imageAlt,
        icon: form.icon,
        isActive: form.isActive,
        sortOrder: Number(form.sortOrder),
        faqs: parsedFaqs,
      };

      const response = await fetch(
        `${API_URL}/admin/categories/${id}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(payload),
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Failed to update category"
        );
      }

      setSuccess("Category updated successfully!");

      setTimeout(() => {
        router.push("/admin/categories");
        router.refresh();
      }, 1000);
    } catch (err: any) {
      setError(err.message || "Failed to update category");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="mt-4 text-gray-600">Loading category...</p>
        </div>
      </div>
    );
  }

  if (error && !form.name) {
    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <div className="max-w-3xl mx-auto bg-white rounded-xl p-6 shadow-sm">
          <p className="text-red-600 mb-4">{error}</p>
          <Link
            href="/admin/categories"
            className="text-blue-600 hover:underline"
          >
            Back to Categories
          </Link>
        </div>
      </div>
    );
  }

  const inputClass =
    "w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500";

  const labelClass =
    "block text-sm font-medium text-gray-700 mb-2";

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-8">
      <div className="max-w-5xl mx-auto">

        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Edit Category
            </h1>
            <p className="text-sm text-gray-500 mt-1">
              Update category information and SEO details.
            </p>
          </div>

          <Link
            href="/admin/categories"
            className="px-4 py-2.5 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-100"
          >
            ← Back to Categories
          </Link>
        </div>

        {/* Messages */}
        {error && (
          <div className="mb-5 p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
            {error}
          </div>
        )}

        {success && (
          <div className="mb-5 p-4 bg-green-50 border border-green-200 text-green-700 rounded-lg text-sm">
            {success}
          </div>
        )}

        {/* Stats */}
        <div className="bg-white rounded-xl border border-gray-200 p-5 mb-6">
          <p className="text-sm text-gray-500">Products assigned</p>
          <p className="text-2xl font-bold text-gray-900 mt-1">
            {productCount}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">

          {/* Basic Details */}
          <section className="bg-white rounded-xl border border-gray-200 p-5 md:p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-5">
              Basic Information
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

              <div>
                <label className={labelClass}>
                  Category Name *
                </label>
                <input
                  required
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  className={inputClass}
                  placeholder="Enter category name"
                />
              </div>

              <div>
                <label className={labelClass}>Slug *</label>
                <input
                  required
                  name="slug"
                  value={form.slug}
                  onChange={handleChange}
                  className={inputClass}
                  placeholder="category-slug"
                />
              </div>

              <div>
                <label className={labelClass}>
                  Parent Category
                </label>
                <select
                  name="parentCategory"
                  value={form.parentCategory}
                  onChange={handleChange}
                  className={inputClass}
                >
                  <option value="">Main Category (No Parent)</option>

                  {categories
                    .filter((category) => category._id !== id)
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

              <div>
                <label className={labelClass}>Sort Order</label>
                <input
                  type="number"
                  name="sortOrder"
                  value={form.sortOrder}
                  onChange={handleChange}
                  className={inputClass}
                />
              </div>

              <div className="md:col-span-2 flex items-center gap-3">
                <input
                  type="checkbox"
                  id="isActive"
                  name="isActive"
                  checked={form.isActive}
                  onChange={handleChange}
                  className="w-4 h-4 accent-blue-600"
                />
                <label
                  htmlFor="isActive"
                  className="text-sm font-medium text-gray-700"
                >
                  Active Category
                </label>
              </div>
            </div>
          </section>

          {/* SEO */}
          <section className="bg-white rounded-xl border border-gray-200 p-5 md:p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-5">
              SEO Information
            </h2>

            <div className="space-y-5">

              <div>
                <label className={labelClass}>H1 Heading</label>
                <input
                  name="h1Heading"
                  value={form.h1Heading}
                  onChange={handleChange}
                  className={inputClass}
                  placeholder="Enter H1 heading"
                />
              </div>

              <div>
                <label className={labelClass}>Meta Title</label>
                <input
                  name="metaTitle"
                  value={form.metaTitle}
                  onChange={handleChange}
                  className={inputClass}
                  placeholder="Enter meta title"
                />
              </div>

              <div>
                <label className={labelClass}>Meta Description</label>
                <textarea
                  name="metaDescription"
                  value={form.metaDescription}
                  onChange={handleChange}
                  rows={3}
                  className={inputClass}
                  placeholder="Enter meta description"
                />
              </div>
            </div>
          </section>

          {/* Descriptions */}
          <section className="bg-white rounded-xl border border-gray-200 p-5 md:p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-5">
              Category Content
            </h2>

            <div className="space-y-5">

              <div>
                <label className={labelClass}>
                  Short Description
                </label>
                <textarea
                  name="shortDescription"
                  value={form.shortDescription}
                  onChange={handleChange}
                  rows={3}
                  className={inputClass}
                  placeholder="Enter short description"
                />
              </div>

              <div>
                <label className={labelClass}>
                  Description
                </label>
                <textarea
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  rows={4}
                  className={inputClass}
                  placeholder="Enter description"
                />
              </div>

              <div>
                <label className={labelClass}>
                  Long Description
                </label>
                <textarea
                  name="longDescription"
                  value={form.longDescription}
                  onChange={handleChange}
                  rows={6}
                  className={inputClass}
                  placeholder="Enter long description"
                />
              </div>
            </div>
          </section>

          {/* Image */}
          <section className="bg-white rounded-xl border border-gray-200 p-5 md:p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-5">
              Image & Icon
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

              <div>
                <label className={labelClass}>Image URL</label>
                <input
                  name="image"
                  value={form.image}
                  onChange={handleChange}
                  className={inputClass}
                  placeholder="https://example.com/image.jpg"
                />
              </div>

              <div>
                <label className={labelClass}>Image Alt Text</label>
                <input
                  name="imageAlt"
                  value={form.imageAlt}
                  onChange={handleChange}
                  className={inputClass}
                  placeholder="Enter image alt text"
                />
              </div>

              <div>
                <label className={labelClass}>Icon</label>
                <input
                  name="icon"
                  value={form.icon}
                  onChange={handleChange}
                  className={inputClass}
                  placeholder="Enter icon name or URL"
                />
              </div>
            </div>
          </section>

          {/* FAQs */}
          <section className="bg-white rounded-xl border border-gray-200 p-5 md:p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-2">
              Category FAQs
            </h2>

            <p className="text-sm text-gray-500 mb-4">
              FAQs ko JSON array format mein edit karein. Existing FAQ
              structure preserve rahega.
            </p>

            <textarea
              name="faqs"
              value={form.faqs}
              onChange={handleChange}
              rows={10}
              spellCheck={false}
              className={`${inputClass} font-mono text-sm`}
              placeholder='[{"question":"Question","answer":"Answer"}]'
            />
          </section>

          {/* Submit */}
          <div className="flex flex-col sm:flex-row justify-end gap-3 pb-8">

            <Link
              href="/admin/categories"
              className="px-6 py-3 text-center border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-100"
            >
              Cancel
            </Link>

            <button
              type="submit"
              disabled={saving}
              className="px-7 py-3 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {saving ? "Updating..." : "Update Category"}
            </button>

          </div>
        </form>
      </div>
    </div>
  );
}
