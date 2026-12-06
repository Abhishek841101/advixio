
"use client";

import {
  FormEvent,
  ChangeEvent,
  useCallback,
  useEffect,
  useState,
} from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";

import { EditorContent, useEditor } from "@tiptap/react";
import { Extension, Node } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import Image from "@tiptap/extension-image";
import LinkExtension from "@tiptap/extension-link";
import TextAlign from "@tiptap/extension-text-align";
import { TextStyle } from "@tiptap/extension-text-style";
import FontFamily from "@tiptap/extension-font-family";
import Color from "@tiptap/extension-color";
import Highlight from "@tiptap/extension-highlight";

import {
  Table,
  TableRow,
  TableHeader,
  TableCell,
} from "@tiptap/extension-table";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

const categories = [
  "Business Growth",
  "Procurement",
  "B2B Marketing",
  "Sourcing",
  "Technology",
  "Industry News",
];

const MAX_IMAGE_SIZE = 10 * 1024 * 1024;
const MAX_VIDEO_SIZE = 100 * 1024 * 1024;
const MAX_CONTENT_LENGTH = 200000;

type FormState = {
  title: string;
  author: string;
  category: string;
  excerpt: string;
  content: string;
  tags: string;
  metaTitle: string;
  metaDescription: string;
  keywords: string;
};

type BlogImage = {
  url: string;
  publicId: string;
  alt?: string;
};

type BlogData = {
  _id: string;
  title: string;
  slug: string;
  author?: string;
  category: string;
  excerpt: string;
  content: string;
  tags?: string[];
  coverImage?: {
    url?: string;
    publicId?: string;
  };
  images?: BlogImage[];
  video?: {
    url?: string;
    publicId?: string;
    format?: string;
  };
  seo?: {
    metaTitle?: string;
    metaDescription?: string;
    keywords?: string[];
  };
};

const initialForm: FormState = {
  title: "",
  author: "",
  category: "Business Growth",
  excerpt: "",
  content: "",
  tags: "",
  metaTitle: "",
  metaDescription: "",
  keywords: "",
};

const inputStyle = {
  width: "100%",
  boxSizing: "border-box" as const,
  border: "1px solid #BFDBFE",
  borderRadius: "10px",
  padding: "13px 14px",
  background: "#FFFFFF",
  color: "#1E3A8A",
  fontSize: "14px",
  outlineColor: "#2563EB",
};

const labelStyle = {
  display: "block",
  fontSize: "14px",
  fontWeight: 700,
  color: "#1E3A8A",
  marginBottom: "8px",
};

const primaryButtonStyle = {
  border: 0,
  borderRadius: "10px",
  padding: "13px 20px",
  background: "#2563EB",
  color: "#FFFFFF",
  fontSize: "14px",
  fontWeight: 800,
  cursor: "pointer",
};

const toolbarButtonStyle = {
  border: "1px solid #BFDBFE",
  borderRadius: "7px",
  background: "#FFFFFF",
  color: "#1E3A8A",
  padding: "8px 10px",
  fontSize: "13px",
  fontWeight: 700,
  cursor: "pointer",
};

const FontSize = Extension.create({
  name: "fontSize",

  addGlobalAttributes() {
    return [
      {
        types: ["textStyle"],
        attributes: {
          fontSize: {
            default: null,

            parseHTML: (element) =>
              element.style.fontSize || null,

            renderHTML: (attributes) => {
              if (!attributes.fontSize) return {};

              return {
                style: `font-size: ${attributes.fontSize}`,
              };
            },
          },
        },
      },
    ];
  },
});

const VideoEmbed = Node.create({
  name: "videoEmbed",
  group: "block",
  atom: true,

  addAttributes() {
    return {
      src: { default: null },
      title: { default: "Article video" },
    };
  },

  parseHTML() {
    return [{ tag: "video[src]" }];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      "video",
      {
        ...HTMLAttributes,
        controls: "true",
        playsinline: "true",
        preload: "metadata",
        style:
          "display:block;width:100%;max-width:100%;border-radius:12px;margin:20px 0;",
      },
    ];
  },
});

function isValidMediaUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

function formatFileSize(bytes: number) {
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(0)} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

// ======================================================
// RICH TEXT EDITOR
// ======================================================

type RichTextEditorProps = {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
};

