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

type BulkImportStatusResponse = {
  success: boolean;
  message?: string;
  status: "queued" | "processing" | "completed" | "failed";
  progress?: BulkImportProgress;
  errorMessage?: string;
  errorReport?: {
    filename: string;
    mimeType: string;
    base64: string;
  };
};

export default function AddProductPage() {
  const router = useRouter();
  const excelInputRef = useRef<HTMLInputElement>(null);

  const [importing, setImporting] = useState(false);
  const [importProgress, setImportProgress] =
    useState<BulkImportProgress | null>(null);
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

    if (files.length > 3) {
      setError(
        "You can upload maximum 3 images."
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

    imagePreviews.forEach((preview) => {
      URL.revokeObjectURL(preview);
    });

    const previews = files.map((file) =>
      URL.createObjectURL(file)
    );

    setImages(files);

    setImagePreviews(previews);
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

      const formData = new FormData();
      formData.append("file", file);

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

      alert(
        `Bulk import completed!\n\nCreated: ${created}\nSkipped: ${skipped}\nFailed: ${failed}`
      );

      if (finalResult.errorReport?.base64) {
        downloadBase64File(
          finalResult.errorReport.base64,
          finalResult.errorReport.filename ||
            "bulk-upload-report.xlsx",
          finalResult.errorReport.mimeType
        );
      }

      router.push("/dashboard/products");
      router.refresh();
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
          box-sizing: border-box;
        }

        .product-container {
          width: 100%;
          max-width: 1200px;
          margin: 0 auto;
        }

        .topbar {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 20px;
          margin-bottom: 24px;
        }

        .eyebrow {
          font-size: 12px;
          font-weight: 700;
          letter-spacing: 0.08em;
          color: #2563EB;
        }

        .topbar h1 {
          margin: 5px 0;
          font-size: 32px;
          line-height: 1.2;
        }

        .topbar p {
          margin: 0;
          color: #2563EB;
        }

        .marketplace-button {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          min-height: 42px;
          padding: 0 16px;
          border: 1px solid #BFDBFE;
          border-radius: 9px;
          text-decoration: none;
          color: #1E3A8A;
          background: #FFFFFF;
          font-weight: 600;
          white-space: nowrap;
        }

        .form-panel {
          width: 100%;
          background: #FFFFFF;
          border: 1px solid #BFDBFE;
          border-radius: 16px;
          overflow: hidden;
        }

        .section {
          padding: 24px;
          border-bottom: 1px solid #BFDBFE;
        }

        .section:last-child {
          border-bottom: 0;
        }

        .section-title {
          margin: 0 0 18px;
          font-size: 20px;
          color: #1E3A8A;
        }

        .section-description {
          margin: -10px 0 18px;
          color: #2563EB;
          font-size: 14px;
        }

        .form-grid {
          display: grid;
          grid-template-columns:
            repeat(2, minmax(0, 1fr));
          gap: 18px;
        }

        .field {
          min-width: 0;
        }

        .field.full {
          grid-column: 1 / -1;
        }

        .field label {
          display: block;
          margin-bottom: 7px;
          font-size: 14px;
          font-weight: 600;
          color: #1E3A8A;
        }

        .field input,
        .field textarea,
        .field select {
          width: 100%;
          box-sizing: border-box;
          border: 1px solid #BFDBFE;
          border-radius: 9px;
          padding: 11px 12px;
          font-size: 14px;
          background: #FFFFFF;
          color: #1E3A8A;
          outline: none;
        }

        .field textarea {
          resize: vertical;
          min-height: 120px;
        }

        .field input:focus,
        .field textarea:focus,
        .field select:focus {
          border-color: #1E3A8A;
        }

        .section-head {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 16px;
          margin-bottom: 18px;
        }

        .section-head h2 {
          margin: 0;
          font-size: 20px;
        }

        .section-head p {
          margin: 6px 0 0;
          color: #2563EB;
          font-size: 14px;
        }

        .add-button {
          border: 0;
          border-radius: 9px;
          background: #1E3A8A;
          color: #FFFFFF;
          padding: 11px 16px;
          font-size: 14px;
          font-weight: 600;
          cursor: pointer;
          white-space: nowrap;
        }

        .add-button:disabled,
        .remove-button:disabled,
        .submit-button:disabled {
          opacity: 0.55;
          cursor: not-allowed;
        }

        .empty-box {
          border: 1px dashed #BFDBFE;
          border-radius: 12px;
          padding: 32px 20px;
          text-align: center;
          background: #FFFFFF;
        }

        .empty-box p {
          margin: 0 0 16px;
          color: #2563EB;
          font-size: 14px;
        }

        .desktop-table {
          width: 100%;
          border: 1px solid #BFDBFE;
          border-radius: 12px;
          overflow: hidden;
        }

        .table-header,
        .table-row {
          display: grid;
          grid-template-columns:
            minmax(180px, 1fr)
            minmax(220px, 1.5fr)
            100px;
        }

        .table-header {
          background: #FFFFFF;
          border-bottom: 1px solid #BFDBFE;
        }

        .table-row {
          border-bottom: 1px solid #BFDBFE;
          align-items: center;
        }

        .table-row:last-child {
          border-bottom: 0;
        }

        .table-cell {
          padding: 12px 14px;
        }

        .table-header .table-cell {
          padding: 14px;
          font-size: 13px;
          font-weight: 600;
          color: #1E3A8A;
        }

        .table-cell input {
          width: 100%;
          box-sizing: border-box;
          padding: 10px 11px;
          border: 1px solid #BFDBFE;
          border-radius: 8px;
          font-size: 14px;
        }

        .action-cell {
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .remove-button {
          border: 1px solid #BFDBFE;
          background: #FFFFFF;
          color: #EA580C;
          border-radius: 8px;
          padding: 8px 10px;
          cursor: pointer;
          font-size: 13px;
        }

        .mobile-fields {
          display: none;
        }

        .mobile-field-card {
          border: 1px solid #BFDBFE;
          border-radius: 12px;
          padding: 14px;
          margin-bottom: 12px;
          background: #FFFFFF;
        }

        .mobile-field-card:last-child {
          margin-bottom: 0;
        }

        .mobile-field-label {
          display: block;
          margin-bottom: 6px;
          font-size: 12px;
          font-weight: 700;
          color: #2563EB;
        }

        .mobile-field-card input {
          width: 100%;
          box-sizing: border-box;
          padding: 11px 12px;
          border: 1px solid #BFDBFE;
          border-radius: 8px;
          font-size: 14px;
          margin-bottom: 12px;
        }

        .mobile-remove {
          width: 100%;
        }

        .image-upload {
          width: 100%;
        }

        .image-upload small {
          display: block;
          margin-top: 7px;
          color: #2563EB;
          font-size: 12px;
        }

        .image-preview-grid {
          display: grid;
          grid-template-columns:
            repeat(3, minmax(0, 1fr));
          gap: 14px;
          margin-top: 18px;
        }

        .image-preview {
          border: 1px solid #BFDBFE;
          border-radius: 12px;
          overflow: hidden;
          background: #FFFFFF;
        }

        .image-preview img {
          display: block;
          width: 100%;
          aspect-ratio: 1 / 1;
          object-fit: cover;
        }

        .image-preview-info {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          padding: 9px 10px;
          font-size: 12px;
        }

        .image-preview-info button {
          border: 0;
          background: transparent;
          color: #EA580C;
          cursor: pointer;
          font-size: 12px;
        }

        .error {
          margin: 20px 24px 0;
          padding: 12px 14px;
          border-radius: 9px;
          background: #FFFFFF;
          color: #C2410C;
          border: 1px solid #FFEDD5;
          font-size: 14px;
        }

        .import-status {
          margin: 0 0 18px;
          padding: 14px 16px;
          border: 1px solid #BFDBFE;
          border-radius: 12px;
          background: #FFFFFF;
        }

        .import-status-title {
          margin: 0 0 8px;
          font-size: 14px;
          font-weight: 600;
          color: #1E3A8A;
        }

        .import-status-counts {
          margin: 8px 0 0;
          font-size: 13px;
          color: #2563EB;
        }

        .import-progress-bar {
          width: 100%;
          height: 10px;
          appearance: none;
          border-radius: 999px;
          overflow: hidden;
        }

        .import-progress-bar::-webkit-progress-bar {
          background: #EFF6FF;
          border-radius: 999px;
        }

        .import-progress-bar::-webkit-progress-value {
          background: #1E3A8A;
          border-radius: 999px;
        }

        .import-progress-bar::-moz-progress-bar {
          background: #1E3A8A;
          border-radius: 999px;
        }

        .footer {
          display: flex;
          justify-content: flex-end;
          gap: 12px;
          padding: 20px 24px;
          background: #FFFFFF;
          border-top: 1px solid #BFDBFE;
        }

        .cancel-button,
        .submit-button {
          min-height: 44px;
          padding: 0 18px;
          border-radius: 9px;
          font-size: 14px;
          font-weight: 600;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          text-decoration: none;
        }

        .cancel-button {
          border: 1px solid #BFDBFE;
          color: #1E3A8A;
          background: #FFFFFF;
        }

        .submit-button {
          border: 0;
          background: #1E3A8A;
          color: #FFFFFF;
          cursor: pointer;
        }

        @media (max-width: 768px) {
          .product-page {
            padding: 14px;
          }

          .topbar {
            align-items: flex-start;
            flex-direction: column;
          }

          .topbar h1 {
            font-size: 26px;
          }

          .marketplace-button {
            width: 100%;
          }

          .form-grid {
            grid-template-columns: 1fr;
          }

          .field.full {
            grid-column: auto;
          }

          .section {
            padding: 18px;
          }

          .section-head {
            flex-direction: column;
          }

          .section-head .add-button {
            width: 100%;
          }

          .image-preview-grid {
            grid-template-columns:
              repeat(2, minmax(0, 1fr));
          }
        }

        @media (max-width: 600px) {
          .product-page {
            padding: 8px;
          }

          .topbar {
            margin-bottom: 14px;
            gap: 12px;
          }

          .topbar h1 {
            font-size: 23px;
          }

          .topbar p {
            font-size: 13px;
            line-height: 1.5;
          }

          .form-panel {
            border-radius: 12px;
          }

          .section {
            padding: 14px;
          }

          .section-title {
            font-size: 18px;
          }

          .section-head h2 {
            font-size: 18px;
          }

          .section-head p {
            line-height: 1.5;
          }

          .field input,
          .field textarea,
          .field select {
            font-size: 16px;
            min-height: 46px;
          }

          .field textarea {
            min-height: 120px;
          }

          .desktop-table {
            display: none;
          }

          .mobile-fields {
            display: block;
          }

          .image-preview-grid {
            grid-template-columns: 1fr;
          }

          .footer {
            flex-direction: column-reverse;
            padding: 14px;
          }

          .cancel-button,
          .submit-button {
            width: 100%;
          }

          .error {
            margin: 14px;
          }
        }
      `}</style>

      <div className="product-page">
        <div className="product-container">

          <div className="sd-page-head">
            <div>
              <h1>Add Product</h1>
              <p>Create a new product listing for the Advixio marketplace.</p>
            </div>
            <div className="sd-actions">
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
                ↓ Download Template
              </button>
              <button
                type="button"
                className="sd-btn"
                onClick={() => excelInputRef.current?.click()}
                disabled={importing}
              >
                {importing ? "Importing Excel..." : "↑ Import Excel"}
              </button>
              <Link href="/dashboard/products" className="sd-btn sd-btn-primary">
                My Products
              </Link>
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

              {importProgress && importProgress.total > 0 && (
                <>
                  <progress
                    className="import-progress-bar"
                    value={importProgress.processed}
                    max={importProgress.total}
                  />
                  <p className="import-status-counts">
                    Created: {importProgress.created} · Skipped:{" "}
                    {importProgress.skipped} · Failed:{" "}
                    {importProgress.failed}
                  </p>
                </>
              )}
            </div>
          )}
          {/* =================================================
              FORM
          ================================================= */}

          <form
            onSubmit={handleSubmit}
            className="form-panel"
          >

            {/* ERROR */}

            {error && (
              <div className="error">
                {error}
              </div>
            )}

            {/* =================================================
                BASIC INFORMATION
            ================================================= */}

            <div className="section">

              <h2 className="section-title">
                Basic Information
              </h2>

              <div className="form-grid">

                <div className="field full">
                  <label>
                    Product Name *
                  </label>

                  <input
                    type="text"
                    value={name}
                    onChange={(event) =>
                      setName(
                        event.target.value
                      )
                    }
                    placeholder="Enter product name"
                    disabled={loading}
                    required
                  />
                </div>

                <div className="field full">
                  <label>
                    Short Description
                  </label>

                  <input
                    type="text"
                    value={
                      shortDescription
                    }
                    onChange={(event) =>
                      setShortDescription(
                        event.target.value
                      )
                    }
                    placeholder="Short product description"
                    disabled={loading}
                  />
                </div>

                <div className="field full">
                  <label>
                    Description
                  </label>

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

            {/* =================================================
                CATEGORY
            ================================================= */}

            <div className="section">

              <h2 className="section-title">
                Category
              </h2>

              <div className="form-grid">

                <div className="field">

                  <label>
                    Category *
                  </label>

                  <select
                    value={category}
                    onChange={(event) =>
                      setCategory(
                        event.target.value
                      )
                    }
                    disabled={loading}
                    required
                  >

                    <option value="">
                      Select category
                    </option>

                    {categories.map(
                      (item) => (
                        <option
                          key={item.slug}
                          value={item.slug}
                        >
                          {item.name}
                        </option>
                      )
                    )}

                  </select>

                </div>

                <div className="field">

                  <label>
                    Subcategory
                  </label>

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

            {/* =================================================
                PRODUCT INFORMATION
            ================================================= */}

            <div className="section">

              <h2 className="section-title">
                Product Information
              </h2>

              <div className="form-grid">

                <div className="field">

                  <label>
                    Brand
                  </label>

                  <input
                    type="text"
                    value={brand}
                    onChange={(event) =>
                      setBrand(
                        event.target.value
                      )
                    }
                    placeholder="Enter brand"
                    disabled={loading}
                  />

                </div>

                <div className="field">

                  <label>
                    Model
                  </label>

                  <input
                    type="text"
                    value={model}
                    onChange={(event) =>
                      setModel(
                        event.target.value
                      )
                    }
                    placeholder="Enter model"
                    disabled={loading}
                  />

                </div>

                <div className="field">

                  <label>
                    Price
                  </label>

                  <input
                    type="number"
                    value={price}
                    onChange={(event) =>
                      setPrice(
                        event.target.value
                      )
                    }
                    placeholder="Enter price"
                    min="0"
                    step="any"
                    disabled={loading}
                  />

                </div>

                <div className="field">

                  <label>
                    Unit
                  </label>

                  <select
                    value={unit}
                    onChange={(event) =>
                      setUnit(
                        event.target.value
                      )
                    }
                    disabled={loading}
                  >

                    <option value="Piece">
                      Piece
                    </option>
<option value="Square">
                      Sq ft
                    </option>
                    <option value="Kg">
                      Kg
                    </option>

                    <option value="Ton">
                      Ton
                    </option>

                    <option value="Meter">
                      Meter
                    </option>

                    <option value="Liter">
                      Liter
                    </option>

                    <option value="Set">
                      Set
                    </option>

                    <option value="Box">
                      Box
                    </option>

                    <option value="Pack">
                      Pack
                    </option>

                  </select>

                </div>

              </div>
            </div>

            {/* =================================================
                SPECIFICATIONS
            ================================================= */}

            <div className="section">

              <div className="section-head">

                <div>

                  <h2>
                    Specifications
                  </h2>

                  <p>
                    Add standard product
                    specifications such as
                    Weight, Dimensions,
                    Material, Capacity, etc.
                  </p>

                </div>

                <button
                  type="button"
                  className="add-button"
                  onClick={
                    addSpecification
                  }
                  disabled={loading}
                >
                  + Add Specification
                </button>

              </div>

              {specifications.length === 0 ? (

                <div className="empty-box">

                  <p>
                    No specifications
                    added yet.
                  </p>

                  <button
                    type="button"
                    className="add-button"
                    onClick={
                      addSpecification
                    }
                    disabled={loading}
                  >
                    + Add First Specification
                  </button>

                </div>

              ) : (

                <>
                  {/* DESKTOP */}

                  <div className="desktop-table">

                    <div className="table-header">

                      <div className="table-cell">
                        Specification
                      </div>

                      <div className="table-cell">
                        Value
                      </div>

                      <div className="table-cell">
                        Action
                      </div>

                    </div>

                    {specifications.map(
                      (
                        specification,
                        index
                      ) => (

                        <div
                          key={index}
                          className="table-row"
                        >

                          <div className="table-cell">

                            <input
                              type="text"
                              value={
                                specification.label
                              }
                              onChange={(
                                event
                              ) =>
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

                          <div className="table-cell">

                            <input
                              type="text"
                              value={
                                specification.value
                              }
                              onChange={(
                                event
                              ) =>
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

                          <div className="table-cell action-cell">

                            <button
                              type="button"
                              className="remove-button"
                              onClick={() =>
                                removeSpecification(
                                  index
                                )
                              }
                              disabled={loading}
                            >
                              Remove
                            </button>

                          </div>

                        </div>
                      )
                    )}

                  </div>

                  {/* MOBILE */}

                  <div className="mobile-fields">

                    {specifications.map(
                      (
                        specification,
                        index
                      ) => (

                        <div
                          key={index}
                          className="mobile-field-card"
                        >

                          <label className="mobile-field-label">
                            Specification
                          </label>

                          <input
                            type="text"
                            value={
                              specification.label
                            }
                            onChange={(
                              event
                            ) =>
                              updateSpecification(
                                index,
                                "label",
                                event.target.value
                              )
                            }
                            placeholder="e.g. Voltage"
                            disabled={loading}
                          />

                          <label className="mobile-field-label">
                            Value
                          </label>

                          <input
                            type="text"
                            value={
                              specification.value
                            }
                            onChange={(
                              event
                            ) =>
                              updateSpecification(
                                index,
                                "value",
                                event.target.value
                              )
                            }
                            placeholder="e.g. 5V"
                            disabled={loading}
                          />

                          <button
                            type="button"
                            className="remove-button mobile-remove"
                            onClick={() =>
                              removeSpecification(
                                index
                              )
                            }
                            disabled={loading}
                          >
                            Remove
                          </button>

                        </div>
                      )
                    )}

                  </div>
                </>
              )}

            </div>

            {/* =================================================
                PRODUCT DETAILS / CUSTOM FIELDS
            ================================================= */}

            <div className="section">

              <div className="section-head">

                <div>

                  <h2>
                    Product Details
                  </h2>

                  <p>
                    Add custom product
                    attributes such as
                    Warranty, Color, Size,
                    Capacity, Voltage, etc.
                  </p>

                </div>

                <button
                  type="button"
                  className="add-button"
                  onClick={
                    addCustomField
                  }
                  disabled={loading}
                >
                  + Add Row
                </button>

              </div>

              {customFields.length === 0 ? (

                <div className="empty-box">

                  <p>
                    No custom product
                    details added yet.
                  </p>

                  <button
                    type="button"
                    className="add-button"
                    onClick={
                      addCustomField
                    }
                    disabled={loading}
                  >
                    + Add First Row
                  </button>

                </div>

              ) : (

                <>
                  {/* DESKTOP */}

                  <div className="desktop-table">

                    <div className="table-header">

                      <div className="table-cell">
                        Field Name
                      </div>

                      <div className="table-cell">
                        Value
                      </div>

                      <div className="table-cell">
                        Action
                      </div>

                    </div>

                    {customFields.map(
                      (
                        field,
                        index
                      ) => (

                        <div
                          key={index}
                          className="table-row"
                        >

                          <div className="table-cell">

                            <input
                              type="text"
                              value={
                                field.name
                              }
                              onChange={(
                                event
                              ) =>
                                updateCustomField(
                                  index,
                                  "name",
                                  event.target.value
                                )
                              }
                              placeholder="e.g. Color"
                              disabled={loading}
                            />

                          </div>

                          <div className="table-cell">

                            <input
                              type="text"
                              value={
                                field.value
                              }
                              onChange={(
                                event
                              ) =>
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

                          <div className="table-cell action-cell">

                            <button
                              type="button"
                              className="remove-button"
                              onClick={() =>
                                removeCustomField(
                                  index
                                )
                              }
                              disabled={loading}
                            >
                              Remove
                            </button>

                          </div>

                        </div>
                      )
                    )}

                  </div>

                  {/* MOBILE */}

                  <div className="mobile-fields">

                    {customFields.map(
                      (
                        field,
                        index
                      ) => (

                        <div
                          key={index}
                          className="mobile-field-card"
                        >

                          <label className="mobile-field-label">
                            Field Name
                          </label>

                          <input
                            type="text"
                            value={
                              field.name
                            }
                            onChange={(
                              event
                            ) =>
                              updateCustomField(
                                index,
                                "name",
                                event.target.value
                              )
                            }
                            placeholder="e.g. Color"
                            disabled={loading}
                          />

                          <label className="mobile-field-label">
                            Value
                          </label>

                          <input
                            type="text"
                            value={
                              field.value
                            }
                            onChange={(
                              event
                            ) =>
                              updateCustomField(
                                index,
                                "value",
                                event.target.value
                              )
                            }
                            placeholder="e.g. White"
                            disabled={loading}
                          />

                          <button
                            type="button"
                            className="remove-button mobile-remove"
                            onClick={() =>
                              removeCustomField(
                                index
                              )
                            }
                            disabled={loading}
                          >
                            Remove
                          </button>

                        </div>
                      )
                    )}

                  </div>
                </>
              )}

            </div>

            {/* =================================================
                BUSINESS INFORMATION
            ================================================= */}

            <div className="section">

              <h2 className="section-title">
                Business Information
              </h2>

              <div className="form-grid">

                <div className="field full">

                  <label>
                    Company Name
                  </label>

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

                <div className="field">

                  <label>
                    City
                  </label>

                  <input
                    type="text"
                    value={city}
                    onChange={(event) =>
                      setCity(
                        event.target.value
                      )
                    }
                    placeholder="Enter city"
                    disabled={loading}
                  />

                </div>

                <div className="field">

                  <label>
                    State
                  </label>

                  <input
                    type="text"
                    value={state}
                    onChange={(event) =>
                      setState(
                        event.target.value
                      )
                    }
                    placeholder="Enter state"
                    disabled={loading}
                  />

                </div>

              </div>

            </div>

            {/* =================================================
                IMAGES
            ================================================= */}

            <div className="section">

              <h2 className="section-title">
                Product Images
              </h2>

              <div className="field full">

                <label>
                  Upload Product Images *
                </label>

                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={
                    handleImageChange
                  }
                  disabled={loading}
                />

                <small>
                  Upload maximum 3 images.
                  Each image must be less
                  than 5MB.
                </small>

              </div>

              {imagePreviews.length > 0 && (

                <div className="image-preview-grid">

                  {imagePreviews.map(
                    (
                      preview,
                      index
                    ) => (

                      <div
                        key={preview}
                        className="image-preview"
                      >

                        <img
                          src={preview}
                          alt={
                            `Product preview ${
                              index + 1
                            }`
                          }
                        />

                        <div className="image-preview-info">

                          <span>
                            Image{" "}
                            {index + 1}
                          </span>

                          <button
                            type="button"
                            onClick={() =>
                              removeImage(
                                index
                              )
                            }
                            disabled={loading}
                          >
                            Remove
                          </button>

                        </div>

                      </div>
                    )
                  )}

                </div>
              )}

            </div>

            {/* =================================================
                FOOTER
            ================================================= */}

            <div className="footer">

              <Link
                href="/dashboard/products"
                className="cancel-button"
              >
                Cancel
              </Link>

              <button
                type="submit"
                className="submit-button"
                disabled={loading}
              >
                {loading
                  ? "Uploading & Publishing..."
                  : "Publish Product"}
              </button>

            </div>

          </form>

        </div>
      </div>
    </>
  );
}