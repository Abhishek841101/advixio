
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api"
).replace(/\/+$/, "");

type FAQ = {
  _id?: string;
  question: string;
  answer: string;
  isVisible: boolean;
  sortOrder: number;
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
  faqs?: FAQ[];
  productCount?: number;

  // Added for TypeScript
  createdAt?: string;
  updatedAt?: string;
};

type CategoryOption = {
  _id: string;
  name: string;
  children?: CategoryOption[];
  subcategories?: CategoryOption[];
};

type FormState = {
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

function getChildren(category: CategoryOption) {
  return category.children || category.subcategories || [];
}

function flattenCategories(
  items: CategoryOption[],
  level = 0
): { _id: string; name: string; level: number }[] {
  return items.flatMap((item) => [
    {
      _id: item._id,
      name: item.name,
      level,
    },
    ...flattenCategories(getChildren(item), level + 1),
  ]);
}

function getParentId(
  parent?: string | { _id: string; name: string } | null
) {
  if (!parent) return "";
  return typeof parent === "string" ? parent : parent._id;
}

export default function EditCategoryPage() {
  const params = useParams();
  const router = useRouter();

  const categoryId = params.id as string;

  const [category, setCategory] = useState<Category | null>(null);
  const [categories, setCategories] = useState<CategoryOption[]>([]);

  const [form, setForm] = useState<FormState>({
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
  });

  const [faqs, setFaqs] = useState<FAQ[]>([]);
  const [faqQuestion, setFaqQuestion] = useState("");
  const [faqAnswer, setFaqAnswer] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(true);
  const [imageError, setImageError] = useState(false);

  const flatCategories = useMemo(
    () => flattenCategories(categories),
    [categories]
  );

  const wordCount = useMemo(
    () => countWords(form.longDescription),
    [form.longDescription]
  );

  const updateField = <K extends keyof FormState>(
    field: K,
    value: FormState[K]
  ) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  // ==========================================
  // LOAD CATEGORY AND PARENT CATEGORIES
  // ==========================================

  const fetchData = useCallback(async () => {
    const token = getToken();

    if (!token) {
      router.replace("/login");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const [categoryResponse, categoriesResponse] = await Promise.all([
        fetch(`${API_URL}/admin/categories/${categoryId}`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          cache: "no-store",
        }),
        fetch(`${API_URL}/admin/categories`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          cache: "no-store",
        }),
      ]);

      if (
        categoryResponse.status === 401 ||
        categoryResponse.status === 403 ||
        categoriesResponse.status === 401 ||
        categoriesResponse.status === 403
      ) {
        localStorage.removeItem("advixio_admin_token");
        localStorage.removeItem("advixio_admin");
        router.replace("/login");
        return;
      }

      const categoryResult = await categoryResponse.json();
      const categoriesResult = await categoriesResponse.json();

      if (!categoryResponse.ok || !categoryResult.success) {
        throw new Error(
          categoryResult.message || "Unable to load category"
        );
      }

      if (!categoriesResponse.ok || !categoriesResult.success) {
        throw new Error(
          categoriesResult.message || "Unable to load parent categories"
        );
      }

      const currentCategory: Category =
        categoryResult.data?.category || categoryResult.data;

      if (!currentCategory?._id) {
        throw new Error("Invalid category response from server");
      }

      const categoryList = Array.isArray(categoriesResult.data)
        ? categoriesResult.data
        : [];

      setCategory(currentCategory);
      setCategories(categoryList);

      setForm({
        name: currentCategory.name || "",
        parentCategory: getParentId(currentCategory.parentCategory),
        slug: currentCategory.slug || "",
        h1Heading: currentCategory.h1Heading || "",
        metaTitle: currentCategory.metaTitle || "",
        metaDescription: currentCategory.metaDescription || "",
        shortDescription: currentCategory.shortDescription || "",
        longDescription:
          currentCategory.longDescription ||
          currentCategory.description ||
          "",
        image: currentCategory.image || "",
        imageAlt: currentCategory.imageAlt || "",
        isActive: currentCategory.isActive ?? true,
      });

      setFaqs(
        (currentCategory.faqs || [])
          .map((faq, index) => ({
            ...faq,
            isVisible: faq.isVisible ?? true,
            sortOrder: faq.sortOrder ?? index,
          }))
          .sort((a, b) => a.sortOrder - b.sortOrder)
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load category"
      );
    } finally {
      setLoading(false);
    }
  }, [categoryId, router]);

  useEffect(() => {
    if (categoryId) fetchData();
  }, [categoryId, fetchData]);

  // ==========================================
  // NAME AND SLUG
  // ==========================================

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
  // FAQ OPERATIONS
  // ==========================================

  const addFAQ = () => {
    setError("");
    const question = faqQuestion.trim();
    const answer = faqAnswer.trim();

    if (!question || !answer) {
      setError("Please enter both FAQ question and answer.");
      return;
    }

    const duplicate = faqs.some(
      (faq) =>
        faq.question.trim().toLowerCase() === question.toLowerCase()
    );

    if (duplicate) {
      setError("This FAQ question already exists.");
      return;
    }

    setFaqs((previous) => [
      ...previous,
      {
        question,
        answer,
        isVisible: true,
        sortOrder: previous.length,
      },
    ]);

    setFaqQuestion("");
    setFaqAnswer("");
  };

  const updateFAQ = (
    index: number,
    field: "question" | "answer",
    value: string
  ) => {
    setFaqs((previous) =>
      previous.map((faq, i) =>
        i === index ? { ...faq, [field]: value } : faq
      )
    );
  };

  const removeFAQ = (index: number) => {
    setFaqs((previous) =>
      previous
        .filter((_, i) => i !== index)
        .map((faq, i) => ({
          ...faq,
          sortOrder: i,
        }))
    );
  };

  const toggleFAQ = (index: number) => {
    setFaqs((previous) =>
      previous.map((faq, i) =>
        i === index
          ? { ...faq, isVisible: !faq.isVisible }
          : faq
      )
    );
  };

  const moveFAQ = (index: number, direction: "up" | "down") => {
    const newIndex = direction === "up" ? index - 1 : index + 1;

    if (newIndex < 0 || newIndex >= faqs.length) return;

    const updated = [...faqs];

    [updated[index], updated[newIndex]] = [
      updated[newIndex],
      updated[index],
    ];

    setFaqs(
      updated.map((faq, i) => ({
        ...faq,
        sortOrder: i,
      }))
    );
  };

  // ==========================================
  // VALIDATION
  // ==========================================

  const validate = () => {
    if (!form.name.trim()) return "Category name is required.";

    if (!form.slug.trim()) return "Category slug is required.";

    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(form.slug)) {
      return "Invalid slug format.";
    }

    if (!form.h1Heading.trim()) return "H1 heading is required.";
    if (!form.metaTitle.trim()) return "Meta title is required.";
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
      return "Please enter a valid image URL.";
    }

    if (form.image && !form.imageAlt.trim()) {
      return "Image alt text is required.";
    }

    const questions = faqs.map((faq) =>
      faq.question.trim().toLowerCase()
    );

    if (new Set(questions).size !== questions.length) {
      return "Duplicate FAQ questions are not allowed.";
    }

    if (
      flatCategories.some(
        (item) =>
          item._id === form.parentCategory &&
          item._id === categoryId
      )
    ) {
      return "A category cannot be its own parent.";
    }

    return "";
  };

  // ==========================================
  // SAVE CATEGORY
  // ==========================================

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    const validationError = validate();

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
      faqs: faqs.map((faq, index) => ({
        ...(faq._id ? { _id: faq._id } : {}),
        question: faq.question.trim(),
        answer: faq.answer.trim(),
        isVisible: faq.isVisible,
        sortOrder: index,
      })),
    };

    setSaving(true);

    try {
      const response = await fetch(
        `${API_URL}/admin/categories/${categoryId}`,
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

      if (response.status === 401 || response.status === 403) {
        localStorage.removeItem("advixio_admin_token");
        localStorage.removeItem("advixio_admin");
        router.replace("/login");
        return;
      }

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Category update failed");
      }

      setSuccess("Category updated successfully!");

      setTimeout(() => {
        router.push("/admin/categories");
        router.refresh();
      }, 1000);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to update category"
      );
      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      setSaving(false);
    }
  };

  // ==========================================
  // LOADING STATE
  // ==========================================

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-indigo-100 border-t-indigo-600" />
          <p className="mt-4 text-sm text-slate-500">
            Loading category details...
          </p>
        </div>
      </div>
    );
  }

  if (!category) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <h2 className="text-xl font-bold text-slate-900">
            Category not found
          </h2>
          <p className="mt-2 text-sm text-slate-500">{error}</p>
          <Link
            href="/admin/categories"
            className="mt-5 inline-flex rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white"
          >
            Back to Categories
          </Link>
        </div>
      </div>
    );
  }

  // ==========================================
  // MAIN UI
  // ==========================================

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="mx-auto max-w-[1200px] px-4 py-7 sm:px-7 lg:px-9">

        {/* HEADER */}

        <div className="mb-7">
          <Link
            href="/admin/categories"
            className="mb-3 inline-flex text-xs font-semibold text-indigo-600 hover:text-indigo-800"
          >
            ← Back to Categories
          </Link>

          <p className="mb-2 text-xs font-bold uppercase tracking-[2px] text-indigo-600">
            Category Management
          </p>

          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
                Edit Category
              </h1>
              <p className="mt-2 text-sm text-slate-500">
                Update category, SEO details and FAQs.
              </p>
            </div>

            <span
              className={`w-fit rounded-full px-4 py-2 text-xs font-bold ${
                form.isActive
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-slate-100 text-slate-600"
              }`}
            >
              {form.isActive ? "● Active" : "● Inactive"}
            </span>
          </div>
        </div>

        {error && (
          <div className="mb-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        )}

        {success && (
          <div className="mb-6 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
            ✓ {success}
          </div>
        )}

        {/* CATEGORY INFO */}

        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <InfoCard
            title="Category"
            value={category.name}
            icon="▦"
          />
          <InfoCard
            title="Products"
            value={String(category.productCount ?? 0)}
            icon="▣"
          />
          <InfoCard
            title="Created"
            value={
              category.createdAt
                ? new Date(category.createdAt).toLocaleDateString("en-IN")
                : "—"
            }
            icon="◷"
          />
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">

          {/* BASIC INFORMATION */}

          <Section
            title="Basic Information"
            description="Edit the category name, parent and URL."
          >
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <Field label="Category Name" required>
                <input
                  value={form.name}
                  onChange={(e) => handleNameChange(e.target.value)}
                  className="input-style"
                  maxLength={100}
                  required
                />
              </Field>

              <Field label="Parent Category">
                <select
                  value={form.parentCategory}
                  onChange={(e) =>
                    updateField("parentCategory", e.target.value)
                  }
                  className="input-style"
                >
                  <option value="">Main Category</option>

                  {flatCategories
                    .filter((item) => item._id !== categoryId)
                    .map((item) => (
                      <option key={item._id} value={item._id}>
                        {"— ".repeat(item.level)}
                        {item.name}
                      </option>
                    ))}
                </select>
              </Field>

              <Field label="URL Slug" required>
                <input
                  value={form.slug}
                  onChange={(e) => handleSlugChange(e.target.value)}
                  className="input-style"
                  required
                />
                <p className="mt-1 break-all text-xs text-slate-400">
                  /categories/{form.slug}
                </p>
              </Field>

              <Field label="H1 Heading" required>
                <input
                  value={form.h1Heading}
                  onChange={(e) =>
                    updateField("h1Heading", e.target.value)
                  }
                  className="input-style"
                  required
                />
              </Field>
            </div>
          </Section>

          {/* SEO INFORMATION */}

          <Section
            title="SEO Information"
            description="Edit search engine metadata and category descriptions."
          >
            <div className="space-y-5">
              <Field label="Meta Title" required>
                <input
                  value={form.metaTitle}
                  onChange={(e) =>
                    updateField("metaTitle", e.target.value)
                  }
                  className="input-style"
                  maxLength={200}
                  required
                />
                <Counter value={form.metaTitle.length} max={60} />
              </Field>

              <Field label="Meta Description" required>
                <textarea
                  value={form.metaDescription}
                  onChange={(e) =>
                    updateField("metaDescription", e.target.value)
                  }
                  rows={3}
                  className="input-style resize-y"
                  maxLength={300}
                  required
                />
                <Counter value={form.metaDescription.length} max={160} />
              </Field>

              <Field label="Short Description" required>
                <textarea
                  value={form.shortDescription}
                  onChange={(e) =>
                    updateField("shortDescription", e.target.value)
                  }
                  rows={3}
                  className="input-style resize-y"
                  required
                />
              </Field>

              <Field label="Long Description" required>
                <textarea
                  value={form.longDescription}
                  onChange={(e) =>
                    updateField("longDescription", e.target.value)
                  }
                  rows={12}
                  className="input-style resize-y leading-7"
                  required
                />

                <div className="mt-2 flex justify-between text-xs">
                  <span className="text-slate-400">
                    Recommended: 500–800 words
                  </span>
                  <span
                    className={
                      wordCount >= 500 && wordCount <= 800
                        ? "font-bold text-emerald-600"
                        : "font-bold text-amber-600"
                    }
                  >
                    {wordCount} words
                  </span>
                </div>

                <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-indigo-500"
                    style={{
                      width: `${Math.min((wordCount / 800) * 100, 100)}%`,
                    }}
                  />
                </div>
              </Field>
            </div>
          </Section>

          {/* IMAGE */}

          <Section
            title="Banner Image"
            description="Update category banner image and alt text."
          >
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <Field label="Image URL">
                <input
                  type="url"
                  value={form.image}
                  onChange={(e) => {
                    updateField("image", e.target.value);
                    setImageError(false);
                  }}
                  placeholder="https://example.com/image.jpg"
                  className="input-style"
                />
              </Field>

              <Field label="Image Alt Text">
                <input
                  value={form.imageAlt}
                  onChange={(e) =>
                    updateField("imageAlt", e.target.value)
                  }
                  className="input-style"
                  placeholder="Describe the category image"
                />
              </Field>
            </div>

            {form.image && (
              <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-3">
                <p className="mb-3 text-xs font-bold text-slate-500">
                  IMAGE PREVIEW
                </p>

                {!imageError ? (
                  <img
                    src={form.image}
                    alt={form.imageAlt || "Category image"}
                    onError={() => setImageError(true)}
                    className="h-52 w-full rounded-lg object-contain"
                  />
                ) : (
                  <p className="py-10 text-center text-sm text-rose-500">
                    Unable to load image.
                  </p>
                )}
              </div>
            )}
          </Section>

          {/* FAQ MANAGEMENT */}

          <Section
            title="FAQ Management"
            description="Edit, add, reorder or hide category FAQs."
          >
            <div className="mb-5 rounded-xl border border-indigo-100 bg-indigo-50 p-4">
              <p className="text-sm font-bold text-indigo-800">
                {faqs.length} FAQs added
              </p>
              <p className="mt-1 text-xs text-indigo-700">
                Recommended: 5–10 relevant questions per category.
              </p>
            </div>

            <div className="space-y-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <Field label="New FAQ Question">
                <input
                  value={faqQuestion}
                  onChange={(e) => setFaqQuestion(e.target.value)}
                  placeholder="Enter question..."
                  className="input-style"
                />
              </Field>

              <Field label="New FAQ Answer">
                <textarea
                  value={faqAnswer}
                  onChange={(e) => setFaqAnswer(e.target.value)}
                  rows={4}
                  placeholder="Enter answer..."
                  className="input-style resize-y"
                />
              </Field>

              <button
                type="button"
                onClick={addFAQ}
                className="rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white hover:bg-indigo-700"
              >
                + Add FAQ
              </button>
            </div>

            {faqs.length > 0 && (
              <div className="mt-6 space-y-3">
                {faqs.map((faq, index) => (
                  <div
                    key={faq._id || index}
                    className="rounded-xl border border-slate-200 bg-white p-4"
                  >
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                      <span className="text-xs font-bold text-indigo-600">
                        FAQ {index + 1}
                      </span>

                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => moveFAQ(index, "up")}
                          disabled={index === 0}
                          className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold disabled:opacity-30"
                        >
                          ↑
                        </button>

                        <button
                          type="button"
                          onClick={() => moveFAQ(index, "down")}
                          disabled={index === faqs.length - 1}
                          className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold disabled:opacity-30"
                        >
                          ↓
                        </button>

                        <button
                          type="button"
                          onClick={() => toggleFAQ(index)}
                          className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600"
                        >
                          {faq.isVisible ? "Hide" : "Show"}
                        </button>

                        <button
                          type="button"
                          onClick={() => removeFAQ(index)}
                          className="rounded-lg border border-rose-100 px-3 py-2 text-xs font-bold text-rose-600 hover:bg-rose-50"
                        >
                          Delete
                        </button>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <Field label="Question">
                        <input
                          value={faq.question}
                          onChange={(e) =>
                            updateFAQ(index, "question", e.target.value)
                          }
                          className="input-style"
                        />
                      </Field>

                      <Field label="Answer">
                        <textarea
                          value={faq.answer}
                          onChange={(e) =>
                            updateFAQ(index, "answer", e.target.value)
                          }
                          rows={4}
                          className="input-style resize-y"
                        />
                      </Field>
                    </div>

                    <p className="mt-3 text-xs text-slate-400">
                      {faq.isVisible
                        ? "This FAQ is visible on the website."
                        : "This FAQ is hidden from the website."}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </Section>

          {/* STATUS */}

          <Section
            title="Publishing Status"
            description="Control the visibility of this category."
          >
            <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center">
              <div>
                <p className="text-sm font-bold text-slate-800">
                  {form.isActive ? "Active Category" : "Inactive Category"}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {form.isActive
                    ? "This category is enabled."
                    : "This category is disabled."}
                </p>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={form.isActive}
                onClick={() =>
                  updateField("isActive", !form.isActive)
                }
                className={`relative h-8 w-16 rounded-full transition ${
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

          {/* SAVE BUTTONS */}

          <div className="sticky bottom-0 z-20 flex flex-col-reverse justify-between gap-3 border-t border-slate-200 bg-white/95 py-4 backdrop-blur sm:flex-row">
            <Link
              href="/admin/categories"
              className="rounded-xl border border-slate-200 px-6 py-3 text-center text-sm font-semibold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </Link>

            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-indigo-600 px-8 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-600/20 hover:bg-indigo-700 disabled:opacity-50"
            >
              {saving ? "Saving Changes..." : "✓ Save Changes"}
            </button>
          </div>
        </form>

        <footer className="mt-7 pb-5 text-xs text-slate-400">
          © {new Date().getFullYear()} Advixio360 Admin Panel
        </footer>
      </div>

      <style jsx global>{`
        .input-style {
          width: 100%;
          border: 1px solid #e2e8f0;
          border-radius: 12px;
          background: #fff;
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
      `}</style>
    </div>
  );
}

// ==========================================
// REUSABLE COMPONENTS
// ==========================================

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="border-b border-slate-100 p-5 sm:p-6">
        <h2 className="text-base font-bold text-slate-900">
          {title}
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          {description}
        </p>
      </div>

      <div className="p-5 sm:p-6">{children}</div>
    </section>
  );
}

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
        {required && <span className="ml-1 text-rose-500">*</span>}
      </label>
      {children}
    </div>
  );
}

function InfoCard({
  title,
  value,
  icon,
}: {
  title: string;
  value: string;
  icon: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-semibold text-slate-500">
            {title}
          </p>
          <p className="mt-2 truncate text-lg font-extrabold text-slate-900">
            {value}
          </p>
        </div>
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-lg text-indigo-600">
          {icon}
        </div>
      </div>
    </div>
  );
}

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
