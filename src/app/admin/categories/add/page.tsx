
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api"
).replace(/\/+$/, "");

type FAQ = {
  question: string;
  answer: string;
  isVisible: boolean;
  sortOrder: number;
};

type CategoryOption = {
  _id: string;
  name: string;
  children?: CategoryOption[];
  subcategories?: CategoryOption[];
};

type CategoryForm = {
  name: string;
  parentCategory: string;
  slug: string;
  h1Heading: string;
  metaTitle: string;
  metaDescription: string;
  shortDescription: string;
  longDescription: string;
  image: string;
  imageAlt: string;
  isActive: boolean;
  faqs: FAQ[];
};

const initialForm: CategoryForm = {
  name: "",
  parentCategory: "",
  slug: "",
  h1Heading: "",
  metaTitle: "",
  metaDescription: "",
  shortDescription: "",
  longDescription: "",
  image: "",
  imageAlt: "",
  isActive: true,
  faqs: [],
};

function getToken() {
  if (typeof window === "undefined") return "";
  return localStorage.getItem("advixio_admin_token") || localStorage.getItem("advixio_token") || "";
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function countWords(value: string) {
  return value.trim() ? value.trim().split(/\s+/).length : 0;
}

function getCategoryChildren(category: CategoryOption) {
  return category.children || category.subcategories || [];
}

function flattenCategories(
  categories: CategoryOption[],
  level = 0
): { _id: string; name: string; level: number }[] {
  return categories.flatMap((category) => [
    {
      _id: category._id,
      name: category.name,
      level,
    },
    ...flattenCategories(getCategoryChildren(category), level + 1),
  ]);
}

export default function AddCategoryPage() {
  const router = useRouter();

  const [form, setForm] = useState<CategoryForm>(initialForm);
  const [categories, setCategories] = useState<CategoryOption[]>([]);

  const [loadingCategories, setLoadingCategories] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);

  const [faqQuestion, setFaqQuestion] = useState("");
  const [faqAnswer, setFaqAnswer] = useState("");

  const [imageError, setImageError] = useState(false);

  const isSubcategory = Boolean(form.parentCategory);

  const wordCount = useMemo(
    () => countWords(form.longDescription),
    [form.longDescription]
  );

  const flatCategories = useMemo(
    () => flattenCategories(categories),
    [categories]
  );

  // ==========================================
  // FETCH EXISTING ADMIN CATEGORIES
  // ==========================================

  const fetchCategories = useCallback(async () => {
    const token = getToken();

    if (!token) {
      router.replace("/login");
      return;
    }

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
        router.replace("/login");
        return;
      }

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to fetch existing categories"
        );
      }

      const list = Array.isArray(result.data)
        ? result.data
        : Array.isArray(result.categories)
          ? result.categories
          : [];

      setCategories(list);
    } catch (err) {
      console.error("Category fetch error:", err);
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load parent categories"
      );
    } finally {
      setLoadingCategories(false);
    }
  }, [router]);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  // ==========================================
  // HANDLE INPUT CHANGES
  // ==========================================

  const updateField = <K extends keyof CategoryForm>(
    field: K,
    value: CategoryForm[K]
  ) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const handleNameChange = (value: string) => {
    setForm((previous) => ({
      ...previous,
      name: value,
      ...(!slugManuallyEdited
        ? { slug: slugify(value) }
        : {}),
    }));
  };

  const handleSlugChange = (value: string) => {
    setSlugManuallyEdited(true);
    updateField("slug", slugify(value));
  };

  // ==========================================
  // FAQ MANAGEMENT
  // ==========================================

  const addFAQ = () => {
    setError("");
    setSuccess("");

    const question = faqQuestion.trim();
    const answer = faqAnswer.trim();

    if (!question || !answer) {
      setError("Please enter both FAQ question and answer.");
      return;
    }

    const duplicate = form.faqs.some(
      (faq) =>
        faq.question.trim().toLowerCase() === question.toLowerCase()
    );

    if (duplicate) {
      setError("This FAQ question has already been added.");
      return;
    }

    const newFAQ: FAQ = {
      question,
      answer,
      isVisible: true,
      sortOrder: form.faqs.length,
    };

    updateField("faqs", [...form.faqs, newFAQ]);

    setFaqQuestion("");
    setFaqAnswer("");
  };

  const removeFAQ = (index: number) => {
    const updatedFAQs = form.faqs
      .filter((_, i) => i !== index)
      .map((faq, i) => ({
        ...faq,
        sortOrder: i,
      }));

    updateField("faqs", updatedFAQs);
  };

  const toggleFAQVisibility = (index: number) => {
    const updatedFAQs = form.faqs.map((faq, i) =>
      i === index
        ? { ...faq, isVisible: !faq.isVisible }
        : faq
    );

    updateField("faqs", updatedFAQs);
  };

  const moveFAQ = (index: number, direction: "up" | "down") => {
    const newIndex = direction === "up" ? index - 1 : index + 1;

    if (newIndex < 0 || newIndex >= form.faqs.length) return;

    const updatedFAQs = [...form.faqs];

    [updatedFAQs[index], updatedFAQs[newIndex]] = [
      updatedFAQs[newIndex],
      updatedFAQs[index],
    ];

    updateField(
      "faqs",
      updatedFAQs.map((faq, i) => ({
        ...faq,
        sortOrder: i,
      }))
    );
  };

  // ==========================================
  // FORM VALIDATION
  // ==========================================

  const validateForm = () => {
    if (!form.name.trim()) {
      return "Category name is required.";
    }

    if (!form.slug.trim()) {
      return "Category slug is required.";
    }

    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(form.slug)) {
      return "Slug must contain lowercase letters, numbers and hyphens only.";
    }

    if (!form.h1Heading.trim()) {
      return "H1 heading is required.";
    }

    if (!form.metaTitle.trim()) {
      return "Meta title is required.";
    }

    if (!form.metaDescription.trim()) {
      return "Meta description is required.";
    }

    if (!form.shortDescription.trim()) {
      return "Short description is required.";
    }

    if (!form.longDescription.trim()) {
      return "Long description is required.";
    }

    if (form.image && !/^https?:\/\/.+/i.test(form.image)) {
      return "Please enter a valid HTTP or HTTPS image URL.";
    }

    if (form.image && !form.imageAlt.trim()) {
      return "Please enter image alt text.";
    }

    return "";
  };

  // ==========================================
  // CREATE CATEGORY
  // ==========================================

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    const validationError = validateForm();

    if (validationError) {
      setError(validationError);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    const token = getToken();

    if (!token) {
      router.replace("/login");
      return;
    }

    const payload = {
      name: form.name.trim(),
      parentCategory: form.parentCategory || null,
      slug: form.slug.trim(),
      h1Heading: form.h1Heading.trim(),
      metaTitle: form.metaTitle.trim(),
      metaDescription: form.metaDescription.trim(),
      shortDescription: form.shortDescription.trim(),
      description: form.longDescription.trim(),
      longDescription: form.longDescription.trim(),
      image: form.image.trim(),
      imageAlt: form.imageAlt.trim(),
      isActive: form.isActive,
      faqs: form.faqs.map((faq, index) => ({
        question: faq.question.trim(),
        answer: faq.answer.trim(),
        isVisible: faq.isVisible,
        sortOrder: index,
      })),
    };

    setSaving(true);

    try {
      const response = await fetch(`${API_URL}/admin/categories`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const result = await response.json();

      if (response.status === 401 || response.status === 403) {
        localStorage.removeItem("advixio_admin_token");
        localStorage.removeItem("advixio_admin");
        router.replace("/login");
        return;
      }

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Category creation failed");
      }

      setSuccess("Category created successfully!");

      setTimeout(() => {
        router.push("/admin/categories");
        router.refresh();
      }, 1000);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to create category"
      );

      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      setSaving(false);
    }
  };

  // ==========================================
  // UI
  // ==========================================

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="mx-auto max-w-[1200px] px-4 py-7 sm:px-7 lg:px-9">

        {/* HEADER */}

        <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <Link
              href="/admin/categories"
              className="mb-3 inline-flex items-center gap-2 text-xs font-semibold text-indigo-600 hover:text-indigo-800"
            >
              ← Back to Categories
            </Link>

            <p className="mb-2 text-xs font-bold uppercase tracking-[2px] text-indigo-600">
              Category Management
            </p>

            <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
              Add New Category
            </h1>

            <p className="mt-2 text-sm text-slate-500">
              Create a new category or subcategory with SEO details.
            </p>
          </div>

          <div className="flex items-center gap-2 rounded-xl border border-indigo-100 bg-indigo-50 px-4 py-3 text-xs font-semibold text-indigo-700">
            <span>●</span>
            Admin Category
          </div>
        </div>

        {/* ALERTS */}

        {error && (
          <div className="mb-6 flex items-start justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            <span>{error}</span>
            <button
              type="button"
              onClick={() => setError("")}
              className="font-bold"
            >
              ×
            </button>
          </div>
        )}

        {success && (
          <div className="mb-6 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700">
            ✓ {success}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">

          {/* BASIC DETAILS */}

          <Section
            number="01"
            title="Basic Information"
            description="Enter category name and choose its parent category."
          >
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">

              <Field label="Category Name" required>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => handleNameChange(e.target.value)}
                  placeholder="e.g. Industrial Machinery"
                  className="input-style"
                  maxLength={100}
                />
              </Field>

              <Field label="Category Type">
                <select
                  value={form.parentCategory}
                  onChange={(e) =>
                    updateField("parentCategory", e.target.value)
                  }
                  disabled={loadingCategories}
                  className="input-style"
                >
                  <option value="">Main Category</option>

                  {flatCategories.map((category) => (
                    <option key={category._id} value={category._id}>
                      {"— ".repeat(category.level)}
                      {category.name}
                    </option>
                  ))}
                </select>

                <p className="mt-1 text-xs text-slate-400">
                  Select a parent to create a subcategory.
                </p>
              </Field>

              <Field label="URL Slug" required>
                <input
                  type="text"
                  value={form.slug}
                  onChange={(e) => handleSlugChange(e.target.value)}
                  placeholder="industrial-machinery"
                  className="input-style"
                />

                <p className="mt-1 break-all text-xs text-slate-400">
                  URL: /categories/{form.slug || "category-slug"}
                </p>
              </Field>

              <Field label="H1 Heading" required>
                <input
                  type="text"
                  value={form.h1Heading}
                  onChange={(e) =>
                    updateField("h1Heading", e.target.value)
                  }
                  placeholder="Industrial Machinery Manufacturers & Suppliers"
                  className="input-style"
                  maxLength={200}
                />
              </Field>

            </div>

            <div className="mt-5 rounded-xl border border-indigo-100 bg-indigo-50 p-4">
              <p className="text-sm font-bold text-indigo-800">
                {isSubcategory ? "Subcategory selected" : "Main category"}
              </p>

              <p className="mt-1 text-xs leading-5 text-indigo-700">
                {isSubcategory
                  ? "This category will be created under the selected parent category."
                  : "This category will be created as a main category."}
              </p>
            </div>
          </Section>

          {/* SEO DETAILS */}

          <Section
            number="02"
            title="SEO Information"
            description="Add search engine optimized title and descriptions."
          >
            <div className="space-y-5">

              <Field label="Meta Title" required>
                <input
                  type="text"
                  value={form.metaTitle}
                  onChange={(e) =>
                    updateField("metaTitle", e.target.value)
                  }
                  placeholder="Buy Industrial Machinery from Verified Manufacturers"
                  className="input-style"
                  maxLength={70}
                />

                <Counter value={form.metaTitle.length} max={60} />
              </Field>

              <Field label="Meta Description" required>
                <textarea
                  value={form.metaDescription}
                  onChange={(e) =>
                    updateField("metaDescription", e.target.value)
                  }
                  placeholder="Discover industrial machinery manufacturers, suppliers and products..."
                  rows={3}
                  maxLength={200}
                  className="input-style resize-y"
                />

                <Counter value={form.metaDescription.length} max={160} />
              </Field>

              <Field label="Short Description" required>
                <textarea
                  value={form.shortDescription}
                  onChange={(e) =>
                    updateField("shortDescription", e.target.value)
                  }
                  placeholder="Write a short introduction about this category..."
                  rows={3}
                  maxLength={500}
                  className="input-style resize-y"
                />
              </Field>

              <Field label="Long Description" required>
                <textarea
                  value={form.longDescription}
                  onChange={(e) =>
                    updateField("longDescription", e.target.value)
                  }
                  placeholder="Write detailed SEO content for this category (recommended 500–800 words)..."
                  rows={12}
                  className="input-style resize-y leading-7"
                />

                <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs text-slate-400">
                    Recommended content: 500–800 words
                  </span>

                  <span
                    className={`text-xs font-bold ${
                      wordCount >= 500 && wordCount <= 800
                        ? "text-emerald-600"
                        : "text-amber-600"
                    }`}
                  >
                    {wordCount} words
                  </span>
                </div>

                <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full transition-all ${
                      wordCount >= 500 && wordCount <= 800
                        ? "bg-emerald-500"
                        : "bg-amber-400"
                    }`}
                    style={{
                      width: `${Math.min((wordCount / 800) * 100, 100)}%`,
                    }}
                  />
                </div>
              </Field>

            </div>
          </Section>

          {/* BANNER IMAGE */}

          <Section
            number="03"
            title="Category Banner Image"
            description="Add an image URL and accessible image alt text."
          >
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">

              <Field label="Banner Image URL">
                <input
                  type="url"
                  value={form.image}
                  onChange={(e) => {
                    updateField("image", e.target.value);
                    setImageError(false);
                  }}
                  placeholder="https://example.com/category-banner.jpg"
                  className="input-style"
                />

                <p className="mt-1 text-xs text-slate-400">
                  Paste a hosted image URL.
                </p>
              </Field>

              <Field label="Image Alt Text">
                <input
                  type="text"
                  value={form.imageAlt}
                  onChange={(e) =>
                    updateField("imageAlt", e.target.value)
                  }
                  placeholder="Industrial machinery products"
                  className="input-style"
                />
              </Field>

            </div>

            {form.image && (
              <div className="mt-5 overflow-hidden rounded-xl border border-slate-200 bg-slate-50 p-3">
                <p className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">
                  Image Preview
                </p>

                {!imageError ? (
                  <img
                    src={form.image}
                    alt={form.imageAlt || "Category preview"}
                    onError={() => setImageError(true)}
                    className="h-52 w-full rounded-lg object-contain"
                  />
                ) : (
                  <div className="flex h-40 items-center justify-center text-sm text-rose-500">
                    Unable to load image. Please check the URL.
                  </div>
                )}
              </div>
            )}
          </Section>

          {/* FAQ SECTION */}

          <Section
            number="04"
            title="Frequently Asked Questions"
            description="Add FAQs to improve category information and SEO."
          >
            <div className="mb-5 rounded-xl border border-indigo-100 bg-indigo-50 p-4">
              <p className="text-sm font-bold text-indigo-800">
                Recommended: 5–10 FAQs
              </p>
              <p className="mt-1 text-xs leading-5 text-indigo-700">
                Add useful questions and detailed answers. You can control
                visibility and order before saving the category.
              </p>
            </div>

            {/* FAQ INPUT */}

            <div className="space-y-4 rounded-xl border border-slate-200 bg-slate-50 p-4">

              <Field label="FAQ Question">
                <input
                  type="text"
                  value={faqQuestion}
                  onChange={(e) => setFaqQuestion(e.target.value)}
                  placeholder="What is industrial machinery?"
                  className="input-style"
                />
              </Field>

              <Field label="FAQ Answer">
                <textarea
                  value={faqAnswer}
                  onChange={(e) => setFaqAnswer(e.target.value)}
                  placeholder="Enter a detailed answer..."
                  rows={4}
                  className="input-style resize-y"
                />
              </Field>

              <button
                type="button"
                onClick={addFAQ}
                className="rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-indigo-700"
              >
                + Add FAQ
              </button>

            </div>

            {/* FAQ LIST */}

            {form.faqs.length > 0 && (
              <div className="mt-6 space-y-3">

                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-800">
                    Added FAQs
                  </h3>

                  <span className="rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-700">
                    {form.faqs.length} FAQs
                  </span>
                </div>

                {form.faqs.map((faq, index) => (
                  <div
                    key={`${faq.question}-${index}`}
                    className="rounded-xl border border-slate-200 bg-white p-4"
                  >
                    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">

                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold text-indigo-600">
                          FAQ {index + 1}
                        </p>

                        <p className="mt-2 text-sm font-bold text-slate-800">
                          {faq.question}
                        </p>

                        <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-500">
                          {faq.answer}
                        </p>

                        <span
                          className={`mt-3 inline-flex rounded-full px-3 py-1 text-[10px] font-bold ${
                            faq.isVisible
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-slate-100 text-slate-500"
                          }`}
                        >
                          {faq.isVisible ? "Visible" : "Hidden"}
                        </span>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <button
                          type="button"
                          onClick={() => moveFAQ(index, "up")}
                          disabled={index === 0}
                          title="Move up"
                          className="h-9 w-9 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-30"
                        >
                          ↑
                        </button>

                        <button
                          type="button"
                          onClick={() => moveFAQ(index, "down")}
                          disabled={index === form.faqs.length - 1}
                          title="Move down"
                          className="h-9 w-9 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-30"
                        >
                          ↓
                        </button>

                        <button
                          type="button"
                          onClick={() => toggleFAQVisibility(index)}
                          title="Toggle visibility"
                          className="h-9 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                        >
                          {faq.isVisible ? "Hide" : "Show"}
                        </button>

                        <button
                          type="button"
                          onClick={() => removeFAQ(index)}
                          title="Remove FAQ"
                          className="h-9 w-9 rounded-lg border border-rose-100 text-rose-500 hover:bg-rose-50"
                        >
                          ×
                        </button>
                      </div>

                    </div>
                  </div>
                ))}

              </div>
            )}

            {form.faqs.length === 0 && (
              <div className="mt-5 rounded-xl border border-dashed border-slate-300 p-8 text-center">
                <div className="text-3xl text-slate-300">?</div>
                <p className="mt-2 text-sm font-semibold text-slate-600">
                  No FAQs added yet
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Add questions and answers using the form above.
                </p>
              </div>
            )}
          </Section>

          {/* PUBLISH SETTINGS */}

          <Section
            number="05"
            title="Publishing Settings"
            description="Control whether this category is active."
          >
            <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center">

              <div>
                <p className="text-sm font-bold text-slate-800">
                  Category Status
                </p>

                <p className="mt-1 text-xs text-slate-500">
                  {form.isActive
                    ? "This category will be created as active."
                    : "This category will be created as inactive."}
                </p>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={form.isActive}
                onClick={() =>
                  updateField("isActive", !form.isActive)
                }
                className={`relative h-8 w-16 shrink-0 rounded-full transition ${
                  form.isActive ? "bg-emerald-500" : "bg-slate-300"
                }`}
              >
                <span
                  className={`absolute top-1 h-6 w-6 rounded-full bg-white shadow transition-all ${
                    form.isActive ? "left-9" : "left-1"
                  }`}
                />
              </button>

            </div>
          </Section>

          {/* BOTTOM ACTIONS */}

          <div className="sticky bottom-0 z-20 flex flex-col justify-between gap-3 border-t border-slate-200 bg-white/95 py-4 backdrop-blur sm:flex-row sm:items-center">

            <Link
              href="/admin/categories"
              className="rounded-xl border border-slate-200 px-6 py-3 text-center text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
            >
              Cancel
            </Link>

            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-indigo-600 px-8 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-600/20 transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving
                ? "Creating Category..."
                : "✓ Create Category"}
            </button>

          </div>

        </form>

        <footer className="mt-6 pb-5 text-xs text-slate-400">
          © {new Date().getFullYear()} Advixio360 Admin Panel
        </footer>
      </div>

      {/* INPUT STYLES */}

      <style jsx global>{`
        .input-style {
          width: 100%;
          border: 1px solid #e2e8f0;
          border-radius: 12px;
          background: #ffffff;
          padding: 12px 14px;
          font-size: 13px;
          color: #1e293b;
          outline: none;
          transition: all 0.2s;
        }

        .input-style::placeholder {
          color: #94a3b8;
        }

        .input-style:focus {
          border-color: #818cf8;
          box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.1);
        }

        .input-style:disabled {
          background: #f8fafc;
          cursor: not-allowed;
        }
      `}</style>
    </div>
  );
}

// ==========================================
// REUSABLE SECTION
// ==========================================

function Section({
  number,
  title,
  description,
  children,
}: {
  number: string;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

      <div className="flex items-start gap-4 border-b border-slate-100 p-5 sm:p-6">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-sm font-extrabold text-indigo-600">
          {number}
        </div>

        <div>
          <h2 className="text-base font-bold text-slate-900">
            {title}
          </h2>

          <p className="mt-1 text-xs text-slate-500">
            {description}
          </p>
        </div>
      </div>

      <div className="p-5 sm:p-6">
        {children}
      </div>

    </section>
  );
}

// ==========================================
// REUSABLE FIELD
// ==========================================

function Field({
  label,
  required,
  children,
}: {
  label: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="min-w-0">
      <label className="mb-2 block text-xs font-bold text-slate-700">
        {label}

        {required && (
          <span className="ml-1 text-rose-500">*</span>
        )}
      </label>

      {children}
    </div>
  );
}

// ==========================================
// CHARACTER COUNTER
// ==========================================

function Counter({
  value,
  max,
}: {
  value: number;
  max: number;
}) {
  return (
    <div className="mt-1 flex justify-end">
      <span
        className={`text-[11px] font-semibold ${
          value > max ? "text-amber-600" : "text-slate-400"
        }`}
      >
        {value}/{max} characters
      </span>
    </div>
  );
}
