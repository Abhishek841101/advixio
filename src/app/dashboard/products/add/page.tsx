"use client";
import {
  FormEvent,
  useEffect,
  useState,
  useRef,
} from "react";
// import {
//   FormEvent,
//   useEffect,
//   useState,
// } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { compressImageForUpload } from "@/lib/imageCompression";
import { gzipFileForUpload } from "@/lib/fileCompression";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:5000/api";

console.log("API URL BEING USED:", API_URL);

type Specification = {
  label: string;
  value: string;
};

type CustomField = {
  name: string;
  value: string;
};

type Category = {
  name: string;
  slug: string;
};

type BulkImportProgress = {
  total: number;
  processed: number;
  created: number;
  skipped: number;
  failed: number;
};

type BulkImportResult = {
  row: number;
  name?: string;
  status: "created" | "skipped" | "failed";
  productId?: string;
  imageCount?: number;
  message?: string;
};

type BulkImportStatusResponse = {
  success: boolean;
  message?: string;
  status: "queued" | "processing" | "completed" | "failed";
  progress?: BulkImportProgress;
  errorMessage?: string;
  results?: BulkImportResult[];
  errorReport?: {
    filename: string;
    mimeType: string;
    base64: string;
  };
};

type BulkCreatedProduct = {
  productId: string;
  name: string;
  row: number;
  imageCount?: number;
};

type BulkPhoto = {
  id: string;
  file: File;
  previewUrl: string;
  productId: string | null;
  status: "pending" | "uploaded" | "error";
  url?: string;
  error?: string;
};

type BulkImageUploadResult = {
  index: number;
  originalName?: string;
  url?: string;
  error?: string;
};

type BulkImageAssignResult = {
  productId: string;
  success: boolean;
  added: number;
  skipped: number;
  message?: string;
};