function RichTextEditor({
  value,
  onChange,
  disabled = false,
}: RichTextEditorProps) {
  const [fontSize, setFontSize] = useState("16px");
  const [fontFamily, setFontFamily] = useState("Arial");
  const [textColor, setTextColor] = useState("#1E3A8A");

  const editor = useEditor({
    immediatelyRender: false,
    editable: !disabled,

    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
      }),

      Underline,
      TextStyle,
      FontFamily,
      FontSize,
      Color,

      Highlight.configure({
        multicolor: true,
      }),

      TextAlign.configure({
        types: ["heading", "paragraph"],
        alignments: ["left", "center", "right", "justify"],
      }),

      Table.configure({
        resizable: true,
      }),

      TableRow,
      TableHeader,
      TableCell,

      Image.configure({
        inline: false,
        allowBase64: false,
        HTMLAttributes: {
          style:
            "display:block;max-width:100%;height:auto;border-radius:12px;margin:20px auto;",
        },
      }),

      LinkExtension.configure({
        openOnClick: false,
        autolink: true,
        HTMLAttributes: {
          target: "_blank",
          rel: "noopener noreferrer",
        },
      }),

      VideoEmbed,
    ],

    content: value || "<p></p>",

    onUpdate: ({ editor }) => {
      onChange(editor.getHTML());
    },
  });

  useEffect(() => {
    if (!editor) return;

    const current = editor.getHTML();

    if (value !== current) {
      editor.commands.setContent(value || "<p></p>", {
        emitUpdate: false,
      });
    }
  }, [editor, value]);

  useEffect(() => {
    if (editor) {
      editor.setEditable(!disabled);
    }
  }, [editor, disabled]);

  if (!editor) {
    return (
      <div style={{ ...inputStyle, minHeight: "320px" }}>
        Loading article editor...
      </div>
    );
  }

  const run = (callback: () => void) => {
    if (!disabled) callback();
  };

  const addImageByUrl = () => {
    const url = window.prompt("Paste image URL");

    if (!url) return;

    if (!isValidMediaUrl(url)) {
      alert("Please enter a valid HTTP or HTTPS URL.");
      return;
    }

    editor
      .chain()
      .focus()
      .setImage({ src: url, alt: "Article image" })
      .run();
  };

  const addVideoByUrl = () => {
    const url = window.prompt("Paste direct video URL");

    if (!url) return;

    if (!isValidMediaUrl(url)) {
      alert("Please enter a valid HTTP or HTTPS URL.");
      return;
    }

    editor
      .chain()
      .focus()
      .insertContent({
        type: "videoEmbed",
        attrs: {
          src: url,
          title: "Article video",
        },
      })
      .run();
  };

  const addLink = () => {
    const url = window.prompt("Enter link URL");

    if (!url) return;

    if (!isValidMediaUrl(url)) {
      alert("Please enter a valid HTTP or HTTPS URL.");
      return;
    }

    editor
      .chain()
      .focus()
      .extendMarkRange("link")
      .setLink({ href: url })
      .run();
  };

  return (
    <div
      style={{
        border: "1px solid #BFDBFE",
        borderRadius: "12px",
        overflow: "hidden",
        background: "#FFFFFF",
      }}
    >
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          gap: "7px",
          padding: "12px",
          background: "#FFFFFF",
          borderBottom: "1px solid #BFDBFE",
        }}
      >
        <button
          type="button"
          style={toolbarButtonStyle}
          disabled={disabled}
          onClick={() =>
            run(() => editor.chain().focus().toggleBold().run())
          }
        >
          B
        </button>

        <button
          type="button"
          style={{ ...toolbarButtonStyle, fontStyle: "italic" }}
          disabled={disabled}
          onClick={() =>
            run(() => editor.chain().focus().toggleItalic().run())
          }
        >
          I
        </button>

        <button
          type="button"
          style={{
            ...toolbarButtonStyle,
            textDecoration: "underline",
          }}
          disabled={disabled}
          onClick={() =>
            run(() => editor.chain().focus().toggleUnderline().run())
          }
        >
          U
        </button>

        <button
          type="button"
          style={{
            ...toolbarButtonStyle,
            textDecoration: "line-through",
          }}
          disabled={disabled}
          onClick={() =>
            run(() => editor.chain().focus().toggleStrike().run())
          }
        >
          S
        </button>

        <select
          aria-label="Text style"
          disabled={disabled}
          value={
            editor.isActive("heading", { level: 1 })
              ? "h1"
              : editor.isActive("heading", { level: 2 })
              ? "h2"
              : editor.isActive("heading", { level: 3 })
              ? "h3"
              : "paragraph"
          }
          onChange={(event) => {
            const value = event.target.value;

            if (value === "paragraph") {
              editor.chain().focus().setParagraph().run();
            } else {
              editor
                .chain()
                .focus()
                .toggleHeading({
                  level: Number(value[1]) as 1 | 2 | 3,
                })
                .run();
            }
          }}
          style={toolbarButtonStyle}
        >
          <option value="paragraph">Paragraph</option>
          <option value="h1">Heading 1</option>
          <option value="h2">Heading 2</option>
          <option value="h3">Heading 3</option>
        </select>

        <select
          aria-label="Font family"
          value={fontFamily}
          disabled={disabled}
          onChange={(event) => {
            const family = event.target.value;
            setFontFamily(family);

            editor.chain().focus().setFontFamily(family).run();
          }}
          style={toolbarButtonStyle}
        >
          {[
            "Arial",
            "Roboto",
            "Inter",
            "Poppins",
            "Georgia",
            "Times New Roman",
            "Verdana",
            "Trebuchet MS",
          ].map((font) => (
            <option key={font} value={font}>
              {font}
            </option>
          ))}
        </select>

        <select
          aria-label="Font size"
          value={fontSize}
          disabled={disabled}
          onChange={(event) => {
            const size = event.target.value;
            setFontSize(size);

            editor
              .chain()
              .focus()
              .setMark("textStyle", { fontSize: size })
              .run();
          }}
          style={toolbarButtonStyle}
        >
          {[
            "12px",
            "14px",
            "16px",
            "18px",
            "20px",
            "24px",
            "28px",
            "32px",
            "40px",
            "48px",
          ].map((size) => (
            <option key={size} value={size}>
              {size}
            </option>
          ))}
        </select>

        <label
          title="Text color"
          style={{
            ...toolbarButtonStyle,
            display: "inline-flex",
            alignItems: "center",
            gap: "6px",
          }}
        >
          A
          <input
            type="color"
            value={textColor}
            disabled={disabled}
            onChange={(event) => {
              setTextColor(event.target.value);

              editor
                .chain()
                .focus()
                .setColor(event.target.value)
                .run();
            }}
            style={{
              width: "22px",
              height: "20px",
              border: 0,
              padding: 0,
            }}
          />
        </label>

        <button
          type="button"
          style={toolbarButtonStyle}
          disabled={disabled}
          onClick={() =>
            run(() =>
              editor.chain().focus().toggleHighlight().run()
            )
          }
        >
          Highlight
        </button>

        <button
          type="button"
          style={toolbarButtonStyle}
          disabled={disabled}
          onClick={() =>
            run(() =>
              editor.chain().focus().toggleBulletList().run()
            )
          }
        >
          • List
        </button>

        <button
          type="button"
          style={toolbarButtonStyle}
          disabled={disabled}
          onClick={() =>
            run(() =>
              editor.chain().focus().toggleOrderedList().run()
            )
          }
        >
          1. List
        </button>

        <select
          aria-label="Text alignment"
          defaultValue="left"
          disabled={disabled}
          onChange={(event) =>
            editor
              .chain()
              .focus()
              .setTextAlign(event.target.value as any)
              .run()
          }
          style={toolbarButtonStyle}
        >
          <option value="left">Align left</option>
          <option value="center">Align center</option>
          <option value="right">Align right</option>
          <option value="justify">Justify</option>
        </select>

        <button
          type="button"
          style={toolbarButtonStyle}
          disabled={disabled}
          onClick={addLink}
        >
          Add link
        </button>

        <button
          type="button"
          style={toolbarButtonStyle}
          disabled={disabled}
          onClick={addImageByUrl}
        >
          + Image
        </button>

        <button
          type="button"
          style={toolbarButtonStyle}
          disabled={disabled}
          onClick={addVideoByUrl}
        >
          + Video
        </button>

        <button
          type="button"
          style={toolbarButtonStyle}
          disabled={disabled}
          onClick={() =>
            run(() => editor.chain().focus().undo().run())
          }
        >
          Undo
        </button>

        <button
          type="button"
          style={toolbarButtonStyle}
          disabled={disabled}
          onClick={() =>
            run(() => editor.chain().focus().redo().run())
          }
        >
          Redo
        </button>
      </div>

      <EditorContent
        editor={editor}
        className="blog-rich-editor"
      />

      <style jsx global>{`
        .blog-rich-editor .tiptap {
          min-height: 360px;
          padding: 22px;
          outline: none;
          color: #1e3a8a;
          font-family: Arial, sans-serif;
          font-size: 16px;
          line-height: 1.85;
          overflow-wrap: anywhere;
        }

        .blog-rich-editor .tiptap p {
          margin: 0 0 1em;
        }

        .blog-rich-editor .tiptap h1 {
          font-size: 2.1rem;
          line-height: 1.2;
          margin: 1.1em 0 0.55em;
        }

        .blog-rich-editor .tiptap h2 {
          font-size: 1.7rem;
          line-height: 1.3;
          margin: 1em 0 0.5em;
        }

        .blog-rich-editor .tiptap h3 {
          font-size: 1.35rem;
          line-height: 1.4;
          margin: 0.9em 0 0.45em;
        }

        .blog-rich-editor .tiptap ul,
        .blog-rich-editor .tiptap ol {
          padding-left: 1.5rem;
          margin: 0.8em 0;
        }

        .blog-rich-editor .tiptap img {
          display: block;
          max-width: 100%;
          height: auto;
          border-radius: 12px;
          margin: 20px auto;
        }

        .blog-rich-editor .tiptap video {
          display: block;
          width: 100%;
          max-width: 100%;
          border-radius: 12px;
          margin: 20px 0;
        }

        .blog-rich-editor .tiptap a {
          color: #2563eb;
          text-decoration: underline;
        }

        .blog-rich-editor .tiptap blockquote {
          border-left: 4px solid #93c5fd;
          padding-left: 1rem;
          color: #9a3412;
          margin: 1rem 0;
        }
      `}</style>
    </div>
  );
}

