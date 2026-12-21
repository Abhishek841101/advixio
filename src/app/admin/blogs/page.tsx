
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

type Blog = {
  _id: string;
  title: string;
  slug: string;
  category: string;
  author?: string;
  excerpt?: string;
  coverImage?: {
    url?: string;
  };
  publishedAt?: string;
  createdAt?: string;
  views?: number;
};

export default function AdminBlogsPage() {
  const router = useRouter();

  const [blogs, setBlogs] = useState<Blog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  const getToken = () => {
    if (typeof window === "undefined") return "";
    return localStorage.getItem("advixio_admin_token") || localStorage.getItem("advixio_token") || "";
  };

  const logout = () => {
    localStorage.removeItem("advixio_admin_token");
    localStorage.removeItem("advixio_admin");
    router.replace("/login");
  };

  const fetchBlogs = useCallback(async () => {
    const token = getToken();

    if (!token) {
      logout();
      return;
    }

    setLoading(true);
    setError("");

    try {
      // Verify admin
      const authResponse = await fetch(`${API_URL}/admin/me`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        cache: "no-store",
      });

      if (authResponse.status === 401 || authResponse.status === 403) {
        logout();
        return;
      }

      const authResult = await authResponse.json();

      if (!authResponse.ok || !authResult.success) {
        throw new Error("Admin verification failed.");
      }

      // Fetch blogs
      const response = await fetch(
        `${API_URL}/blogs?page=1&limit=50`,
        {
          headers: {
            Accept: "application/json",
          },
          cache: "no-store",
        }
      );

      const result = await response.json();

      if (!response.ok || result.success === false) {
        throw new Error(result.message || "Unable to load blogs.");
      }

      setBlogs(Array.isArray(result.data) ? result.data : []);
    } catch (err) {
      console.error("ADMIN BLOG ERROR:", err);
      setError(
        err instanceof Error ? err.message : "Unable to load blogs."
      );
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    fetchBlogs();
  }, [fetchBlogs]);

  const filteredBlogs = blogs.filter((blog) => {
    const query = search.toLowerCase().trim();

    return (
      blog.title?.toLowerCase().includes(query) ||
      blog.category?.toLowerCase().includes(query) ||
      blog.author?.toLowerCase().includes(query)
    );
  });

  const formatDate = (date?: string) => {
    if (!date) return "—";

    const parsed = new Date(date);

    if (Number.isNaN(parsed.getTime())) return "—";

    return parsed.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  return (
    <main className="min-h-screen bg-slate-50 text-slate-800">
      {/* HEADER */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-4 px-5 py-6 sm:flex-row sm:items-center">
          <div>
            <Link
              href="/admin/dashboard"
              className="text-sm font-semibold text-blue-600 hover:text-blue-800"
            >
              ← Back to Dashboard
            </Link>

            <h1 className="mt-3 text-2xl font-extrabold text-slate-900 sm:text-3xl">
              Blog Management
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              Manage your Advixio360 articles.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              onClick={fetchBlogs}
              className="rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold hover:bg-slate-50"
            >
              ↻ Refresh
            </button>

            <Link
              href="/blogs/create"
              className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white shadow-sm hover:bg-blue-700"
            >
              + Create Blog
            </Link>
          </div>
        </div>
      </header>

      <section className="mx-auto max-w-7xl px-5 py-8">
        {/* STATS */}
        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm font-medium text-slate-500">
              Total Blogs Loaded
            </p>
            <p className="mt-2 text-3xl font-extrabold text-slate-900">
              {blogs.length}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm font-medium text-slate-500">
              Categories
            </p>
            <p className="mt-2 text-3xl font-extrabold text-slate-900">
              {new Set(blogs.map((blog) => blog.category)).size}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm font-medium text-slate-500">
              Total Views
            </p>
            <p className="mt-2 text-3xl font-extrabold text-slate-900">
              {blogs
                .reduce((total, blog) => total + (blog.views || 0), 0)
                .toLocaleString("en-IN")}
            </p>
          </div>
        </div>

        {/* SEARCH */}
        <div className="mb-5 flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by title, category or author..."
            className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500 sm:max-w-md"
          />

          <span className="text-sm text-slate-500">
            {filteredBlogs.length} blogs found
          </span>
        </div>

        {/* ERROR */}
        {error && (
          <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
            <button
              onClick={fetchBlogs}
              className="ml-3 font-bold underline"
            >
              Try Again
            </button>
          </div>
        )}

        {/* BLOG LIST */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 px-5 py-5">
            <h2 className="text-lg font-bold text-slate-900">
              All Published Blogs
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              View and edit your published articles.
            </p>
          </div>

          {loading ? (
            <div className="py-20 text-center">
              <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-blue-100 border-t-blue-600" />
              <p className="mt-4 text-sm text-slate-500">
                Loading blogs...
              </p>
            </div>
          ) : filteredBlogs.length === 0 ? (
            <div className="px-5 py-20 text-center">
              <div className="text-5xl">✍️</div>
              <h3 className="mt-4 text-lg font-bold text-slate-800">
                No blogs found
              </h3>
              <p className="mt-2 text-sm text-slate-500">
                Create your first blog or try another search.
              </p>
              <Link
                href="/blogs/create"
                className="mt-5 inline-flex rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white hover:bg-blue-700"
              >
                + Create Blog
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] text-left">
                <thead>
                  <tr className="bg-slate-50 text-xs font-bold uppercase text-slate-500">
                    <th className="px-5 py-4">Blog</th>
                    <th className="px-5 py-4">Category</th>
                    <th className="px-5 py-4">Author</th>
                    <th className="px-5 py-4">Published</th>
                    <th className="px-5 py-4">Views</th>
                    <th className="px-5 py-4">Actions</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {filteredBlogs.map((blog) => (
                    <tr
                      key={blog._id}
                      className="transition hover:bg-slate-50"
                    >
                      <td className="px-5 py-4">
                        <div className="flex min-w-[250px] items-center gap-3">
                          <div className="h-14 w-16 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                            {blog.coverImage?.url ? (
                              <img
                                src={blog.coverImage.url}
                                alt={blog.title}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div className="flex h-full items-center justify-center text-xl">
                                ✍️
                              </div>
                            )}
                          </div>

                          <div className="min-w-0">
                            <p className="max-w-[280px] truncate text-sm font-bold text-slate-800">
                              {blog.title}
                            </p>
                            <p className="mt-1 max-w-[280px] truncate text-xs text-slate-400">
                              {blog.slug}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-4">
                        <span className="rounded-full bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700">
                          {blog.category || "Uncategorized"}
                        </span>
                      </td>

                      <td className="px-5 py-4 text-sm text-slate-600">
                        {blog.author || "Advixio Team"}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-sm text-slate-500">
                        {formatDate(blog.publishedAt || blog.createdAt)}
                      </td>

                      <td className="px-5 py-4 text-sm font-semibold text-slate-700">
                        {(blog.views || 0).toLocaleString("en-IN")}
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2">
                          <Link
                            href={`/blogs/${blog.slug}`}
                            target="_blank"
                            className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                          >
                            View
                          </Link>

                          <Link
                            href={`/blogs/edit/${blog._id}`}
                            className="rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                          >
                            Edit
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="mt-6">
          <Link
            href="/blogs"
            target="_blank"
            className="text-sm font-semibold text-blue-600 hover:underline"
          >
            Open Public Blog Page →
          </Link>
        </div>
      </section>
    </main>
  );
}