export default function AddProductPage() {
  const router = useRouter();
  const excelInputRef = useRef<HTMLInputElement>(null);

  const [importing, setImporting] = useState(false);
  const [importProgress, setImportProgress] =
    useState<BulkImportProgress | null>(null);
  const [bulkImportNotice, setBulkImportNotice] = useState("");

  const bulkImageInputRef = useRef<HTMLInputElement>(null);
  const bulkPhotoTargetRef = useRef<string | null>(null);

  const [bulkProducts, setBulkProducts] =
    useState<BulkCreatedProduct[]>([]);
  const [bulkPhotos, setBulkPhotos] =
    useState<BulkPhoto[]>([]);
  const [bulkImageBusy, setBulkImageBusy] = useState(false);
  const [bulkImageMessage, setBulkImageMessage] = useState("");
  const [bulkImageProgress, setBulkImageProgress] = useState({
    done: 0,
    total: 0,
  });
  const [bulkPhotoDragId, setBulkPhotoDragId] =
    useState<string | null>(null);
  const [bulkPhotoDropTarget, setBulkPhotoDropTarget] =
    useState<string | null>(null);
  const [bulkPhotoDragActive, setBulkPhotoDragActive] =
    useState(false);

  // Products that still have a free photo slot (images imported
  // from Excel count toward the 3-image limit).
  const bulkPhotoProducts = bulkProducts.filter(
    (product) =>
      Math.min(3, Math.max(0, product.imageCount || 0)) < 3
  );

  // =========================================================
  // HARD-CODED CATEGORIES
  // Backend se category fetch nahi hogi.
  // Frontend slug bhejega.
  // Backend slug ko MongoDB ObjectId me resolve karega.
  // =========================================================

  const categories: Category[] = [
    {
      name: "Industrial Machinery",
      slug: "industrial-machinery",
    },
    {
      name: "Automobile & Auto Parts",
      slug: "automobile-auto-parts",
    },
    {
      name: "Electrical & Electronics",
      slug: "electrical-electronics",
    },
    {
      name: "Construction & Building Materials",
      slug: "construction-building-materials",
    },
    {
      name: "Tools & Hardware",
      slug: "tools-hardware",
    },
    {
      name: "Safety & Security",
      slug: "safety-security",
    },
    {
      name: "Agriculture & Farming",
      slug: "agriculture-farming",
    },
    {
      name: "Food Processing Machinery",
      slug: "food-processing-machinery",
    },
    {
      name: "Packaging & Printing",
      slug: "packaging-printing",
    },
    {
      name: "Chemicals",
      slug: "chemicals",
    },
    {
      name: "Pharmaceuticals & Medical",
      slug: "pharmaceuticals-medical",
    },
    {
      name: "Textiles & Garments",
      slug: "textiles-garments",
    },
    {
      name: "Plastic & Rubber",
      slug: "plastic-rubber",
    },
    {
      name: "Metals & Metal Products",
      slug: "metals-metal-products",
    },
    {
      name: "Welding & Fabrication",
      slug: "welding-fabrication",
    },
    {
      name: "Pumps & Motors",
      slug: "pumps-motors",
    },
    {
      name: "Valves & Pipes",
      slug: "valves-pipes",
    },
    {
      name: "HVAC & Refrigeration",
      slug: "hvac-refrigeration",
    },
    {
      name: "Material Handling",
      slug: "material-handling",
    },
    {
      name: "Laboratory Equipment",
      slug: "laboratory-equipment",
    },
    {
      name: "Renewable Energy",
      slug: "renewable-energy",
    },
    {
      name: "Batteries & Power Solutions",
      slug: "batteries-power-solutions",
    },
    {
      name: "IT & Computer Hardware",
      slug: "it-computer-hardware",
    },
    {
      name: "Telecommunication",
      slug: "telecommunication",
    },
    {
      name: "Office Supplies & Equipment",
      slug: "office-supplies-equipment",
    },
    {
      name: "Furniture",
      slug: "furniture",
    },
    {
      name: "Home Appliances",
      slug: "home-appliances",
    },
    {
      name: "Industrial Automation",
      slug: "industrial-automation",
    },
    {
      name: "Robotics",
      slug: "robotics",
    },
    {
      name: "Instrumentation & Control",
      slug: "instrumentation-control",
    },
    {
      name: "Material & Handling Equipment",
      slug: "material-handling-equipment",
    },
    {
      name: "Cleaning & Maintenance",
      slug: "cleaning-maintenance",
    },
    {
      name: "Water Treatment & Waste Management",
      slug: "water-treatment-waste-management",
    },
    {
      name: "Mining & Quarrying",
      slug: "mining-quarrying",
    },
    {
      name: "Petroleum & Oil Equipment",
      slug: "petroleum-oil-equipment",
    },
    {
      name: "Renewable & Environmental Solutions",
      slug: "renewable-environmental-solutions",
    },
    {
      name: "Woodworking Machinery",
      slug: "woodworking-machinery",
    },
    {
      name: "Glass & Ceramics",
      slug: "glass-ceramics",
    },
    {
      name: "Leather & Footwear",
      slug: "leather-footwear",
    },
    {
      name: "Paper & Pulp",
      slug: "paper-pulp",
    },
    {
      name: "Hospitality & Hotel Supplies",
      slug: "hospitality-hotel-supplies",
    },
    {
      name: "Restaurant & Commercial Kitchen",
      slug: "restaurant-commercial-kitchen",
    },
    {
      name: "Medical & Hospital Equipment",
      slug: "medical-hospital-equipment",
    },
    {
      name: "Beauty & Personal Care",
      slug: "beauty-personal-care",
    },
    {
      name: "Gems, Jewellery & Handicrafts",
      slug: "gems-jewellery-handicrafts",
    },
    {
      name: "Apparel & Fashion",
      slug: "apparel-fashion",
    },
    {
      name: "Sports & Fitness",
      slug: "sports-fitness",
    },
    {
      name: "Toys & Games",
      slug: "toys-games",
    },
    {
      name: "Electrical Cables & Wires",
      slug: "electrical-cables-wires",
    },
    {
      name: "Industrial Supplies",
      slug: "industrial-supplies",
    },
  ];

  // =========================================================
  // STATE
  // =========================================================

  const [name, setName] = useState("");

  const [shortDescription, setShortDescription] =
    useState("");

  const [description, setDescription] =
    useState("");

  const [category, setCategory] =
    useState("");

  const [subcategory, setSubcategory] =
    useState("");

  const [brand, setBrand] =
    useState("");

  const [model, setModel] =
    useState("");

  const [price, setPrice] =
    useState("");

  const [unit, setUnit] =
    useState("Piece");

  const [specifications, setSpecifications] =
    useState<Specification[]>([]);

  const [customFields, setCustomFields] =
    useState<CustomField[]>([]);

  const [companyName, setCompanyName] =
    useState("");

  const [city, setCity] =
    useState("");

  const [state, setState] =
    useState("");

  const [images, setImages] =
    useState<File[]>([]);

  const [imagePreviews, setImagePreviews] =
    useState<string[]>([]);

  const [loading, setLoading] =
    useState(false);

  const [error, setError] =
    useState("");

  // =========================================================
  // USER
  // =========================================================

  const loadUser = () => {
    const storedUser =
      localStorage.getItem("advixio_user");

    if (!storedUser) return;

    try {
      const user = JSON.parse(storedUser);

      setCompanyName(
        user.companyName || ""
      );

      setCity(
        user.city || ""
      );

      setState(
        user.state || ""
      );
    } catch (error) {
      console.error(
        "Invalid user data:",
        error
      );
    }
  };

  // =========================================================
  // LOAD USER
  // =========================================================

  useEffect(() => {
    // Hydrate user details from localStorage after mount (SSR-safe).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadUser();

    return () => {
      imagePreviews.forEach((preview) => {
        URL.revokeObjectURL(preview);
      });
    };
  }, []);

  // Restore products created by a previous bulk import that still
  // need photos (for example after a page refresh).
  useEffect(() => {
    try {
      const stored = localStorage.getItem(
        "advixio_pending_bulk_products"
      );

      if (!stored) return;

      const parsed = JSON.parse(stored) as BulkCreatedProduct[];

      if (
        Array.isArray(parsed) &&
        parsed.length > 0 &&
        parsed.every(
          (item) =>
            item &&
            typeof item.productId === "string" &&
            typeof item.name === "string"
        )
      ) {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setBulkProducts(parsed);
        setBulkImportNotice(
          `${parsed.length} imported product(s) are waiting for photos.`
        );
      }
    } catch (error) {
      console.error(
        "Invalid pending bulk products:",
        error
      );
    }
  }, []);

  // =========================================================
  // SPECIFICATIONS
  // =========================================================

  const addSpecification = () => {
    setSpecifications((previous) => [
      ...previous,
      {
        label: "",
        value: "",
      },
    ]);
  };

  const removeSpecification = (
    index: number
  ) => {
    setSpecifications((previous) =>
      previous.filter(
        (_, i) => i !== index
      )
    );
  };

  const updateSpecification = (
    index: number,
    key: keyof Specification,
    value: string
  ) => {
    setSpecifications((previous) =>
      previous.map((item, i) =>
        i === index
          ? {
              ...item,
              [key]: value,
            }
          : item
      )
    );
  };

  // =========================================================
  // CUSTOM FIELDS
  // =========================================================

  const addCustomField = () => {
    setCustomFields((previous) => [
      ...previous,
      {
        name: "",
        value: "",
      },
    ]);
  };

  const removeCustomField = (
    index: number
  ) => {
    setCustomFields((previous) =>
      previous.filter(
        (_, i) => i !== index
      )
    );
  };

  const updateCustomField = (
    index: number,
    key: keyof CustomField,
    value: string
  ) => {
    setCustomFields((previous) =>
      previous.map((item, i) =>
        i === index
          ? {
              ...item,
              [key]: value,
            }
          : item
      )
    );
  };

  // =========================================================
  // IMAGES
  // =========================================================

  const handleImageChange = (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = Array.from(
      event.target.files || []
    );

    if (!files.length) return;

    setError("");

    const remaining = Math.max(0, 3 - images.length);

    if (remaining === 0) {
      setError(
        "You can upload maximum 3 images."
      );

      event.target.value = "";

      return;
    }

    if (files.length > remaining) {
      setError(
        `You can add ${remaining} more image(s). Maximum 3 images per product.`
      );

      event.target.value = "";

      return;
    }

    const invalidFile = files.find(
      (file) =>
        !file.type.startsWith("image/")
    );

    if (invalidFile) {
      setError(
        "Only image files are allowed."
      );

      event.target.value = "";

      return;
    }

    const tooLarge = files.find(
      (file) =>
        file.size > 5 * 1024 * 1024
    );

    if (tooLarge) {
      setError(
        "Each image must be less than 5MB."
      );

      event.target.value = "";

      return;
    }

    const previews = files.map((file) =>
      URL.createObjectURL(file)
    );

    setImages((previous) => [...previous, ...files]);

    setImagePreviews((previous) => [
      ...previous,
      ...previews,
    ]);

    event.target.value = "";
  };

  const removeImage = (
    index: number
  ) => {
    setImages((previous) =>
      previous.filter(
        (_, i) => i !== index
      )
    );

    setImagePreviews((previous) => {
      const preview =
        previous[index];

      if (preview) {
        URL.revokeObjectURL(preview);
      }

      return previous.filter(
        (_, i) => i !== index
      );
    });
  };

  // =========================================================
  // SUBMIT
  // =========================================================
  // =========================================================
  // BULK UPLOAD HELPERS
  // =========================================================

  const downloadBase64File = (
    base64: string,
    filename: string,
    mimeType: string
  ) => {
    const byteCharacters = atob(base64);
    const byteNumbers = new Array(byteCharacters.length);

    for (let i = 0; i < byteCharacters.length; i++) {
      byteNumbers[i] = byteCharacters.charCodeAt(i);
    }

    const blob = new Blob([new Uint8Array(byteNumbers)], {
      type:
        mimeType ||
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const handleDownloadTemplate = async () => {
    const token = localStorage.getItem("advixio_token");

    if (!token) {
      window.location.href = "/login";
      return;
    }

    try {
      setError("");

      const response = await fetch(
        `${API_URL}/products/bulk-upload/template`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (response.status === 401) {
        localStorage.removeItem("advixio_token");
        localStorage.removeItem("advixio_user");
        window.location.href = "/login";
        return;
      }

      if (!response.ok) {
        let message = `Failed to download template (${response.status}).`;
        const contentType = response.headers.get("content-type") || "";

        if (contentType.includes("application/json")) {
          const data = await response.json().catch(() => null);
          if (data?.message) message = data.message;
        } else {
          const text = await response.text().catch(() => "");
          if (text && text.length < 200) message = text;
        }

        throw new Error(message);
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;
      link.download = "bulk-product-upload-template.xlsx";
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Failed to download template."
      );
    }
  };

  const pollBulkUploadJob = async (
    jobId: string,
    token: string
  ): Promise<BulkImportStatusResponse | null> => {
    const pollIntervalMs = 2000;
    const maxAttempts = 900;

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      const response = await fetch(
        `${API_URL}/products/bulk-upload/${jobId}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (response.status === 401) {
        localStorage.removeItem("advixio_token");
        localStorage.removeItem("advixio_user");
        window.location.href = "/login";
        return null;
      }

      const result =
        (await response.json()) as BulkImportStatusResponse;

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Failed to fetch import status."
        );
      }

      setImportProgress(result.progress ?? null);

      if (
        result.status === "completed" ||
        result.status === "failed"
      ) {
        return result;
      }

      await new Promise((resolve) =>
        setTimeout(resolve, pollIntervalMs)
      );
    }

    throw new Error(
      "Import is taking longer than expected. Please check My Products shortly."
    );
  };

  const handleExcelImport = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];

    if (!file) return;

    setError("");

    const extension = file.name
      .split(".")
      .pop()
      ?.toLowerCase();

    if (!["xlsx", "xls"].includes(extension || "")) {
      setError("Please select a valid Excel file (.xlsx or .xls).");
      event.target.value = "";
      return;
    }

    const token = localStorage.getItem("advixio_token");

    if (!token) {
      window.location.href = "/login";
      return;
    }

    try {
      setImporting(true);
      setImportProgress(null);

      const { file: uploadFile, compressed } =
        await gzipFileForUpload(file);

      if (compressed) {
        console.log(
          `Excel compressed before upload: ${file.size} -> ${uploadFile.size} bytes`
        );
      }

      const formData = new FormData();
      formData.append("file", uploadFile, file.name);

      const response = await fetch(
        `${API_URL}/products/bulk-upload`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
          body: formData,
        }
      );

      const result = await response.json();

      console.log("BULK EXCEL UPLOAD RESPONSE:", result);

      if (response.status === 401) {
        localStorage.removeItem("advixio_token");
        localStorage.removeItem("advixio_user");
        window.location.href = "/login";
        return;
      }

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Excel upload failed."
        );
      }

      const jobId = result.jobId as string | undefined;

      if (!jobId) {
        throw new Error("Import job was not created.");
      }

      const finalResult = await pollBulkUploadJob(jobId, token);

      if (!finalResult) return;

      if (finalResult.status === "failed") {
        throw new Error(
          finalResult.errorMessage || "Excel import failed."
        );
      }

      const progress = finalResult.progress;

      const created = progress?.created ?? 0;
      const skipped = progress?.skipped ?? 0;
      const failed = progress?.failed ?? 0;

      const createdProducts = (finalResult.results || [])
        .flatMap((item) => {
          if (
            item.status !== "created" ||
            !item.productId
          ) {
            return [];
          }

          return [
            {
              productId: item.productId,
              name: item.name || "Product",
              row: item.row,
              imageCount: Math.min(
                3,
                Math.max(0, item.imageCount || 0)
              ),
            },
          ];
        })
        .sort((a, b) => a.row - b.row);

      const withExcelPhotos = createdProducts.filter(
        (product) => (product.imageCount || 0) >= 3
      ).length;
      const needingPhotos =
        createdProducts.length - withExcelPhotos;

      setBulkImportNotice(
        [
          `Bulk import completed. Created: ${created} · Skipped: ${skipped} · Failed: ${failed}.`,
          withExcelPhotos > 0
            ? `${withExcelPhotos} product(s) already have photos from Excel.`
            : "",
          needingPhotos > 0
            ? `${needingPhotos} product(s) still need photos.`
            : "",
        ]
          .filter(Boolean)
          .join(" ")
      );

      if (finalResult.errorReport?.base64) {
        downloadBase64File(
          finalResult.errorReport.base64,
          finalResult.errorReport.filename ||
            "bulk-upload-report.xlsx",
          finalResult.errorReport.mimeType
        );
      }

      if (createdProducts.length > 0) {
        bulkPhotos.forEach((photo) => {
          URL.revokeObjectURL(photo.previewUrl);
        });

        setBulkProducts(createdProducts);
        setBulkPhotos([]);
        setBulkImageMessage("");
        setBulkImageProgress({ done: 0, total: 0 });

        if (needingPhotos > 0) {
          localStorage.setItem(
            "advixio_pending_bulk_products",
            JSON.stringify(createdProducts)
          );
        } else {
          // Every product came with its Excel photos; nothing
          // left to attach.
          localStorage.removeItem(
            "advixio_pending_bulk_products"
          );
          router.push("/dashboard/products");
          router.refresh();
        }
      } else {
        router.push("/dashboard/products");
        router.refresh();
      }
    } catch (error) {
      console.error("Excel import error:", error);

      setError(
        error instanceof Error
          ? error.message
          : "Excel upload failed."
      );
    } finally {
      setImporting(false);
      setImportProgress(null);
      event.target.value = "";
    }
  };

  // =========================================================
  // BULK PRODUCT PHOTOS
  // =========================================================

  const savePendingBulkProducts = (
    products: BulkCreatedProduct[]
  ) => {
    setBulkProducts(products);

    if (products.length > 0) {
      localStorage.setItem(
        "advixio_pending_bulk_products",
        JSON.stringify(products)
      );
    } else {
      localStorage.removeItem(
        "advixio_pending_bulk_products"
      );
    }
  };

  const autoAssignBulkPhotos = (
    photos: BulkPhoto[],
    products: BulkCreatedProduct[]
  ): BulkPhoto[] => {
    const counts = new Map<string, number>();

    // Start each product at the number of photos Excel already
    // attached, so only the free slots get filled.
    products.forEach((product) => {
      counts.set(
        product.productId,
        Math.min(
          3,
          Math.max(0, product.imageCount || 0)
        )
      );
    });

    photos.forEach((photo) => {
      if (photo.productId) {
        counts.set(
          photo.productId,
          (counts.get(photo.productId) || 0) + 1
        );
      }
    });

    let productIndex = 0;

    return photos.map((photo) => {
      if (photo.productId) return photo;

      while (productIndex < products.length) {
        const productId =
          products[productIndex].productId;
        const count = counts.get(productId) || 0;

        if (count < 3) {
          counts.set(productId, count + 1);
          return { ...photo, productId };
        }

        productIndex += 1;
      }

      return photo;
    });
  };

  const sortBulkPhotoFiles = (files: File[]): File[] =>
    [...files].sort((a, b) =>
      a.name.localeCompare(b.name, undefined, {
        numeric: true,
        sensitivity: "base",
      })
    );

  const bulkPhotoKey = (file: File) =>
    `${file.name}:${file.size}:${file.lastModified}`;

  const addBulkPhotoFiles = (incoming: File[]) => {
    if (!incoming.length || !bulkPhotoProducts.length) {
      return;
    }

    const targetProductId = bulkPhotoTargetRef.current;
    bulkPhotoTargetRef.current = null;

    const images = incoming.filter((file) =>
      file.type.startsWith("image/")
    );

    if (!images.length) {
      setBulkImageMessage(
        "Please select image files (JPG, PNG or WEBP)."
      );
      return;
    }

    const existingKeys = new Set(
      bulkPhotos.map((photo) => bulkPhotoKey(photo.file))
    );

    const unique = sortBulkPhotoFiles(images).filter(
      (file) => {
        const key = bulkPhotoKey(file);

        if (existingKeys.has(key)) return false;

        existingKeys.add(key);
        return true;
      }
    );

    const duplicates = images.length - unique.length;

    const usedSlots = targetProductId
      ? bulkPhotos.filter(
          (photo) => photo.productId === targetProductId
        ).length
      : bulkPhotos.length;

    let totalCapacity = bulkPhotoProducts.reduce(
      (sum, product) =>
        sum +
        Math.max(
          0,
          3 - Math.min(3, product.imageCount || 0)
        ),
      0
    );

    if (targetProductId) {
      const targetProduct = bulkPhotoProducts.find(
        (product) => product.productId === targetProductId
      );

      totalCapacity = Math.max(
        0,
        3 -
          Math.min(
            3,
            targetProduct?.imageCount || 0
          )
      );
    }

    const capacity = Math.max(
      0,
      totalCapacity - usedSlots
    );

    if (capacity <= 0) {
      setBulkImageMessage(
        targetProductId
          ? "That product already has 3 photos. Remove one first."
          : "All photo slots are full. Remove a photo before adding more."
      );
      return;
    }

    const accepted = unique.slice(0, capacity);

    const newPhotos: BulkPhoto[] = accepted.map(
      (file) => ({
        id: `${Date.now()}-${Math.random()
          .toString(36)
          .slice(2)}`,
        file,
        previewUrl: URL.createObjectURL(file),
        productId: null,
        status: "pending",
      })
    );

    let nextPhotos: BulkPhoto[];

    if (targetProductId) {
      const assigned = newPhotos.map((photo) => ({
        ...photo,
        productId: targetProductId,
      }));

      let insertAt = bulkPhotos.length;
      let lastIndex = -1;

      bulkPhotos.forEach((photo, index) => {
        if (photo.productId === targetProductId) {
          lastIndex = index;
        }
      });

      if (lastIndex >= 0) {
        insertAt = lastIndex + 1;
      }

      nextPhotos = [
        ...bulkPhotos.slice(0, insertAt),
        ...assigned,
        ...bulkPhotos.slice(insertAt),
      ];
    } else {
      nextPhotos = autoAssignBulkPhotos(
        [...bulkPhotos, ...newPhotos],
        bulkPhotoProducts
      );
    }

    setBulkPhotos(nextPhotos);

    const ignored = unique.length - accepted.length;
    const notes = [`${accepted.length} photo(s) added`];

    if (duplicates > 0) {
      notes.push(`${duplicates} duplicate(s) skipped`);
    }

    if (ignored > 0) {
      notes.push(
        `${ignored} ignored (maximum 3 per product)`
      );
    }

    setBulkImageMessage(`${notes.join(" · ")}.`);
  };

  const handleBulkPhotoSelect = (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = Array.from(
      event.target.files || []
    );

    event.target.value = "";

    addBulkPhotoFiles(files);
  };

  const openBulkPhotoPicker = (productId?: string) => {
    if (bulkImageBusy) return;

    bulkPhotoTargetRef.current = productId ?? null;
    bulkImageInputRef.current?.click();
  };

  const moveBulkPhotoToProduct = (
    photoId: string,
    productId: string,
    slotIndex?: number
  ) => {
    if (bulkImageBusy) return;

    const photo = bulkPhotos.find(
      (item) => item.id === photoId
    );

    if (!photo) return;

    const others = bulkPhotos.filter(
      (item) => item.id !== photoId
    );
    const productPhotos = others.filter(
      (item) => item.productId === productId
    );
    const targetProduct = bulkPhotoProducts.find(
      (product) => product.productId === productId
    );
    const excelCount = Math.min(
      3,
      Math.max(0, targetProduct?.imageCount || 0)
    );

    if (
      photo.productId !== productId &&
      productPhotos.length >= 3 - excelCount
    ) {
      setBulkImageMessage(
        "That product already has 3 photos. Remove one first."
      );
      return;
    }

    let insertAt = others.length;

    if (typeof slotIndex === "number") {
      const anchor = productPhotos[slotIndex];

      if (anchor) {
        insertAt = others.indexOf(anchor);
      } else if (productPhotos.length > 0) {
        insertAt =
          others.indexOf(
            productPhotos[productPhotos.length - 1]
          ) + 1;
      }
    } else if (productPhotos.length > 0) {
      insertAt =
        others.indexOf(
          productPhotos[productPhotos.length - 1]
        ) + 1;
    }

    setBulkPhotos([
      ...others.slice(0, insertAt),
      { ...photo, productId },
      ...others.slice(insertAt),
    ]);
    setBulkImageMessage("");
  };

  const moveBulkPhotoBy = (
    photoId: string,
    direction: -1 | 1
  ) => {
    const photo = bulkPhotos.find(
      (item) => item.id === photoId
    );

    if (!photo?.productId) return;

    const index = bulkPhotoProducts.findIndex(
      (product) =>
        product.productId === photo.productId
    );
    const target = bulkPhotoProducts[index + direction];

    if (!target) return;

    moveBulkPhotoToProduct(
      photoId,
      target.productId
    );
  };

  const setMainBulkPhoto = (photoId: string) => {
    const photo = bulkPhotos.find(
      (item) => item.id === photoId
    );

    if (!photo?.productId) return;

    moveBulkPhotoToProduct(
      photoId,
      photo.productId,
      0
    );
  };

  const removeBulkPhoto = (photoId: string) => {
    if (bulkImageBusy) return;

    setBulkPhotos((current) => {
      const photo = current.find(
        (item) => item.id === photoId
      );

      if (photo) {
        URL.revokeObjectURL(photo.previewUrl);
      }

      return current.filter(
        (item) => item.id !== photoId
      );
    });
  };

  const clearBulkPhotos = () => {
    if (bulkImageBusy) return;

    bulkPhotos.forEach((photo) => {
      URL.revokeObjectURL(photo.previewUrl);
    });

    setBulkPhotos([]);
    setBulkImageMessage("");
    setBulkImageProgress({ done: 0, total: 0 });
  };

  // Drag a photo card onto another product (or a slot) to move it.
  const handleBulkPhotoDragStart = (
    event: React.DragEvent<HTMLDivElement>,
    photoId: string
  ) => {
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", photoId);
    setBulkPhotoDragId(photoId);
  };

  const handleBulkPhotoDragEnd = () => {
    setBulkPhotoDragId(null);
    setBulkPhotoDropTarget(null);
  };

  const handleProductDragOver = (
    event: React.DragEvent<HTMLDivElement>,
    productId: string
  ) => {
    if (!bulkPhotoDragId) return;

    event.preventDefault();
    event.stopPropagation();
    event.dataTransfer.dropEffect = "move";
    setBulkPhotoDropTarget(productId);
  };

  const handleProductDrop = (
    event: React.DragEvent<HTMLDivElement>,
    productId: string,
    slotIndex?: number
  ) => {
    const photoId =
      bulkPhotoDragId ||
      event.dataTransfer.getData("text/plain");

    if (!photoId) return;

    event.preventDefault();
    event.stopPropagation();

    moveBulkPhotoToProduct(
      photoId,
      productId,
      slotIndex
    );

    setBulkPhotoDragId(null);
    setBulkPhotoDropTarget(null);
  };

  // Drag image files anywhere onto the photo panel to add them.
  const handleBulkFilesDragOver = (
    event: React.DragEvent<HTMLElement>
  ) => {
    if (!event.dataTransfer.types.includes("Files")) {
      return;
    }

    event.preventDefault();
    setBulkPhotoDragActive(true);
  };

  const handleBulkFilesDragLeave = (
    event: React.DragEvent<HTMLElement>
  ) => {
    if (
      event.currentTarget.contains(
        event.relatedTarget as Node | null
      )
    ) {
      return;
    }

    setBulkPhotoDragActive(false);
  };

  const handleBulkFilesDrop = (
    event: React.DragEvent<HTMLElement>
  ) => {
    event.preventDefault();
    setBulkPhotoDragActive(false);

    const files = Array.from(
      event.dataTransfer.files || []
    );

    if (!files.length) return;

    bulkPhotoTargetRef.current = null;
    addBulkPhotoFiles(files);
  };

  const skipBulkPhotos = () => {
    bulkPhotos.forEach((photo) => {
      URL.revokeObjectURL(photo.previewUrl);
    });

    savePendingBulkProducts([]);
    setBulkPhotos([]);
    setBulkImageMessage("");
    setBulkImageProgress({ done: 0, total: 0 });
    router.push("/dashboard/products");
    router.refresh();
  };

  const handleBulkPhotoUpload = async () => {
    const token = localStorage.getItem(
      "advixio_token"
    );

    if (!token) {
      window.location.href = "/login";
      return;
    }

    const assigned = bulkPhotos.filter(
      (photo) => photo.productId
    );

    if (!assigned.length) {
      setBulkImageMessage(
        "Select at least one photo first."
      );
      return;
    }

    const queue = assigned.filter(
      (photo) => !photo.url
    );

    setBulkImageBusy(true);
    setBulkImageMessage(
      queue.length
        ? `Preparing ${queue.length} photo(s) for upload...`
        : "Saving photos..."
    );
    setBulkImageProgress({
      done: 0,
      total: queue.length,
    });

    const uploadedUrls = new Map<string, string>();
    const failedPhotos = new Set<string>();

    assigned.forEach((photo) => {
      if (photo.url) {
        uploadedUrls.set(photo.id, photo.url);
      }
    });

    try {
      const batchSize = 6;
      const batches: BulkPhoto[][] = [];

      for (let i = 0; i < queue.length; i += batchSize) {
        batches.push(queue.slice(i, i + batchSize));
      }

      let completed = 0;

      const runBatch = async (batch: BulkPhoto[]) => {
        const compressedFiles = await Promise.all(
          batch.map((photo) =>
            compressImageForUpload(photo.file)
          )
        );

        const formData = new FormData();

        compressedFiles.forEach((file) => {
          formData.append("images", file, file.name);
        });

        const response = await fetch(
          `${API_URL}/products/bulk-images/upload`,
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${token}`,
            },
            body: formData,
          }
        );

        if (response.status === 401) {
          localStorage.removeItem("advixio_token");
          localStorage.removeItem("advixio_user");
          window.location.href = "/login";
          throw new Error(
            "Session expired. Please login again."
          );
        }

        const result = (await response.json()) as {
          success: boolean;
          message?: string;
          results?: BulkImageUploadResult[];
        };

        if (!response.ok) {
          throw new Error(
            result.message || "Image upload failed."
          );
        }

        if (!result.results?.length) {
          throw new Error(
            result.message || "Image upload failed."
          );
        }

        result.results.forEach((item) => {
          const photo = batch[item.index];

          if (!photo) return;

          if (item.url) {
            uploadedUrls.set(photo.id, item.url);
          } else {
            failedPhotos.add(photo.id);
          }
        });

        setBulkPhotos((current) =>
          current.map((photo) => {
            const url = uploadedUrls.get(photo.id);

            if (url) {
              return {
                ...photo,
                status: "uploaded",
                url,
                error: undefined,
              };
            }

            if (failedPhotos.has(photo.id)) {
              return {
                ...photo,
                status: "error",
                error: "Upload failed",
              };
            }

            return photo;
          })
        );

        completed += batch.length;

        setBulkImageProgress({
          done: completed,
          total: queue.length,
        });
        setBulkImageMessage(
          `Uploading photos... ${completed}/${queue.length}`
        );
      };

      // Two batches in parallel keeps large selections fast
      // without flooding the API.
      const concurrency = 2;
      let nextBatch = 0;

      const workers = Array.from(
        {
          length: Math.min(
            concurrency,
            batches.length
          ),
        },
        async () => {
          while (nextBatch < batches.length) {
            const index = nextBatch;
            nextBatch += 1;
            await runBatch(batches[index]);
          }
        }
      );

      await Promise.all(workers);

      setBulkPhotos((current) =>
        current.map((photo) => {
          const url = uploadedUrls.get(photo.id);

          if (url) {
            return {
              ...photo,
              status: "uploaded",
              url,
              error: undefined,
            };
          }

          if (failedPhotos.has(photo.id)) {
            return {
              ...photo,
              status: "error",
              error: "Upload failed",
            };
          }

          return photo;
        })
      );

      if (failedPhotos.size > 0) {
        setBulkImageMessage(
          `${failedPhotos.size} photo(s) failed to upload. Please retry.`
        );
        return;
      }

      const assignments = bulkProducts
        .map((product) => ({
          productId: product.productId,
          images: assigned
            .filter(
              (photo) =>
                photo.productId ===
                product.productId
            )
            .map((photo) =>
              uploadedUrls.get(photo.id)
            )
            .filter(
              (url): url is string => Boolean(url)
            ),
        }))
        .filter(
          (assignment) =>
            assignment.images.length > 0
        );

      if (!assignments.length) {
        setBulkImageMessage(
          "No photos were assigned to products."
        );
        return;
      }

      setBulkImageMessage(
        "Attaching photos to products..."
      );

      let attached = 0;
      let failedAssignments = 0;

      const assignChunkSize = 25;

      for (
        let i = 0;
        i < assignments.length;
        i += assignChunkSize
      ) {
        const chunk = assignments.slice(
          i,
          i + assignChunkSize
        );

        const response = await fetch(
          `${API_URL}/products/bulk-images/assign`,
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              assignments: chunk,
            }),
          }
        );

        if (response.status === 401) {
          localStorage.removeItem("advixio_token");
          localStorage.removeItem("advixio_user");
          window.location.href = "/login";
          throw new Error(
            "Session expired. Please login again."
          );
        }

        const result = (await response.json()) as {
          success: boolean;
          message?: string;
          results?: BulkImageAssignResult[];
        };

        if (!response.ok) {
          throw new Error(
            result.message ||
              "Failed to attach photos."
          );
        }

        (result.results || []).forEach((item) => {
          if (item.success) {
            attached += 1;
          } else {
            failedAssignments += 1;
          }
        });
      }

      if (failedAssignments > 0) {
        setBulkImageMessage(
          `Photos attached to ${attached} product(s); ${failedAssignments} product(s) failed.`
        );
        return;
      }

      bulkPhotos.forEach((photo) => {
        URL.revokeObjectURL(photo.previewUrl);
      });

      savePendingBulkProducts([]);
      setBulkPhotos([]);
      setBulkImageProgress({ done: 0, total: 0 });

      alert(
        `Photos attached to ${attached} product(s).`
      );

      router.push("/dashboard/products");
      router.refresh();
    } catch (error) {
      console.error(
        "Bulk photo upload error:",
        error
      );

      setBulkImageMessage(
        error instanceof Error
          ? error.message
          : "Bulk photo upload failed."
      );
    } finally {
      setBulkImageBusy(false);
    }
  };

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    setError("");

    // -------------------------------------------------------
    // VALIDATION
    // -------------------------------------------------------

    if (!name.trim()) {
      setError(
        "Product name is required."
      );

      return;
    }

    if (!category) {
      setError(
        "Please select a category."
      );

      return;
    }

    if (!images.length) {
      setError(
        "Please upload at least one product image."
      );

      return;
    }

    if (images.length > 3) {
      setError(
        "You can upload maximum 3 images."
      );

      return;
    }

    // -------------------------------------------------------
    // TOKEN
    // -------------------------------------------------------

    const token =
      localStorage.getItem(
        "advixio_token"
      );

    if (!token) {
      window.location.href =
        "/login";

      return;
    }

    try {
      setLoading(true);

      // =====================================================
      // CLEAN SPECIFICATIONS
      // =====================================================

      const cleanedSpecifications =
        specifications
          .map((item) => ({
            label: item.label.trim(),
            value: item.value.trim(),
          }))
          .filter(
            (item) =>
              item.label.length > 0 &&
              item.value.length > 0
          );

      // =====================================================
      // CLEAN CUSTOM FIELDS
      // =====================================================

      const cleanedCustomFields =
        customFields
          .map((item) => ({
            name: item.name.trim(),
            value: item.value.trim(),
          }))
          .filter(
            (item) =>
              item.name.length > 0 &&
              item.value.length > 0
          );

      // =====================================================
      // DEBUG
      // =====================================================

      console.log(
        "========================================"
      );

      console.log(
        "SELECTED CATEGORY SLUG:",
        category
      );

      console.log(
        "SPECIFICATIONS PAYLOAD:",
        cleanedSpecifications
      );

      console.log(
        "CUSTOM FIELDS PAYLOAD:",
        cleanedCustomFields
      );

      console.log(
        "CUSTOM FIELDS JSON:",
        JSON.stringify(
          cleanedCustomFields,
          null,
          2
        )
      );

      // =====================================================
      // FORM DATA
      // =====================================================

      const formData =
        new FormData();

      formData.append(
        "name",
        name.trim()
      );

      formData.append(
        "shortDescription",
        shortDescription.trim()
      );

      formData.append(
        "description",
        description.trim()
      );

      // IMPORTANT:
      // category = slug
      // Example:
      // industrial-machinery

      formData.append(
        "category",
        category
      );

      formData.append(
        "subcategory",
        subcategory.trim()
      );

      formData.append(
        "brand",
        brand.trim()
      );

      formData.append(
        "model",
        model.trim()
      );

      formData.append(
        "price",
        price.trim()
      );

      formData.append(
        "unit",
        unit.trim() || "Piece"
      );

      // =====================================================
      // SPECIFICATIONS
      // =====================================================

      formData.append(
        "specifications",
        JSON.stringify(
          cleanedSpecifications
        )
      );

      // =====================================================
      // CUSTOM FIELDS
      // =====================================================

      formData.append(
        "customFields",
        JSON.stringify(
          cleanedCustomFields
        )
      );

      // =====================================================
      // BUSINESS
      // =====================================================

      formData.append(
        "companyName",
        companyName.trim()
      );

      // =====================================================
      // LOCATION
      // =====================================================

      const locationData = {
        city: city.trim(),
        state: state.trim(),
        country: "India",
      };

      formData.append(
        "location",
        JSON.stringify(
          locationData
        )
      );

      // =====================================================
      // IMAGES
      // =====================================================

      images.forEach((file) => {
        formData.append(
          "images",
          file
        );
      });

      // =====================================================
      // FORMDATA DEBUG
      // =====================================================

      console.log(
        "========== FORMDATA DEBUG =========="
      );

      for (const [
        key,
        value,
      ] of formData.entries()) {
        if (value instanceof File) {
          console.log(
            key,
            "FILE:",
            value.name,
            value.type,
            value.size
          );
        } else {
          console.log(
            key,
            ":",
            value
          );
        }
      }

      // =====================================================
      // API
      // =====================================================

      console.log(
        "POST URL:",
        `${API_URL}/products`
      );

      const response =
        await fetch(
          `${API_URL}/products`,
          {
            method: "POST",

            headers: {
              Authorization:
                `Bearer ${token}`,
            },

            body: formData,
          }
        );

      // =====================================================
      // RESPONSE
      // =====================================================

      const result =
        await response.json();

      console.log(
        "========== CREATE PRODUCT RESPONSE =========="
      );

      console.log(
        result
      );

      // =====================================================
      // UNAUTHORIZED
      // =====================================================

      if (
        response.status === 401
      ) {
        localStorage.removeItem(
          "advixio_token"
        );

        localStorage.removeItem(
          "advixio_user"
        );

        window.location.href =
          "/login";

        return;
      }

      // =====================================================
      // ERROR
      // =====================================================

      if (
        !response.ok ||
        !result.success
      ) {
        throw new Error(
          result.message ||
            "Failed to create product."
        );
      }

      // =====================================================
      // SUCCESS
      // =====================================================

      console.log(
        "========================================"
      );

      console.log(
        "PRODUCT CREATED SUCCESSFULLY"
      );

      console.log(
        "PRODUCT:",
        result.data
      );

      console.log(
        "CATEGORY:",
        result.data?.category
      );

      console.log(
        "SPECIFICATIONS FROM API:",
        result.data?.specifications
      );

      console.log(
        "CUSTOM FIELDS FROM API:",
        result.data?.customFields
      );

      console.log(
        "SPECIFICATION COUNT:",
        result.data?.specifications?.length
      );

      console.log(
        "CUSTOM FIELD COUNT:",
        result.data?.customFields?.length
      );

      console.log(
        "========================================"
      );

      router.push(
        "/dashboard/products"
      );

      router.refresh();

    } catch (error) {
      console.error(
        "Create product error:",
        error
      );

      setError(
        error instanceof Error
          ? error.message
          : "Failed to create product."
      );

    } finally {
      setLoading(false);
    }
  };

  // =========================================================
  // UI
  // =========================================================

  return (
    <>
      <style jsx>{`
        .product-page {
          width: 100%;
        }

        .product-container {
          width: 100%;
          max-width: 1120px;
          margin: 0 auto;
        }

        /* =====================================
           BULK IMPORT BAR
        ===================================== */

        .product-import-bar {
          display: flex;
          align-items: center;
          gap: 14px;
          flex-wrap: wrap;
          padding: 14px 16px;
          margin-bottom: 18px;
          border: 1px solid #BFDBFE;
          border-radius: 14px;
          background: #F8FBFF;
        }

        .product-import-icon {
          display: grid;
          place-items: center;
          width: 38px;
          height: 38px;
          flex: none;
          border-radius: 10px;
          background: #FFEDD5;
          color: #EA580C;
          font-size: 18px;
          font-weight: 800;
        }

        .product-import-copy {
          flex: 1 1 300px;
          min-width: 0;
        }

        .product-import-copy strong {
          display: block;
          font-size: 12px;
          color: #1E3A8A;
        }

        .product-import-copy span {
          display: block;
          margin-top: 2px;
          font-size: 11px;
          line-height: 1.6;
          color: #2563EB;
        }

        .product-import-actions {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
        }

        /* =====================================
           IMPORT STATUS / NOTICE
        ===================================== */

        .import-status {
          margin: 0 0 18px;
          padding: 14px 16px;
          border: 1px solid #BFDBFE;
          border-radius: 14px;
          background: #F8FBFF;
        }

        .import-status-title {
          margin: 0 0 8px;
          font-size: 12px;
          font-weight: 700;
          color: #1E3A8A;
        }

        .import-status-counts {
          margin: 8px 0 0;
          font-size: 11px;
          color: #2563EB;
        }

        .import-progress-bar {
          width: 100%;
          height: 8px;
          appearance: none;
          border-radius: 999px;
          overflow: hidden;
        }

        .import-progress-bar::-webkit-progress-bar {
          background: #EFF6FF;
          border-radius: 999px;
        }

        .import-progress-bar::-webkit-progress-value {
          background: #EA580C;
          border-radius: 999px;
        }

        .import-progress-bar::-moz-progress-bar {
          background: #EA580C;
          border-radius: 999px;
        }

        .import-notice {
          margin: 0 0 18px;
          padding: 12px 16px;
          border: 1px solid #BBF7D0;
          border-radius: 14px;
          background: #F0FDF4;
          color: #166534;
          font-size: 12px;
          line-height: 1.6;
        }

        /* =====================================
           BULK PHOTO BOARD
        ===================================== */

        .bulk-photos {
          position: relative;
          margin: 0 0 20px;
          padding: 20px;
          border: 1px solid #BFDBFE;
          border-radius: 16px;
          background: #FFFFFF;
          box-shadow: 0 4px 18px rgba(23, 37, 84, 0.03);
          transition:
            border-color 0.15s ease,
            background 0.15s ease,
            box-shadow 0.15s ease;
        }

        .bulk-photos.drag-active {
          border-color: #EA580C;
          background: #FFF7ED;
          box-shadow: 0 0 0 3px rgba(234, 88, 12, 0.12);
        }

        .bulk-photos-drop-hint {
          position: absolute;
          inset: 8px;
          z-index: 5;
          display: grid;
          place-items: center;
          border: 2px dashed #EA580C;
          border-radius: 12px;
          background: rgba(255, 247, 237, 0.94);
          color: #C2410C;
          font-size: 13px;
          font-weight: 700;
          pointer-events: none;
        }

        .bulk-photos-head {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 16px;
          flex-wrap: wrap;
          margin-bottom: 16px;
        }

        .bulk-photos-head h2 {
          margin: 0 0 4px;
          font-size: 16px;
          color: #1E3A8A;
        }

        .bulk-photos-head p {
          margin: 0;
          max-width: 640px;
          font-size: 11px;
          line-height: 1.6;
          color: #2563EB;
        }

        .bulk-photos-actions {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
        }

        .bulk-photos-message {
          margin: 0 0 12px;
          padding: 10px 12px;
          border-radius: 10px;
          background: #EFF6FF;
          color: #1E3A8A;
          font-size: 11px;
        }

        .bulk-photos-message.error {
          background: #FFF7ED;
          color: #C2410C;
        }

        .bulk-photos .import-progress-bar {
          margin-bottom: 12px;
        }

        .bulk-photos-list {
          display: grid;
          grid-template-columns:
            repeat(2, minmax(0, 1fr));
          gap: 12px;
        }

        .bulk-photo-product {
          border: 1px solid #DBEAFE;
          border-radius: 12px;
          padding: 12px;
          background: #F8FBFF;
          transition:
            border-color 0.15s ease,
            box-shadow 0.15s ease;
        }

        .bulk-photo-product.drag-over {
          border-color: #EA580C;
          background: #FFF7ED;
          box-shadow: 0 0 0 2px rgba(234, 88, 12, 0.16);
        }

        .bulk-photo-product-info {
          display: grid;
          grid-template-columns: minmax(0, 1fr) auto auto;
          align-items: center;
          gap: 8px;
          margin-bottom: 8px;
        }

        .bulk-photo-product-info strong {
          min-width: 0;
          font-size: 12px;
          color: #1E3A8A;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .bulk-photo-product-info span {
          flex: 0 0 auto;
          font-size: 10px;
          color: #2563EB;
          white-space: nowrap;
        }

        .bulk-photo-add {
          display: grid;
          place-items: center;
          width: 26px;
          height: 26px;
          padding: 0;
          border: 1px solid #BFDBFE;
          border-radius: 50%;
          background: #FFFFFF;
          color: #EA580C;
          font-size: 17px;
          line-height: 1;
          cursor: pointer;
        }

        .bulk-photo-add:hover:not(:disabled) {
          background: #FFF7ED;
          border-color: #EA580C;
        }

        .bulk-photo-add:disabled {
          opacity: 0.4;
          cursor: not-allowed;
        }

        .bulk-photo-slots {
          display: grid;
          grid-template-columns:
            repeat(3, minmax(0, 1fr));
          gap: 8px;
        }

        .bulk-photo-slot {
          position: relative;
          aspect-ratio: 1 / 1;
          border: 1px solid #BFDBFE;
          border-radius: 9px;
          overflow: hidden;
          background: #FFFFFF;
          cursor: grab;
        }

        .bulk-photo-slot.dragging {
          opacity: 0.35;
        }

        .bulk-photo-slot img {
          display: block;
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        .bulk-photo-slot.empty {
          display: grid;
          place-items: center;
          border-style: dashed;
          background: #EFF6FF;
          color: #93C5FD;
          font-size: 20px;
          cursor: default;
        }

        .bulk-photo-main-badge {
          position: absolute;
          top: 4px;
          left: 4px;
          padding: 2px 6px;
          border-radius: 999px;
          background: #EA580C;
          color: #FFFFFF;
          font-size: 9px;
          font-weight: 700;
          pointer-events: none;
        }

        .bulk-photo-slot.uploaded {
          border-color: #86EFAC;
        }

        .bulk-photo-slot.error {
          border-color: #FDBA74;
        }

        .bulk-photo-controls {
          position: absolute;
          inset: auto 0 0 0;
          display: flex;
          flex-wrap: wrap;
          justify-content: center;
          gap: 4px;
          padding: 4px;
          background: rgba(15, 23, 42, 0.62);
          opacity: 0;
          transition: opacity 0.15s ease;
        }

        @media (hover: none) {
          .bulk-photo-controls {
            opacity: 1;
          }
        }

        .bulk-photo-slot:hover .bulk-photo-controls,
        .bulk-photo-slot:focus-within
          .bulk-photo-controls {
          opacity: 1;
        }

        .bulk-photo-controls button {
          min-width: 24px;
          min-height: 24px;
          padding: 0 4px;
          border: 0;
          border-radius: 6px;
          background: #FFFFFF;
          color: #1E3A8A;
          font-size: 12px;
          cursor: pointer;
        }

        .bulk-photo-controls button:disabled {
          opacity: 0.4;
          cursor: not-allowed;
        }

        .bulk-photo-status {
          position: absolute;
          top: 4px;
          right: 4px;
          padding: 2px 6px;
          border-radius: 999px;
          background: #DCFCE7;
          color: #166534;
          font-size: 9px;
          font-weight: 700;
        }

        .bulk-photo-status.error {
          background: #FFEDD5;
          color: #C2410C;
        }

        /* =====================================
           FORM HELPERS
        ===================================== */

        .product-form-help {
          margin: 4px 0 0;
          font-size: 11px;
          line-height: 1.6;
          color: #2563EB;
        }

        .product-form-section-head {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 16px;
          margin-bottom: 18px;
        }

        .product-form-section
          .product-form-section-head
          h2 {
          margin: 0;
        }

        .product-attribute-list {
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        .product-attribute-row {
          display: grid;
          grid-template-columns:
            minmax(0, 1fr)
            minmax(0, 1.2fr)
            auto;
          gap: 14px;
          align-items: end;
          padding: 14px;
          border: 1px solid #DBEAFE;
          border-radius: 12px;
          background: #F8FBFF;
        }

        .product-row-remove {
          min-height: 45px;
          padding: 0 14px;
          border: 1px solid #BFDBFE;
          border-radius: 9px;
          background: #FFFFFF;
          color: #EA580C;
          font-size: 11px;
          font-weight: 700;
          cursor: pointer;
          transition:
            border-color 0.15s ease,
            background 0.15s ease;
        }

        .product-row-remove:hover:not(:disabled) {
          border-color: #EA580C;
          background: #FFF7ED;
        }

        .product-row-remove:disabled {
          opacity: 0.55;
          cursor: not-allowed;
        }

        .product-empty-state {
          padding: 26px 18px;
          border: 1px dashed #BFDBFE;
          border-radius: 14px;
          background: #F8FBFF;
          text-align: center;
        }

        .product-empty-state p {
          margin: 0 0 12px;
          font-size: 11px;
          color: #2563EB;
        }

        /* =====================================
           PRODUCT IMAGES
        ===================================== */

        .product-image-gallery {
          display: grid;
          grid-template-columns:
            repeat(auto-fill, minmax(150px, 1fr));
          gap: 14px;
          margin-bottom: 18px;
        }

        .product-image-card {
          border: 1px solid #BFDBFE;
          border-radius: 13px;
          overflow: hidden;
          background: #FFFFFF;
        }

        .product-image-frame {
          position: relative;
          aspect-ratio: 1 / 1;
          background: #EFF6FF;
        }

        .product-image-frame img {
          display: block;
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        .product-image-remove {
          position: absolute;
          top: 7px;
          right: 7px;
          display: grid;
          place-items: center;
          width: 28px;
          height: 28px;
          border: 0;
          border-radius: 50%;
          background: #EA580C;
          color: #FFFFFF;
          font-size: 18px;
          line-height: 1;
          cursor: pointer;
          box-shadow: 0 2px 8px rgba(23, 37, 84, 0.2);
        }

        .product-image-remove:hover:not(:disabled) {
          background: #C2410C;
        }

        .product-image-remove:disabled {
          opacity: 0.55;
          cursor: not-allowed;
        }

        .product-image-caption {
          display: flex;
          justify-content: space-between;
          gap: 8px;
          padding: 8px 10px;
          font-size: 10px;
          color: #2563EB;
        }

        .product-image-caption span:first-child {
          font-weight: 700;
          color: #1E3A8A;
        }

        .product-image-upload {
          display: block;
          padding: 24px 18px;
          border: 2px dashed #FFEDD5;
          border-radius: 14px;
          background: #FFFBF6;
          text-align: center;
          cursor: pointer;
          transition:
            border-color 0.15s ease,
            background 0.15s ease;
        }

        .product-image-upload:hover {
          border-color: #EA580C;
          background: #FFF7ED;
        }

        .product-image-upload.disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .product-image-upload.disabled:hover {
          border-color: #FFEDD5;
          background: #FFFBF6;
        }

        .product-image-upload input {
          display: none;
        }

        .product-image-upload-icon {
          display: grid;
          place-items: center;
          width: 42px;
          height: 42px;
          margin: 0 auto 8px;
          border-radius: 50%;
          background: #FFEDD5;
          color: #EA580C;
          font-size: 24px;
          line-height: 1;
        }

        .product-image-upload strong {
          display: block;
          font-size: 12px;
          color: #1E3A8A;
        }

        .product-image-upload span:last-child {
          display: block;
          margin-top: 3px;
          font-size: 10px;
          color: #2563EB;
        }

        .product-form-footer .dashboard-add-button {
          flex: 0 0 auto;
          min-width: 170px;
        }

        /* =====================================
           RESPONSIVE
        ===================================== */

        @media (max-width: 820px) {
          .bulk-photos-list {
            grid-template-columns: 1fr;
          }
        }

        @media (max-width: 620px) {
          .product-import-bar {
            align-items: flex-start;
          }

          .product-import-actions {
            width: 100%;
          }

          .product-import-actions .sd-btn {
            flex: 1;
          }

          .bulk-photos {
            padding: 14px;
          }

          .bulk-photos-head {
            flex-direction: column;
          }

          .bulk-photos-actions,
          .bulk-photos-actions .sd-btn {
            width: 100%;
          }

          .product-form-section-head {
            flex-direction: column;
          }

          .product-form-section-head .sd-btn {
            width: 100%;
          }

          .product-attribute-row {
            grid-template-columns: 1fr;
          }

          .product-row-remove {
            width: 100%;
          }

          .product-image-gallery {
            grid-template-columns:
              repeat(2, minmax(0, 1fr));
          }
        }
      `}</style>

      <div className="product-page">
        <div className="product-container">
          <div className="sd-page-head">
            <div>
              <h1>Add Product</h1>
              <p>
                Create a new product listing for the Advixio
                marketplace.
              </p>
            </div>

            <div className="sd-actions">
              <Link
                href="/dashboard/products"
                className="sd-btn"
              >
                ← My Products
              </Link>
            </div>
          </div>

          <div className="product-import-bar">
            <span
              className="product-import-icon"
              aria-hidden="true"
            >
              ⇪
            </span>

            <div className="product-import-copy">
              <strong>Bulk import from Excel</strong>
              <span>
                Download the template and fill it in, then
                import. Paste photos into the sheet (.xlsx
                only) or select raw photos after import - they
                are compressed and attached automatically.
              </span>
            </div>

            <div className="product-import-actions">
              <input
                ref={excelInputRef}
                type="file"
                accept=".xlsx,.xls"
                onChange={handleExcelImport}
                style={{ display: "none" }}
              />

              <button
                type="button"
                className="sd-btn"
                onClick={handleDownloadTemplate}
                disabled={importing}
              >
                ↓ Download template
              </button>

              <button
                type="button"
                className="sd-btn sd-btn-primary"
                onClick={() =>
                  excelInputRef.current?.click()
                }
                disabled={importing}
              >
                {importing
                  ? "Importing..."
                  : "↑ Import Excel"}
              </button>
            </div>
          </div>

          {importing && (
            <div
              className="import-status"
              role="status"
              aria-live="polite"
            >
              <p className="import-status-title">
                Importing products in the background...
                {importProgress
                  ? ` ${importProgress.processed} / ${importProgress.total} processed`
                  : " Please wait."}
              </p>

              {importProgress &&
                importProgress.total > 0 && (
                  <>
                    <progress
                      className="import-progress-bar"
                      value={importProgress.processed}
                      max={importProgress.total}
                    />
                    <p className="import-status-counts">
                      Created: {importProgress.created} ·
                      Skipped: {importProgress.skipped} ·
                      Failed: {importProgress.failed}
                    </p>
                  </>
                )}
            </div>
          )}

          {bulkImportNotice && (
            <div
              className="import-notice"
              role="status"
              aria-live="polite"
            >
              {bulkImportNotice}
            </div>
          )}

          {bulkPhotoProducts.length > 0 && (
            <section
              className={`bulk-photos${
                bulkPhotoDragActive
                  ? " drag-active"
                  : ""
              }`}
              aria-live="polite"
              onDragOver={handleBulkFilesDragOver}
              onDragLeave={handleBulkFilesDragLeave}
              onDrop={handleBulkFilesDrop}
            >
              <div className="bulk-photos-head">
                <div>
                  <h2>Add product photos</h2>
                  <p>
                    {bulkPhotoProducts.length} product(s)
                    still need photos. Select photos or drag
                    them into this panel - they are assigned
                    to free slots in filename order. Drag a
                    photo onto another product to move it, or
                    onto the first slot of a product to make
                    it the main image.
                  </p>
                </div>

                <div className="bulk-photos-actions">
                  <input
                    ref={bulkImageInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    onChange={handleBulkPhotoSelect}
                    style={{ display: "none" }}
                  />

                  <button
                    type="button"
                    className="sd-btn"
                    onClick={() => openBulkPhotoPicker()}
                    disabled={bulkImageBusy}
                  >
                    {bulkPhotos.length
                      ? "+ Add more photos"
                      : "+ Select photos"}
                  </button>

                  <button
                    type="button"
                    className="sd-btn sd-btn-primary"
                    onClick={handleBulkPhotoUpload}
                    disabled={
                      bulkImageBusy ||
                      !bulkPhotos.some(
                        (photo) => photo.productId
                      )
                    }
                  >
                    {bulkImageBusy
                      ? "Uploading..."
                      : "Upload & attach"}
                  </button>

                  {bulkPhotos.length > 0 && (
                    <button
                      type="button"
                      className="sd-btn"
                      onClick={clearBulkPhotos}
                      disabled={bulkImageBusy}
                    >
                      Clear photos
                    </button>
                  )}

                  <button
                    type="button"
                    className="sd-btn"
                    onClick={skipBulkPhotos}
                    disabled={bulkImageBusy}
                  >
                    Skip for now
                  </button>
                </div>
              </div>

              {bulkPhotoDragActive && (
                <div className="bulk-photos-drop-hint">
                  Drop photos here to add them
                </div>
              )}

              {bulkImageMessage && (
                <p className="bulk-photos-message">
                  {bulkImageMessage}
                </p>
              )}

              {bulkImageBusy &&
                bulkImageProgress.total > 0 && (
                  <progress
                    className="import-progress-bar"
                    value={bulkImageProgress.done}
                    max={bulkImageProgress.total}
                  />
                )}

              <div className="bulk-photos-list">
                {bulkPhotoProducts.map((product) => {
                  const photos = bulkPhotos.filter(
                    (photo) =>
                      photo.productId === product.productId
                  );
                  const excelCount = Math.min(
                    3,
                    Math.max(0, product.imageCount || 0)
                  );
                  const totalPhotos = Math.min(
                    3,
                    excelCount + photos.length
                  );
                  const newSlots = Math.max(
                    0,
                    3 - excelCount
                  );
                  const isDropTarget =
                    bulkPhotoDropTarget ===
                    product.productId;

                  return (
                    <div
                      className={`bulk-photo-product${
                        isDropTarget ? " drag-over" : ""
                      }`}
                      key={product.productId}
                      onDragOver={(event) =>
                        handleProductDragOver(
                          event,
                          product.productId
                        )
                      }
                      onDrop={(event) =>
                        handleProductDrop(
                          event,
                          product.productId
                        )
                      }
                    >
                      <div className="bulk-photo-product-info">
                        <strong>{product.name}</strong>
                        <span>
                          Row {product.row} ·{" "}
                          {totalPhotos}/3 photos
                          {excelCount > 0
                            ? ` (${excelCount} from Excel)`
                            : ""}
                        </span>
                        <button
                          type="button"
                          className="bulk-photo-add"
                          onClick={() =>
                            openBulkPhotoPicker(
                              product.productId
                            )
                          }
                          disabled={
                            bulkImageBusy ||
                            totalPhotos >= 3
                          }
                          aria-label={`Add photos to ${product.name}`}
                          title="Add photos to this product"
                        >
                          +
                        </button>
                      </div>

                      <div className="bulk-photo-slots">
                        {Array.from({
                          length: newSlots,
                        }).map((_, slotIndex) => {
                          const photo =
                            photos[slotIndex];

                          if (!photo) {
                            return (
                              <div
                                className="bulk-photo-slot empty"
                                key={`empty-${product.productId}-${slotIndex}`}
                                onDragOver={(event) =>
                                  handleProductDragOver(
                                    event,
                                    product.productId
                                  )
                                }
                                onDrop={(event) =>
                                  handleProductDrop(
                                    event,
                                    product.productId,
                                    slotIndex
                                  )
                                }
                              >
                                +
                              </div>
                            );
                          }

                          return (
                            <div
                              className={`bulk-photo-slot ${
                                photo.status
                              }${
                                photo.id ===
                                bulkPhotoDragId
                                  ? " dragging"
                                  : ""
                              }`}
                              key={photo.id}
                              draggable={!bulkImageBusy}
                              onDragStart={(event) =>
                                handleBulkPhotoDragStart(
                                  event,
                                  photo.id
                                )
                              }
                              onDragEnd={
                                handleBulkPhotoDragEnd
                              }
                              onDragOver={(event) =>
                                handleProductDragOver(
                                  event,
                                  product.productId
                                )
                              }
                              onDrop={(event) =>
                                handleProductDrop(
                                  event,
                                  product.productId,
                                  slotIndex
                                )
                              }
                            >
                              <img
                                src={photo.previewUrl}
                                alt=""
                                loading="lazy"
                                decoding="async"
                                draggable={false}
                              />

                              {slotIndex === 0 &&
                                excelCount === 0 && (
                                  <span className="bulk-photo-main-badge">
                                    Main
                                  </span>
                                )}

                              <div className="bulk-photo-controls">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setMainBulkPhoto(
                                      photo.id
                                    )
                                  }
                                  disabled={
                                    bulkImageBusy ||
                                    slotIndex === 0 ||
                                    excelCount > 0
                                  }
                                  aria-label="Set as main photo"
                                  title="Set as main photo"
                                >
                                  ★
                                </button>

                                <button
                                  type="button"
                                  onClick={() =>
                                    moveBulkPhotoBy(
                                      photo.id,
                                      -1
                                    )
                                  }
                                  disabled={bulkImageBusy}
                                  aria-label="Move photo to previous product"
                                >
                                  ←
                                </button>

                                <button
                                  type="button"
                                  onClick={() =>
                                    moveBulkPhotoBy(
                                      photo.id,
                                      1
                                    )
                                  }
                                  disabled={bulkImageBusy}
                                  aria-label="Move photo to next product"
                                >
                                  →
                                </button>

                                <button
                                  type="button"
                                  onClick={() =>
                                    removeBulkPhoto(
                                      photo.id
                                    )
                                  }
                                  disabled={bulkImageBusy}
                                  aria-label="Remove photo"
                                >
                                  ✕
                                </button>
                              </div>

                              {photo.status ===
                                "uploaded" && (
                                <span className="bulk-photo-status">
                                  Uploaded
                                </span>
                              )}

                              {photo.status ===
                                "error" && (
                                <span className="bulk-photo-status error">
                                  Failed
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>

              {bulkPhotos.some(
                (photo) => !photo.productId
              ) && (
                <p className="bulk-photos-message error">
                  Some photos have no product slot. Remove
                  extras or drag them onto a product with
                  free slots.
                </p>
              )}
            </section>
          )}

          {/* =================================================
              FORM
          ================================================= */}

          <form
            onSubmit={handleSubmit}
            className="product-form-panel"
          >
            {error && (
              <div className="dashboard-error">
                {error}
              </div>
            )}

            {/* BASIC INFORMATION */}

            <div className="product-form-section">
              <h2>Basic Information</h2>

              <div className="product-form-grid">
                <div className="product-form-field full">
                  <label>Product Name *</label>

                  <input
                    type="text"
                    value={name}
                    onChange={(event) =>
                      setName(event.target.value)
                    }
                    placeholder="Enter product name"
                    disabled={loading}
                    required
                  />
                </div>

                <div className="product-form-field full">
                  <label>Short Description</label>

                  <input
                    type="text"
                    value={shortDescription}
                    onChange={(event) =>
                      setShortDescription(
                        event.target.value
                      )
                    }
                    placeholder="Short product description"
                    disabled={loading}
                  />
                </div>

                <div className="product-form-field full">
                  <label>Description</label>

                  <textarea
                    value={description}
                    onChange={(event) =>
                      setDescription(
                        event.target.value
                      )
                    }
                    placeholder="Describe your product"
                    rows={5}
                    disabled={loading}
                  />
                </div>
              </div>
            </div>

            {/* CATEGORY */}

            <div className="product-form-section">
              <h2>Category</h2>

              <div className="product-form-grid">
                <div className="product-form-field">
                  <label>Category *</label>

                  <select
                    value={category}
                    onChange={(event) =>
                      setCategory(event.target.value)
                    }
                    disabled={loading}
                    required
                  >
                    <option value="">
                      Select category
                    </option>

                    {categories.map((item) => (
                      <option
                        key={item.slug}
                        value={item.slug}
                      >
                        {item.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="product-form-field">
                  <label>Subcategory</label>

                  <input
                    type="text"
                    value={subcategory}
                    onChange={(event) =>
                      setSubcategory(
                        event.target.value
                      )
                    }
                    placeholder="Enter subcategory"
                    disabled={loading}
                  />
                </div>
              </div>
            </div>

            {/* PRODUCT INFORMATION */}

            <div className="product-form-section">
              <h2>Product Information</h2>

              <div className="product-form-grid">
                <div className="product-form-field">
                  <label>Brand</label>

                  <input
                    type="text"
                    value={brand}
                    onChange={(event) =>
                      setBrand(event.target.value)
                    }
                    placeholder="Enter brand"
                    disabled={loading}
                  />
                </div>

                <div className="product-form-field">
                  <label>Model</label>

                  <input
                    type="text"
                    value={model}
                    onChange={(event) =>
                      setModel(event.target.value)
                    }
                    placeholder="Enter model"
                    disabled={loading}
                  />
                </div>

                <div className="product-form-field">
                  <label>Price</label>

                  <input
                    type="number"
                    value={price}
                    onChange={(event) =>
                      setPrice(event.target.value)
                    }
                    placeholder="Enter price"
                    min="0"
                    step="any"
                    disabled={loading}
                  />
                </div>

                <div className="product-form-field">
                  <label>Unit</label>

                  <select
                    value={unit}
                    onChange={(event) =>
                      setUnit(event.target.value)
                    }
                    disabled={loading}
                  >
                    <option value="Piece">Piece</option>
                    <option value="Square">Sq ft</option>
                    <option value="Kg">Kg</option>
                    <option value="Ton">Ton</option>
                    <option value="Meter">Meter</option>
                    <option value="Liter">Liter</option>
                    <option value="Set">Set</option>
                    <option value="Box">Box</option>
                    <option value="Pack">Pack</option>
                  </select>
                </div>
              </div>
            </div>

            {/* SPECIFICATIONS */}

            <div className="product-form-section">
              <div className="product-form-section-head">
                <div>
                  <h2>Specifications</h2>
                  <p className="product-form-help">
                    Add standard product specifications such
                    as weight, dimensions, material or
                    capacity.
                  </p>
                </div>

                <button
                  type="button"
                  className="sd-btn"
                  onClick={addSpecification}
                  disabled={loading}
                >
                  + Add specification
                </button>
              </div>

              {specifications.length === 0 ? (
                <div className="product-empty-state">
                  <p>No specifications added yet.</p>

                  <button
                    type="button"
                    className="sd-btn"
                    onClick={addSpecification}
                    disabled={loading}
                  >
                    + Add your first specification
                  </button>
                </div>
              ) : (
                <div className="product-attribute-list">
                  {specifications.map(
                    (specification, index) => (
                      <div
                        className="product-attribute-row"
                        key={index}
                      >
                        <div className="product-form-field">
                          <label>Specification</label>

                          <input
                            type="text"
                            value={specification.label}
                            onChange={(event) =>
                              updateSpecification(
                                index,
                                "label",
                                event.target.value
                              )
                            }
                            placeholder="e.g. Voltage"
                            disabled={loading}
                          />
                        </div>

                        <div className="product-form-field">
                          <label>Value</label>

                          <input
                            type="text"
                            value={specification.value}
                            onChange={(event) =>
                              updateSpecification(
                                index,
                                "value",
                                event.target.value
                              )
                            }
                            placeholder="e.g. 5V"
                            disabled={loading}
                          />
                        </div>

                        <button
                          type="button"
                          className="product-row-remove"
                          onClick={() =>
                            removeSpecification(index)
                          }
                          disabled={loading}
                          aria-label={`Remove specification ${index + 1}`}
                        >
                          Remove
                        </button>
                      </div>
                    )
                  )}
                </div>
              )}
            </div>

            {/* PRODUCT DETAILS */}

            <div className="product-form-section">
              <div className="product-form-section-head">
                <div>
                  <h2>Product Details</h2>
                  <p className="product-form-help">
                    Add custom product attributes such as
                    warranty, colour, size, capacity or
                    voltage.
                  </p>
                </div>

                <button
                  type="button"
                  className="sd-btn"
                  onClick={addCustomField}
                  disabled={loading}
                >
                  + Add row
                </button>
              </div>

              {customFields.length === 0 ? (
                <div className="product-empty-state">
                  <p>
                    No custom product details added yet.
                  </p>

                  <button
                    type="button"
                    className="sd-btn"
                    onClick={addCustomField}
                    disabled={loading}
                  >
                    + Add your first row
                  </button>
                </div>
              ) : (
                <div className="product-attribute-list">
                  {customFields.map((field, index) => (
                    <div
                      className="product-attribute-row"
                      key={index}
                    >
                      <div className="product-form-field">
                        <label>Field Name</label>

                        <input
                          type="text"
                          value={field.name}
                          onChange={(event) =>
                            updateCustomField(
                              index,
                              "name",
                              event.target.value
                            )
                          }
                          placeholder="e.g. Colour"
                          disabled={loading}
                        />
                      </div>

                      <div className="product-form-field">
                        <label>Value</label>

                        <input
                          type="text"
                          value={field.value}
                          onChange={(event) =>
                            updateCustomField(
                              index,
                              "value",
                              event.target.value
                            )
                          }
                          placeholder="e.g. White"
                          disabled={loading}
                        />
                      </div>

                      <button
                        type="button"
                        className="product-row-remove"
                        onClick={() =>
                          removeCustomField(index)
                        }
                        disabled={loading}
                        aria-label={`Remove detail ${index + 1}`}
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* BUSINESS INFORMATION */}

            <div className="product-form-section">
              <h2>Business Information</h2>

              <div className="product-form-grid">
                <div className="product-form-field full">
                  <label>Company Name</label>

                  <input
                    type="text"
                    value={companyName}
                    onChange={(event) =>
                      setCompanyName(
                        event.target.value
                      )
                    }
                    disabled={loading}
                  />
                </div>

                <div className="product-form-field">
                  <label>City</label>

                  <input
                    type="text"
                    value={city}
                    onChange={(event) =>
                      setCity(event.target.value)
                    }
                    placeholder="Enter city"
                    disabled={loading}
                  />
                </div>

                <div className="product-form-field">
                  <label>State</label>

                  <input
                    type="text"
                    value={state}
                    onChange={(event) =>
                      setState(event.target.value)
                    }
                    placeholder="Enter state"
                    disabled={loading}
                  />
                </div>
              </div>
            </div>

            {/* PRODUCT IMAGES */}

            <div className="product-form-section">
              <div className="product-form-section-head">
                <div>
                  <h2>Product Images</h2>
                  <p className="product-form-help">
                    Upload up to 3 images. Each image must be
                    under 5MB. The first image is used as the
                    main photo.
                  </p>
                </div>
              </div>

              {imagePreviews.length > 0 && (
                <div className="product-image-gallery">
                  {imagePreviews.map(
                    (preview, index) => (
                      <div
                        className="product-image-card"
                        key={preview}
                      >
                        <div className="product-image-frame">
                          <img
                            src={preview}
                            alt={`Product preview ${index + 1}`}
                          />

                          <button
                            type="button"
                            className="product-image-remove"
                            onClick={() =>
                              removeImage(index)
                            }
                            disabled={loading}
                            aria-label={`Remove image ${index + 1}`}
                            title="Remove image"
                          >
                            ×
                          </button>
                        </div>

                        <div className="product-image-caption">
                          <span>Image {index + 1}</span>
                          <span>
                            {index === 0
                              ? "Main photo"
                              : "Preview"}
                          </span>
                        </div>
                      </div>
                    )
                  )}
                </div>
              )}

              <label
                className={`product-image-upload${
                  imagePreviews.length >= 3
                    ? " disabled"
                    : ""
                }`}
              >
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  onChange={handleImageChange}
                  disabled={
                    loading || imagePreviews.length >= 3
                  }
                />

                <span
                  className="product-image-upload-icon"
                  aria-hidden="true"
                >
                  +
                </span>

                <strong>
                  {imagePreviews.length >= 3
                    ? "Maximum images selected"
                    : imagePreviews.length
                      ? "Add more images"
                      : "Upload product images"}
                </strong>

                <span>
                  {imagePreviews.length}/3 selected · JPG,
                  PNG or WebP · max 5MB each
                </span>
              </label>
            </div>

            {/* FOOTER */}

            <div className="product-form-footer">
              <Link
                href="/dashboard/products"
                className="product-cancel-button"
              >
                Cancel
              </Link>

              <button
                type="submit"
                className="dashboard-add-button"
                disabled={loading}
              >
                {loading
                  ? "Publishing product..."
                  : "Publish Product"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </>
  );
}