// ======================================================
// EDIT BLOG PAGE
// ======================================================

export default function EditBlogPage() {
  const router = useRouter();
  const params = useParams();

  const blogId = params.id as string;

  const [form, setForm] = useState<FormState>(initialForm);

  const [blog, setBlog] = useState<BlogData | null>(null);

  const [existingImages, setExistingImages] = useState<BlogImage[]>([]);
  const [newImages, setNewImages] = useState<File[]>([]);

  const [coverImage, setCoverImage] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState("");
  const [removeCoverImage, setRemoveCoverImage] = useState(false);

  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoPreview, setVideoPreview] = useState("");
  const [removeVideo, setRemoveVideo] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const getToken = useCallback(() => {
    if (typeof window === "undefined") return "";

    return localStorage.getItem("advixio_admin_token") || "";
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem("advixio_admin_token");
    localStorage.removeItem("advixio_admin");
    router.replace("/login");
  }, [router]);

  // ====================================================
  // FETCH BLOG
  // ====================================================

  const fetchBlog = useCallback(async () => {
    const token = getToken();

    if (!token) {
      logout();
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        `${API_URL}/blogs/admin/${blogId}`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
          cache: "no-store",
        }
      );

      if (response.status === 401 || response.status === 403) {
        logout();
        return;
      }

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to load blog."
        );
      }

      const data: BlogData = result.data;

      if (!data) {
        throw new Error("Blog data not found.");
      }

      setBlog(data);

      setForm({
        title: data.title || "",
        author: data.author || "",
        category: data.category || "Business Growth",
        excerpt: data.excerpt || "",
        content: data.content || "",
        tags: (data.tags || []).join(", "),
        metaTitle: data.seo?.metaTitle || "",
        metaDescription: data.seo?.metaDescription || "",
        keywords: (data.seo?.keywords || []).join(", "),
      });

      setExistingImages(data.images || []);
      setCoverPreview(data.coverImage?.url || "");
      setVideoPreview(data.video?.url || "");
    } catch (err) {
      console.error("FETCH BLOG ERROR:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to load blog."
      );
    } finally {
      setLoading(false);
    }
  }, [blogId, getToken, logout]);

  useEffect(() => {
    if (blogId) {
      fetchBlog();
    }
  }, [blogId, fetchBlog]);

  // ====================================================
  // OBJECT URL CLEANUP
  // ====================================================

  useEffect(() => {
    if (!coverImage) return;

    const url = URL.createObjectURL(coverImage);
    setCoverPreview(url);

    return () => URL.revokeObjectURL(url);
  }, [coverImage]);

  useEffect(() => {
    if (!videoFile) return;

    const url = URL.createObjectURL(videoFile);
    setVideoPreview(url);

    return () => URL.revokeObjectURL(url);
  }, [videoFile]);

  // ====================================================
  // FORM UPDATE
  // ====================================================

  function update(field: keyof FormState, value: string) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  // ====================================================
  // COVER IMAGE
  // ====================================================

  function handleCoverChange(
    event: ChangeEvent<HTMLInputElement>
  ) {
    const file = event.target.files?.[0] || null;
    event.target.value = "";

    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Cover image must be JPG, PNG or WEBP.");
      return;
    }

    if (file.size > MAX_IMAGE_SIZE) {
      setError("Cover image must not exceed 10 MB.");
      return;
    }

    setError("");
    setRemoveCoverImage(false);
    setCoverImage(file);
  }

  // ====================================================
  // VIDEO
  // ====================================================

  function handleVideoChange(
    event: ChangeEvent<HTMLInputElement>
  ) {
    const file = event.target.files?.[0] || null;
    event.target.value = "";

    if (!file) return;

    const allowedTypes = [
      "video/mp4",
      "video/quicktime",
      "video/webm",
      "video/x-m4v",
    ];

    if (!allowedTypes.includes(file.type)) {
      setError("Only MP4, MOV, WEBM and M4V videos are allowed.");
      return;
    }

    if (file.size > MAX_VIDEO_SIZE) {
      setError("Video must not exceed 100 MB.");
      return;
    }

    setError("");
    setRemoveVideo(false);
    setVideoFile(file);
  }

  // ====================================================
  // ADDITIONAL IMAGES
  // ====================================================

  function handleImagesChange(
    event: ChangeEvent<HTMLInputElement>
  ) {
    const files = Array.from(event.target.files || []);
    event.target.value = "";

    if (!files.length) return;

    const validFiles: File[] = [];

    for (const file of files) {
      if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
        setError(`${file.name}: Only JPG, PNG and WEBP are allowed.`);
        return;
      }

      if (file.size > MAX_IMAGE_SIZE) {
        setError(`${file.name}: Image must not exceed 10 MB.`);
        return;
      }

      validFiles.push(file);
    }

    if (existingImages.length + newImages.length + validFiles.length > 10) {
      setError("A blog can contain a maximum of 10 additional images.");
      return;
    }

    setError("");
    setNewImages((previous) => [...previous, ...validFiles]);
  }

  function removeExistingImage(publicId: string) {
    setExistingImages((previous) =>
      previous.filter((image) => image.publicId !== publicId)
    );
  }

  function removeNewImage(index: number) {
    setNewImages((previous) =>
      previous.filter((_, i) => i !== index)
    );
  }

  // ====================================================
  // SUBMIT UPDATE
  // ====================================================

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (saving) return;

    const title = form.title.trim();
    const author = form.author.trim();
    const excerpt = form.excerpt.trim();
    const content = form.content.trim();

    if (title.length < 10 || title.length > 200) {
      setError("Title must contain between 10 and 200 characters.");
      return;
    }

    if (!author || author.length > 100) {
      setError("Please enter an author name of up to 100 characters.");
      return;
    }

    if (!excerpt || excerpt.length > 500) {
      setError("Short description is required and cannot exceed 500 characters.");
      return;
    }

    if (!content || content === "<p></p>") {
      setError("Please write your article content.");
      return;
    }

    if (content.length > MAX_CONTENT_LENGTH) {
      setError("Article content cannot exceed 200,000 characters.");
      return;
    }

    if (existingImages.length + newImages.length > 10) {
      setError("A blog can contain a maximum of 10 images.");
      return;
    }

    const token = getToken();

    if (!token) {
      logout();
      return;
    }

    setSaving(true);

    try {
      const payload = new FormData();

      payload.append("title", title);
      payload.append("author", author);
      payload.append("category", form.category);
      payload.append("excerpt", excerpt);
      payload.append("content", content);

      // Keep the existing public URL stable when only the title changes,
      // so editing a blog never breaks links to its published page.
      if (blog?.slug) {
        payload.append("slug", blog.slug);
      }

      const tags = form.tags
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean);

      const keywords = form.keywords
        .split(",")
        .map((keyword) => keyword.trim())
        .filter(Boolean);

      payload.append("tags", JSON.stringify(tags));

      payload.append(
        "seo",
        JSON.stringify({
          metaTitle: form.metaTitle.trim() || title,
          metaDescription:
            form.metaDescription.trim() || excerpt,
          keywords,
        })
      );

      // Keep only selected old images.
      payload.append(
        "existingImages",
        JSON.stringify(
          existingImages.map((image) => ({
            publicId: image.publicId,
            alt: image.alt || "",
          }))
        )
      );

      // Cover image
      if (coverImage) {
        payload.append("coverImage", coverImage);
      }

      if (removeCoverImage) {
        payload.append("removeCoverImage", "true");
      }

      // Video
      if (videoFile) {
        payload.append("video", videoFile);
      }

      if (removeVideo) {
        payload.append("removeVideo", "true");
      }

      // Newly added images
      newImages.forEach((file) => {
        payload.append("images", file);
      });

      const response = await fetch(
        `${API_URL}/blogs/${blogId}`,
        {
          method: "PUT",
          headers: {
            Authorization: `Bearer ${token}`,
          },
          body: payload,
        }
      );

      if (response.status === 401 || response.status === 403) {
        logout();
        return;
      }

      const result = await response.json().catch(() => null);

      if (!response.ok || !result?.success) {
        throw new Error(
          result?.message ||
            `Unable to update blog. Server returned ${response.status}.`
        );
      }

      setSuccess(
        result.message || "Blog updated successfully."
      );

      setCoverImage(null);
      setVideoFile(null);
      setNewImages([]);

      await fetchBlog();

      window.scrollTo({
        top: 0,
        behavior: "smooth",
      });
    } catch (err) {
      console.error("UPDATE BLOG ERROR:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while updating the blog."
      );
    } finally {
      setSaving(false);
    }
  }

  // ====================================================
  // LOADING
  // ====================================================

  if (loading) {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          background: "#FFFFFF",
          fontFamily: "Arial, sans-serif",
        }}
      >
        <div style={{ textAlign: "center" }}>
          <div
            style={{
              width: "40px",
              height: "40px",
              margin: "0 auto",
              border: "4px solid #DBEAFE",
              borderTopColor: "#2563EB",
              borderRadius: "50%",
              animation: "spin 1s linear infinite",
            }}
          />

          <p style={{ color: "#1E3A8A", marginTop: "16px" }}>
            Loading blog...
          </p>

          <style jsx>{`
            @keyframes spin {
              to {
                transform: rotate(360deg);
              }
            }
          `}</style>
        </div>
      </div>
    );
  }

  // ====================================================
  // ERROR WITHOUT BLOG
  // ====================================================

  if (!blog) {
    return (
      <main
        style={{
          minHeight: "100vh",
          padding: "50px 20px",
          background: "#FFFFFF",
          color: "#1E3A8A",
          fontFamily: "Arial, sans-serif",
        }}
      >
        <div
          style={{
            maxWidth: "650px",
            margin: "80px auto",
            padding: "30px",
            border: "1px solid #BFDBFE",
            borderRadius: "16px",
            textAlign: "center",
          }}
        >
          <h1 style={{ fontSize: "24px", fontWeight: 800 }}>
            Unable to load blog
          </h1>

          <p style={{ margin: "15px 0", color: "#C2410C" }}>
            {error || "Blog not found."}
          </p>

          <Link
            href="/admin/blogs"
            style={{
              ...primaryButtonStyle,
              display: "inline-block",
              textDecoration: "none",
            }}
          >
            Back to Blog Management
          </Link>
        </div>
      </main>
    );
  }

  // ====================================================
  // MAIN UI
  // ====================================================

  return (
    <main
      style={{
        minHeight: "100vh",
        background: "#FFFFFF",
        color: "#1E3A8A",
        fontFamily: "Arial, Helvetica, sans-serif",
      }}
    >
      {/* HEADER */}
      <section
        style={{
          background:
            "linear-gradient(120deg, #172554, #172554 60%, #1E3A8A)",
          color: "#FFFFFF",
          padding: "45px 20px",
        }}
      >
        <div style={{ maxWidth: "1000px", margin: "0 auto" }}>
          <Link
            href="/admin/blogs"
            style={{
              color: "#FFEDD5",
              fontSize: "14px",
              textDecoration: "none",
              fontWeight: 700,
            }}
          >
            ← Back to Blog Management
          </Link>

          <p
            style={{
              color: "#60A5FA",
              fontWeight: 800,
              letterSpacing: "2px",
              fontSize: "12px",
              marginTop: "28px",
            }}
          >
            ADVIXIO360 ADMIN
          </p>

          <h1
            style={{
              fontSize: "clamp(30px, 5vw, 44px)",
              margin: "12px 0",
              lineHeight: 1.15,
            }}
          >
            Edit Blog
          </h1>

          <p style={{ color: "#FFEDD5", lineHeight: 1.8 }}>
            Update your article, images, video and SEO settings.
          </p>
        </div>
      </section>

      {/* FORM */}
      <section style={{ padding: "38px 20px 65px" }}>
        <div
          style={{
            maxWidth: "1000px",
            margin: "0 auto",
            background: "#FFFFFF",
            border: "1px solid #BFDBFE",
            borderRadius: "18px",
            padding: "clamp(20px, 4vw, 36px)",
            boxShadow: "0 10px 35px rgba(23, 37, 84, 0.05)",
          }}
        >
          {success && (
            <div
              role="status"
              style={{
                marginBottom: "22px",
                padding: "14px",
                borderRadius: "10px",
                background: "#ECFDF5",
                border: "1px solid #A7F3D0",
                color: "#047857",
                lineHeight: 1.7,
              }}
            >
              ✓ {success}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            {/* TITLE */}
            <div style={{ marginBottom: "24px" }}>
              <label htmlFor="title" style={labelStyle}>
                Article title *
              </label>

              <input
                id="title"
                required
                minLength={10}
                maxLength={200}
                value={form.title}
                onChange={(event) =>
                  update("title", event.target.value)
                }
                placeholder="Enter article title"
                style={inputStyle}
              />

              <small style={{ color: "#EA580C" }}>
                {form.title.length}/200 characters
              </small>
            </div>

            {/* AUTHOR AND CATEGORY */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns:
                  "repeat(auto-fit, minmax(min(100%, 240px), 1fr))",
                gap: "20px",
                marginBottom: "24px",
              }}
            >
              <div>
                <label htmlFor="author" style={labelStyle}>
                  Author name *
                </label>

                <input
                  id="author"
                  required
                  maxLength={100}
                  value={form.author}
                  onChange={(event) =>
                    update("author", event.target.value)
                  }
                  style={inputStyle}
                />
              </div>

              <div>
                <label htmlFor="category" style={labelStyle}>
                  Category *
                </label>

                <select
                  id="category"
                  value={form.category}
                  onChange={(event) =>
                    update("category", event.target.value)
                  }
                  style={inputStyle}
                >
                  {categories.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* EXCERPT */}
            <div style={{ marginBottom: "24px" }}>
              <label htmlFor="excerpt" style={labelStyle}>
                Short description *
              </label>

              <textarea
                id="excerpt"
                required
                maxLength={500}
                rows={3}
                value={form.excerpt}
                onChange={(event) =>
                  update("excerpt", event.target.value)
                }
                style={{ ...inputStyle, resize: "vertical" }}
              />

              <small style={{ color: "#EA580C" }}>
                {form.excerpt.length}/500 characters
              </small>
            </div>

            {/* COVER IMAGE */}
            <div
              style={{
                marginBottom: "28px",
                padding: "20px",
                border: "1px solid #BFDBFE",
                borderRadius: "12px",
              }}
            >
              <h2
                style={{
                  fontSize: "18px",
                  margin: "0 0 8px",
                  color: "#172554",
                }}
              >
                Cover image
              </h2>

              <p
                style={{
                  fontSize: "13px",
                  color: "#EA580C",
                  lineHeight: 1.7,
                }}
              >
                Replace the existing cover image or remove it.
                JPG, PNG or WEBP, maximum 10 MB.
              </p>

              {coverPreview && !removeCoverImage && (
                <div style={{ marginTop: "15px" }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={coverPreview}
                    alt="Blog cover"
                    style={{
                      display: "block",
                      width: "100%",
                      maxWidth: "350px",
                      maxHeight: "230px",
                      objectFit: "cover",
                      borderRadius: "10px",
                    }}
                  />
                </div>
              )}

              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleCoverChange}
                style={{
                  ...inputStyle,
                  padding: "10px",
                  marginTop: "15px",
                }}
              />

              {coverImage && (
                <p style={{ fontSize: "13px", marginTop: "8px" }}>
                  New image: {coverImage.name} ·{" "}
                  {formatFileSize(coverImage.size)}
                </p>
              )}

              {coverPreview && (
                <button
                  type="button"
                  onClick={() => {
                    if (coverImage) {
                      setCoverImage(null);
                      setCoverPreview(blog.coverImage?.url || "");
                    } else {
                      setRemoveCoverImage(true);
                      setCoverPreview("");
                    }
                  }}
                  style={{
                    ...primaryButtonStyle,
                    background: "#FEE2E2",
                    color: "#B91C1C",
                    marginTop: "12px",
                    padding: "9px 14px",
                  }}
                >
                  Remove cover
                </button>
              )}

              {removeCoverImage && (
                <p style={{ color: "#C2410C", fontSize: "13px" }}>
                  Existing cover image will be removed when you save.
                </p>
              )}
            </div>

            {/* ADDITIONAL IMAGES */}
            <div
              style={{
                marginBottom: "28px",
                padding: "20px",
                border: "1px solid #BFDBFE",
                borderRadius: "12px",
              }}
            >
              <h2
                style={{
                  fontSize: "18px",
                  margin: "0 0 8px",
                  color: "#172554",
                }}
              >
                Additional blog images
              </h2>

              <p
                style={{
                  fontSize: "13px",
                  color: "#EA580C",
                  lineHeight: 1.7,
                }}
              >
                Keep existing images, remove unwanted images or upload new
                ones. Maximum 10 images.
              </p>

              {existingImages.length > 0 && (
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns:
                      "repeat(auto-fill, minmax(130px, 1fr))",
                    gap: "12px",
                    marginTop: "18px",
                  }}
                >
                  {existingImages.map((image) => (
                    <div
                      key={image.publicId}
                      style={{
                        border: "1px solid #BFDBFE",
                        borderRadius: "10px",
                        padding: "8px",
                      }}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={image.url}
                        alt={image.alt || "Blog image"}
                        style={{
                          width: "100%",
                          height: "100px",
                          objectFit: "cover",
                          borderRadius: "7px",
                        }}
                      />

                      <button
                        type="button"
                        onClick={() =>
                          removeExistingImage(image.publicId)
                        }
                        style={{
                          width: "100%",
                          marginTop: "8px",
                          padding: "7px",
                          border: 0,
                          borderRadius: "7px",
                          background: "#FEE2E2",
                          color: "#B91C1C",
                          cursor: "pointer",
                          fontSize: "12px",
                          fontWeight: 700,
                        }}
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {newImages.length > 0 && (
                <div style={{ marginTop: "18px" }}>
                  <p style={{ fontWeight: 700, fontSize: "13px" }}>
                    New images selected
                  </p>

                  {newImages.map((file, index) => (
                    <div
                      key={`${file.name}-${index}`}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        gap: "10px",
                        padding: "10px",
                        borderBottom: "1px solid #DBEAFE",
                        fontSize: "13px",
                      }}
                    >
                      <span>
                        {file.name} · {formatFileSize(file.size)}
                      </span>

                      <button
                        type="button"
                        onClick={() => removeNewImage(index)}
                        style={{
                          border: 0,
                          background: "transparent",
                          color: "#DC2626",
                          fontWeight: 700,
                          cursor: "pointer",
                        }}
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <input
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp"
                onChange={handleImagesChange}
                disabled={
                  existingImages.length + newImages.length >= 10
                }
                style={{
                  ...inputStyle,
                  padding: "10px",
                  marginTop: "15px",
                }}
              />

              <small style={{ color: "#EA580C" }}>
                {existingImages.length + newImages.length}/10 images selected
              </small>
            </div>

            {/* VIDEO */}
            <div
              style={{
                marginBottom: "28px",
                padding: "20px",
                border: "1px solid #BFDBFE",
                borderRadius: "12px",
              }}
            >
              <h2
                style={{
                  fontSize: "18px",
                  margin: "0 0 8px",
                  color: "#172554",
                }}
              >
                Blog video
              </h2>

              <p
                style={{
                  fontSize: "13px",
                  color: "#EA580C",
                  lineHeight: 1.7,
                }}
              >
                Replace or remove the existing video. Maximum 100 MB.
              </p>

              {videoPreview && !removeVideo && (
                <div style={{ marginTop: "15px" }}>
                  <video
                    src={videoPreview}
                    controls
                    playsInline
                    style={{
                      width: "100%",
                      maxWidth: "450px",
                      maxHeight: "260px",
                      borderRadius: "10px",
                    }}
                  />
                </div>
              )}

              <input
                type="file"
                accept="video/mp4,video/quicktime,video/webm,video/x-m4v"
                onChange={handleVideoChange}
                style={{
                  ...inputStyle,
                  padding: "10px",
                  marginTop: "15px",
                }}
              />

              {videoFile && (
                <p style={{ fontSize: "13px", marginTop: "8px" }}>
                  New video: {videoFile.name} ·{" "}
                  {formatFileSize(videoFile.size)}
                </p>
              )}

              {videoPreview && (
                <button
                  type="button"
                  onClick={() => {
                    if (videoFile) {
                      setVideoFile(null);
                      setVideoPreview(blog.video?.url || "");
                    } else {
                      setRemoveVideo(true);
                      setVideoPreview("");
                    }
                  }}
                  style={{
                    ...primaryButtonStyle,
                    background: "#FEE2E2",
                    color: "#B91C1C",
                    marginTop: "12px",
                    padding: "9px 14px",
                  }}
                >
                  Remove video
                </button>
              )}

              {removeVideo && (
                <p style={{ color: "#C2410C", fontSize: "13px" }}>
                  Existing video will be removed when you save.
                </p>
              )}
            </div>

            {/* ARTICLE CONTENT */}
            <div style={{ marginBottom: "28px" }}>
              <label style={labelStyle}>
                Full article *
              </label>

              <RichTextEditor
                value={form.content}
                onChange={(value) => update("content", value)}
                disabled={saving}
              />

              <small
                style={{
                  color: "#EA580C",
                  display: "block",
                  marginTop: "8px",
                }}
              >
                {form.content.length.toLocaleString()} /{" "}
                {MAX_CONTENT_LENGTH.toLocaleString()} characters.
              </small>
            </div>

            {/* SEO */}
            <div
              style={{
                marginBottom: "28px",
                padding: "20px",
                border: "1px solid #FFEDD5",
                background: "#FFEDD5",
                borderRadius: "12px",
              }}
            >
              <h2
                style={{
                  fontSize: "18px",
                  margin: "0 0 18px",
                  color: "#172554",
                }}
              >
                SEO settings
              </h2>

              <div style={{ marginBottom: "18px" }}>
                <label htmlFor="metaTitle" style={labelStyle}>
                  SEO title
                </label>

                <input
                  id="metaTitle"
                  maxLength={200}
                  value={form.metaTitle}
                  onChange={(event) =>
                    update("metaTitle", event.target.value)
                  }
                  placeholder="SEO title"
                  style={inputStyle}
                />
              </div>

              <div style={{ marginBottom: "18px" }}>
                <label htmlFor="metaDescription" style={labelStyle}>
                  Meta description
                </label>

                <textarea
                  id="metaDescription"
                  rows={3}
                  maxLength={320}
                  value={form.metaDescription}
                  onChange={(event) =>
                    update("metaDescription", event.target.value)
                  }
                  placeholder="SEO description"
                  style={{
                    ...inputStyle,
                    resize: "vertical",
                  }}
                />
              </div>

              <div style={{ marginBottom: "18px" }}>
                <label htmlFor="keywords" style={labelStyle}>
                  SEO keywords
                </label>

                <input
                  id="keywords"
                  value={form.keywords}
                  onChange={(event) =>
                    update("keywords", event.target.value)
                  }
                  placeholder="B2B sourcing, procurement, business growth"
                  style={inputStyle}
                />
              </div>

              <div>
                <label htmlFor="tags" style={labelStyle}>
                  Article tags
                </label>

                <input
                  id="tags"
                  value={form.tags}
                  onChange={(event) =>
                    update("tags", event.target.value)
                  }
                  placeholder="Suppliers, Marketing, Business"
                  style={inputStyle}
                />
              </div>
            </div>

            {/* ERROR */}
            {error && (
              <p
                role="alert"
                style={{
                  color: "#C2410C",
                  background: "#FFF7ED",
                  border: "1px solid #FED7AA",
                  borderRadius: "9px",
                  padding: "13px",
                  lineHeight: 1.7,
                  overflowWrap: "anywhere",
                  marginBottom: "18px",
                }}
              >
                {error}
              </p>
            )}

            {/* BUTTONS */}
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: "12px",
                marginTop: "25px",
              }}
            >
              <button
                type="submit"
                disabled={saving}
                style={{
                  ...primaryButtonStyle,
                  flex: 1,
                  minWidth: "180px",
                  background: saving ? "#93C5FD" : "#2563EB",
                  cursor: saving ? "wait" : "pointer",
                }}
              >
                {saving ? "Updating blog..." : "Save Changes"}
              </button>

              <Link
                href="/admin/blogs"
                style={{
                  ...primaryButtonStyle,
                  background: "#E2E8F0",
                  color: "#1E3A8A",
                  textDecoration: "none",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                Cancel
              </Link>

              {blog.slug && (
                <a
                  href={`/blogs/${blog.slug}`}
                  target="_blank"
                  rel="noreferrer"
                  style={{
                    ...primaryButtonStyle,
                    background: "#172554",
                    textDecoration: "none",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  View Blog ↗
                </a>
              )}
            </div>

            {saving && (
              <p
                style={{
                  textAlign: "center",
                  color: "#EA580C",
                  fontSize: "13px",
                  marginTop: "15px",
                }}
              >
                Please keep this page open while your blog is updating.
              </p>
            )}
          </form>
        </div>
      </section>
    </main>
  );
}
