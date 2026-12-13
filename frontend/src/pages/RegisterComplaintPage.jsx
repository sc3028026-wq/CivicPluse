import { useState, useEffect } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  FilePlus2,
  UploadCloud,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  X,
  SearchCheck,
  Lock,
  MapPin,
  FileText,
  UserCheck,
} from "lucide-react";
import { complaintAPI, analyticsAPI } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import {
  ISSUE_CATEGORIES,
  WARDS,
  LOCATION_ZONES,
  PRIORITIES,
  formatDateTime,
} from "../constants/civicData";
import { StatusBadge } from "../components/StatusBadge";

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];

const RegisterComplaintPage = () => {
  const { user, isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const initialCategory = searchParams.get("category") || "Road Damage";

  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [createdComplaint, setCreatedComplaint] = useState(null);
  const [isDragging, setIsDragging] = useState(false);

  const [form, setForm] = useState({
    title: "",
    category: ISSUE_CATEGORIES.some((c) => c.name === initialCategory)
      ? initialCategory
      : "Road Damage",
    description: "",
    priority: "Medium",
    ward: "Ward 01",
    location: "Main Market",
    address: "",
    citizenName: user?.name || "",
    contactNumber: user?.phone || "",
    contactEmail: user?.email || "",
  });

  const [errors, setErrors] = useState({});
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState("");
  const [suggestion, setSuggestion] = useState(null);

  useEffect(() => {
    if (user) {
      setForm((prev) => ({
        ...prev,
        citizenName: prev.citizenName || user.name || "",
        contactNumber: prev.contactNumber || user.phone || "",
        contactEmail: prev.contactEmail || user.email || "",
        address: prev.address || user.address || "",
      }));
    }
  }, [user]);

  useEffect(() => {
    const text = `${form.title} ${form.description}`.trim();
    if (text.length < 15) {
      setSuggestion(null);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const { data } = await analyticsAPI.getInsights(text);
        if (data?.suggestion) {
          setSuggestion(data.suggestion);
        }
      } catch {
        // ignore suggestion failures
      }
    }, 450);
    return () => clearTimeout(timer);
  }, [form.title, form.description]);

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: "" }));
    }
  };

  const processSelectedFile = (file) => {
    if (!file) return;

    if (!ALLOWED_TYPES.includes(file.type)) {
      const msg = "Invalid file type. Please upload JPG, JPEG, PNG, or WEBP.";
      setErrors((prev) => ({ ...prev, image: msg }));
      showToast(msg, "error");
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      const msg = "Image file size must be 5 MB or less.";
      setErrors((prev) => ({ ...prev, image: msg }));
      showToast(msg, "error");
      return;
    }

    setErrors((prev) => ({ ...prev, image: "" }));
    if (photoPreview) URL.revokeObjectURL(photoPreview);
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  };

  const handleFileChange = (e) => {
    processSelectedFile(e.target.files?.[0]);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const droppedFile = e.dataTransfer.files?.[0];
    processSelectedFile(droppedFile);
  };

  const clearPhoto = () => {
    setPhotoFile(null);
    if (photoPreview) URL.revokeObjectURL(photoPreview);
    setPhotoPreview("");
  };

  const validateForm = () => {
    const nextErrors = {};
    if (!form.title.trim() || form.title.trim().length < 5) {
      nextErrors.title = "Please enter a clear title (at least 5 characters).";
    }
    if (!form.category) {
      nextErrors.category = "Please select an issue category.";
    }
    if (!form.description.trim() || form.description.trim().length < 15) {
      nextErrors.description =
        "Please provide a detailed description (at least 15 characters).";
    }
    if (!form.ward) nextErrors.ward = "Please select a ward.";
    if (!form.location.trim()) nextErrors.location = "Please specify area/zone.";
    if (!form.address.trim() || form.address.trim().length < 6) {
      nextErrors.address = "Please enter the full street address or landmark.";
    }
    if (!form.citizenName.trim()) {
      nextErrors.citizenName = "Citizen name is required.";
    }
    if (!form.contactNumber.trim() || form.contactNumber.trim().length < 7) {
      nextErrors.contactNumber = "Valid contact number is required.";
    }
    if (form.contactEmail && !/^\S+@\S+\.\S+$/.test(form.contactEmail.trim())) {
      nextErrors.contactEmail = "Please enter a valid email address.";
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleProceedReview = (e) => {
    e.preventDefault();
    if (!validateForm()) {
      showToast("Please fix the highlighted fields before reviewing.", "warning");
      return;
    }
    setStep(2);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleFinalSubmit = async () => {
    setSubmitting(true);
    try {
      const payload = new FormData();
      Object.entries(form).forEach(([k, v]) => payload.append(k, v));
      if (photoFile) {
        payload.append("image", photoFile);
      }

      const { data } = await complaintAPI.create(payload);
      setCreatedComplaint(data.complaint);
      setStep(3);
      showToast(
        `Complaint ${data.complaint.complaintId} registered successfully!`,
        "success"
      );
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) {
      const msg =
        error.response?.data?.message ||
        "Failed to submit complaint. Please try again.";
      showToast(msg, "error");
    } finally {
      setSubmitting(false);
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="page-enter">
        <div className="page-banner">
          <div className="container">
            <h1>Register a Municipal Complaint</h1>
            <p>Sign in with your citizen account to file and track municipal grievances.</p>
          </div>
        </div>
        <div className="container" style={{ padding: "56px 20px" }}>
          <div
            className="card card-padded"
            style={{ maxWidth: 560, margin: "0 auto", textAlign: "center", padding: "40px 28px" }}
          >
            <div
              className="icon-box icon-box-indigo"
              style={{ width: 62, height: 62, borderRadius: 18, margin: "0 auto 16px" }}
            >
              <Lock size={28} />
            </div>
            <h2 style={{ fontSize: "1.4rem", marginBottom: 10 }}>
              Citizen Sign-In Required
            </h2>
            <p style={{ color: "var(--text-secondary)", fontSize: "0.94rem", marginBottom: 24 }}>
              To ensure verified complaint tracking, automated status notifications, and resolution feedback, please sign in or create a citizen account before submitting an issue.
            </p>
            <div style={{ display: "flex", justifyContent: "center", gap: 12, flexWrap: "wrap" }}>
              <Link
                to={`/login?redirect=${encodeURIComponent("/register-complaint")}`}
                className="btn btn-primary btn-lg"
              >
                Sign In to Continue
              </Link>
              <Link
                to={`/register?redirect=${encodeURIComponent("/register-complaint")}`}
                className="btn btn-outline btn-lg"
              >
                Create Citizen Account
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page-enter">
      <div className="page-banner">
        <div className="container">
          <h1>Register a Municipal Complaint</h1>
          <p>
            Submit civic infrastructure or sanitation issues with exact ward location and photo evidence.
          </p>
        </div>
      </div>

      <div className="container" style={{ padding: "32px 20px 60px", maxWidth: 1040 }}>
        {/* Stepper Indicator */}
        <div
          className="card"
          style={{
            padding: "16px 24px",
            marginBottom: 24,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 12,
          }}
        >
          {[
            { n: 1, label: "Issue & Location Details" },
            { n: 2, label: "Review Before Submission" },
            { n: 3, label: "Reference Receipt" },
          ].map((item) => (
            <div
              key={item.n}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                fontWeight: step === item.n ? 700 : 500,
                color:
                  step > item.n
                    ? "var(--success-600)"
                    : step === item.n
                    ? "var(--text-primary)"
                    : "var(--text-muted)",
              }}
            >
              <span
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: "50%",
                  display: "grid",
                  placeItems: "center",
                  fontSize: "0.8rem",
                  fontWeight: 700,
                  background:
                    step > item.n
                      ? "var(--success-600)"
                      : step === item.n
                      ? "linear-gradient(135deg, var(--primary), var(--secondary))"
                      : "#e2e8f0",
                  color: step >= item.n ? "#fff" : "#475569",
                }}
              >
                {step > item.n ? "✓" : item.n}
              </span>
              <span style={{ fontSize: "0.9rem" }}>{item.label}</span>
            </div>
          ))}
        </div>

        {/* STEP 1 */}
        {step === 1 && (
          <form onSubmit={handleProceedReview} style={{ display: "flex", flexDirection: "column", gap: 24 }}>
            {/* Category Selection */}
            <div className="card card-padded">
              <div style={{ marginBottom: 18 }}>
                <span className="section-eyebrow">Step 1 of 4</span>
                <h2 style={{ fontSize: "1.2rem" }}>Select Complaint Category</h2>
                <p style={{ fontSize: "0.86rem", color: "var(--text-muted)", marginTop: 4 }}>
                  Choose the civic category that best represents the municipal issue.
                </p>
              </div>

              <div className="grid-4">
                {ISSUE_CATEGORIES.map((cat) => {
                  const Icon = cat.icon;
                  const selected = form.category === cat.name;
                  return (
                    <div
                      key={cat.name}
                      role="button"
                      tabIndex={0}
                      onClick={() => handleChange("category", cat.name)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") handleChange("category", cat.name);
                      }}
                      className={`category-card ${selected ? "selected" : ""}`}
                      style={{ padding: 15 }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <div className={`icon-box ${cat.colorClass}`} style={{ width: 38, height: 38 }}>
                          <Icon size={18} />
                        </div>
                        <strong style={{ fontSize: "0.9rem", color: "var(--text-primary)" }}>
                          {cat.name}
                        </strong>
                      </div>
                      <span style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>
                        {cat.description}
                      </span>
                    </div>
                  );
                })}
              </div>
              {errors.category && <div className="form-error" style={{ marginTop: 8 }}>{errors.category}</div>}
            </div>

            {/* Complaint Details */}
            <div className="card card-padded">
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 18 }}>
                <div className="icon-box icon-box-blue" style={{ width: 38, height: 38 }}>
                  <FileText size={18} />
                </div>
                <div>
                  <h2 style={{ fontSize: "1.18rem" }}>Complaint Title &amp; Description</h2>
                  <p style={{ fontSize: "0.82rem", color: "var(--text-muted)" }}>
                    Provide accurate details so municipal field teams can inspect quickly.
                  </p>
                </div>
              </div>

              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">
                    Complaint Title <span className="req">*</span>
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    value={form.title}
                    onChange={(e) => handleChange("title", e.target.value)}
                    placeholder="e.g. Deep potholes near Main Market Chowk"
                  />
                  {errors.title && <span className="form-error">{errors.title}</span>}
                </div>

                <div className="form-group">
                  <label className="form-label">Urgency / Priority Level</label>
                  <select
                    className="form-control"
                    value={form.priority}
                    onChange={(e) => handleChange("priority", e.target.value)}
                  >
                    {PRIORITIES.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group full">
                  <label className="form-label">
                    Detailed Description <span className="req">*</span>
                  </label>
                  <textarea
                    className="form-control"
                    value={form.description}
                    onChange={(e) => handleChange("description", e.target.value)}
                    placeholder="Describe the exact problem, duration, safety impact, and nearby landmarks..."
                  />
                  {errors.description && (
                    <span className="form-error">{errors.description}</span>
                  )}

                  {suggestion &&
                    suggestion.suggestedCategory !== form.category &&
                    suggestion.matchedKeywords?.length > 0 && (
                      <div
                        style={{
                          marginTop: 8,
                          padding: "11px 15px",
                          background: "var(--indigo-50)",
                          border: "1px solid var(--secondary-100)",
                          borderRadius: 10,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          gap: 10,
                          flexWrap: "wrap",
                        }}
                      >
                        <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "0.84rem", color: "var(--secondary)" }}>
                          <Sparkles size={16} />
                          <span>
                            Suggested category: <strong>{suggestion.suggestedCategory}</strong> ({suggestion.explanation})
                          </span>
                        </div>
                        <button
                          type="button"
                          className="btn btn-indigo btn-sm"
                          onClick={() => handleChange("category", suggestion.suggestedCategory)}
                        >
                          Switch Category
                        </button>
                      </div>
                    )}
                </div>
              </div>
            </div>

            {/* Ward & Location */}
            <div className="card card-padded">
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 18 }}>
                <div className="icon-box icon-box-indigo" style={{ width: 38, height: 38 }}>
                  <MapPin size={18} />
                </div>
                <div>
                  <h2 style={{ fontSize: "1.18rem" }}>Location &amp; Ward Selection</h2>
                  <p style={{ fontSize: "0.82rem", color: "var(--text-muted)" }}>
                    Identify the municipal ward and street landmark.
                  </p>
                </div>
              </div>

              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">
                    Ward Number <span className="req">*</span>
                  </label>
                  <select
                    className="form-control"
                    value={form.ward}
                    onChange={(e) => handleChange("ward", e.target.value)}
                  >
                    {WARDS.map((w) => (
                      <option key={w} value={w}>
                        {w}
                      </option>
                    ))}
                  </select>
                  {errors.ward && <span className="form-error">{errors.ward}</span>}
                </div>

                <div className="form-group">
                  <label className="form-label">
                    Area / Location Zone <span className="req">*</span>
                  </label>
                  <select
                    className="form-control"
                    value={form.location}
                    onChange={(e) => handleChange("location", e.target.value)}
                  >
                    {LOCATION_ZONES.map((z) => (
                      <option key={z} value={z}>
                        {z}
                      </option>
                    ))}
                  </select>
                  {errors.location && (
                    <span className="form-error">{errors.location}</span>
                  )}
                </div>

                <div className="form-group full">
                  <label className="form-label">
                    Full Street Address / Landmark <span className="req">*</span>
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    value={form.address}
                    onChange={(e) => handleChange("address", e.target.value)}
                    placeholder="e.g. Opposite State Bank Branch, Main Market Road"
                  />
                  {errors.address && (
                    <span className="form-error">{errors.address}</span>
                  )}
                </div>
              </div>
            </div>

            {/* Citizen Contact & Drag-and-Drop Photo Upload */}
            <div className="card card-padded">
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 18 }}>
                <div className="icon-box icon-box-teal" style={{ width: 38, height: 38 }}>
                  <UserCheck size={18} />
                </div>
                <div>
                  <h2 style={{ fontSize: "1.18rem" }}>Citizen Contact &amp; Photo Evidence</h2>
                  <p style={{ fontSize: "0.82rem", color: "var(--text-muted)" }}>
                    Contact details and optional photo proof of the civic issue.
                  </p>
                </div>
              </div>

              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">
                    Citizen Name <span className="req">*</span>
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    value={form.citizenName}
                    onChange={(e) => handleChange("citizenName", e.target.value)}
                  />
                  {errors.citizenName && (
                    <span className="form-error">{errors.citizenName}</span>
                  )}
                </div>

                <div className="form-group">
                  <label className="form-label">
                    Contact Number <span className="req">*</span>
                  </label>
                  <input
                    type="tel"
                    className="form-control"
                    value={form.contactNumber}
                    onChange={(e) => handleChange("contactNumber", e.target.value)}
                  />
                  {errors.contactNumber && (
                    <span className="form-error">{errors.contactNumber}</span>
                  )}
                </div>

                <div className="form-group full">
                  <label className="form-label">Optional Email</label>
                  <input
                    type="email"
                    className="form-control"
                    value={form.contactEmail}
                    onChange={(e) => handleChange("contactEmail", e.target.value)}
                    placeholder="citizen@example.com"
                  />
                  {errors.contactEmail && (
                    <span className="form-error">{errors.contactEmail}</span>
                  )}
                </div>

                <div className="form-group full">
                  <label className="form-label">
                    Issue Photo Upload (Drag &amp; Drop or Browse • Max 5 MB)
                  </label>

                  {!photoPreview ? (
                    <label
                      className={`upload-dropzone ${isDragging ? "dragging" : ""}`}
                      onDragOver={handleDragOver}
                      onDragLeave={handleDragLeave}
                      onDrop={handleDrop}
                    >
                      <div className="icon-box icon-box-blue" style={{ width: 52, height: 52 }}>
                        <UploadCloud size={26} />
                      </div>
                      <span style={{ fontWeight: 600, color: "var(--text-primary)", fontSize: "0.95rem" }}>
                        Drag &amp; drop an issue photograph here, or click to browse
                      </span>
                      <span style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>
                        Supported formats: JPG, JPEG, PNG, WEBP up to 5 MB
                      </span>
                      <input
                        type="file"
                        accept=".jpg,.jpeg,.png,.webp"
                        onChange={handleFileChange}
                        style={{ display: "none" }}
                      />
                    </label>
                  ) : (
                    <div
                      style={{
                        border: "1px solid var(--border-strong)",
                        borderRadius: 12,
                        padding: 14,
                        display: "flex",
                        alignItems: "center",
                        gap: 16,
                        flexWrap: "wrap",
                        background: "#f8fafc",
                      }}
                    >
                      <img
                        src={photoPreview}
                        alt="Issue preview"
                        style={{
                          width: 170,
                          height: 115,
                          objectFit: "cover",
                          borderRadius: 10,
                          border: "1px solid var(--border-color)",
                        }}
                      />
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 600, fontSize: "0.92rem", color: "var(--text-primary)" }}>
                          {photoFile?.name}
                        </div>
                        <div style={{ fontSize: "0.8rem", color: "var(--text-muted)", marginTop: 3 }}>
                          {(photoFile?.size / (1024 * 1024)).toFixed(2)} MB • Ready for upload
                        </div>
                        <button
                          type="button"
                          onClick={clearPhoto}
                          className="btn btn-outline btn-sm"
                          style={{ marginTop: 10 }}
                        >
                          <X size={14} /> Remove Photo
                        </button>
                      </div>
                    </div>
                  )}
                  {errors.image && <span className="form-error">{errors.image}</span>}
                </div>
              </div>
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 12 }}>
              <button type="submit" className="btn btn-primary btn-lg">
                Review Complaint Details <ArrowRight size={18} />
              </button>
            </div>
          </form>
        )}

        {/* STEP 2: REVIEW */}
        {step === 2 && (
          <div className="card card-padded" style={{ maxWidth: 860, margin: "0 auto" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 18 }}>
              <div className="icon-box icon-box-blue" style={{ width: 40, height: 40 }}>
                <AlertCircle size={20} />
              </div>
              <div>
                <h2 style={{ fontSize: "1.3rem" }}>Review Your Complaint Details</h2>
                <p style={{ fontSize: "0.84rem", color: "var(--text-muted)" }}>
                  Verify all details before submitting to the Municipal Control Room.
                </p>
              </div>
            </div>

            <div className="grid-2" style={{ gap: 16, marginBottom: 18 }}>
              <div style={{ background: "#f8fafc", padding: 14, borderRadius: 12, border: "1px solid var(--border-color)" }}>
                <div className="form-hint">Complaint Title</div>
                <strong style={{ color: "var(--text-primary)" }}>{form.title}</strong>
              </div>
              <div style={{ background: "#f8fafc", padding: 14, borderRadius: 12, border: "1px solid var(--border-color)" }}>
                <div className="form-hint">Category &amp; Priority</div>
                <strong style={{ color: "var(--text-primary)" }}>
                  {form.category} • {form.priority} Priority
                </strong>
              </div>
              <div style={{ background: "#f8fafc", padding: 14, borderRadius: 12, border: "1px solid var(--border-color)" }}>
                <div className="form-hint">Ward &amp; Area</div>
                <strong style={{ color: "var(--text-primary)" }}>
                  {form.ward} — {form.location}
                </strong>
              </div>
              <div style={{ background: "#f8fafc", padding: 14, borderRadius: 12, border: "1px solid var(--border-color)" }}>
                <div className="form-hint">Citizen Contact</div>
                <strong style={{ color: "var(--text-primary)" }}>
                  {form.citizenName} ({form.contactNumber})
                </strong>
              </div>
            </div>

            <div style={{ background: "#f8fafc", padding: 14, borderRadius: 12, border: "1px solid var(--border-color)", marginBottom: 16 }}>
              <div className="form-hint">Full Address</div>
              <strong>{form.address}</strong>
            </div>

            <div style={{ background: "#f8fafc", padding: 14, borderRadius: 12, border: "1px solid var(--border-color)", marginBottom: 18 }}>
              <div className="form-hint">Detailed Description</div>
              <p style={{ marginTop: 4, color: "var(--text-secondary)" }}>{form.description}</p>
            </div>

            {photoPreview && (
              <div style={{ marginBottom: 22 }}>
                <div className="form-hint" style={{ marginBottom: 6 }}>
                  Attached Photograph
                </div>
                <img
                  src={photoPreview}
                  alt="Complaint attachment preview"
                  style={{ maxHeight: 240, borderRadius: 12, border: "1px solid var(--border-strong)" }}
                />
              </div>
            )}

            <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setStep(1)}
                disabled={submitting}
              >
                <ArrowLeft size={16} /> Edit Details
              </button>
              <button
                type="button"
                className="btn btn-primary btn-lg"
                onClick={handleFinalSubmit}
                disabled={submitting}
              >
                <FilePlus2 size={18} />
                {submitting ? "Submitting Complaint..." : "Submit Complaint"}
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: SUCCESS RECEIPT */}
        {step === 3 && createdComplaint && (
          <div className="card card-padded" style={{ maxWidth: 680, margin: "0 auto", textAlign: "center", padding: "36px 28px" }}>
            <div
              className="icon-box icon-box-green"
              style={{ width: 68, height: 68, borderRadius: "50%", margin: "0 auto 16px" }}
            >
              <CheckCircle2 size={36} />
            </div>
            <h2 style={{ fontSize: "1.6rem", marginBottom: 8 }}>
              Complaint Registered Successfully!
            </h2>
            <p style={{ color: "var(--text-secondary)", marginBottom: 24 }}>
              Your municipal complaint has been saved and routed to the Municipal Control Room for verification.
            </p>

            <div
              style={{
                background: "#f8fafc",
                border: "1px solid var(--border-color)",
                borderRadius: 14,
                padding: 20,
                textAlign: "left",
                display: "grid",
                gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                gap: 16,
                marginBottom: 26,
              }}
            >
              <div>
                <div className="form-hint">Complaint Reference Number</div>
                <div
                  style={{
                    fontFamily: "monospace",
                    fontSize: "1.25rem",
                    fontWeight: 800,
                    color: "var(--primary)",
                    marginTop: 2,
                  }}
                >
                  {createdComplaint.complaintId}
                </div>
              </div>
              <div>
                <div className="form-hint">Initial Status</div>
                <div style={{ marginTop: 4 }}>
                  <StatusBadge status={createdComplaint.status} />
                </div>
              </div>
              <div>
                <div className="form-hint">Complaint Category</div>
                <strong>{createdComplaint.category}</strong>
              </div>
              <div>
                <div className="form-hint">Submission Date</div>
                <strong>{formatDateTime(createdComplaint.createdAt)}</strong>
              </div>
            </div>

            <div style={{ display: "flex", justifyContent: "center", gap: 12, flexWrap: "wrap" }}>
              <button
                type="button"
                className="btn btn-primary btn-lg"
                onClick={() =>
                  navigate(`/track?id=${encodeURIComponent(createdComplaint.complaintId)}`)
                }
              >
                <SearchCheck size={18} /> Track Complaint
              </button>
              <button
                type="button"
                className="btn btn-outline btn-lg"
                onClick={() => {
                  setCreatedComplaint(null);
                  setStep(1);
                  clearPhoto();
                  setForm((prev) => ({ ...prev, title: "", description: "" }));
                }}
              >
                File Another Complaint
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default RegisterComplaintPage;
