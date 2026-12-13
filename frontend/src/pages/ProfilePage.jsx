import { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import {
  User,
  Save,
  FilePlus2,
  ArrowRight,
  Layers,
  Clock,
  Wrench,
  CheckCircle2,
  Search,
  Star,
  LayoutGrid,
  List,
  Eye,
  X,
  SearchCheck,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { complaintAPI, resolveMediaUrl } from "../services/api";
import { STATUS_LIST, formatDate, formatDateTime } from "../constants/civicData";
import DashboardCard from "../components/DashboardCard";
import ComplaintCard from "../components/ComplaintCard";
import ComplaintTimeline from "../components/ComplaintTimeline";
import { StatusBadge, PriorityBadge } from "../components/StatusBadge";
import LoadingSpinner from "../components/LoadingSpinner";
import EmptyState from "../components/EmptyState";

const ProfilePage = () => {
  const { user, updateProfile } = useAuth();
  const { showToast } = useToast();

  const [form, setForm] = useState({
    name: user?.name || "",
    phone: user?.phone || "",
    address: user?.address || "",
  });
  const [saving, setSaving] = useState(false);
  const [complaints, setComplaints] = useState([]);
  const [loadingComplaints, setLoadingComplaints] = useState(true);

  const [viewMode, setViewMode] = useState("cards"); // cards | table
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [selectedComplaint, setSelectedComplaint] = useState(null);

  // Inline feedback modal/state
  const [feedbackTarget, setFeedbackTarget] = useState(null);
  const [rating, setRating] = useState(5);
  const [feedbackComment, setFeedbackComment] = useState("");
  const [submittingFeedback, setSubmittingFeedback] = useState(false);

  useEffect(() => {
    setForm({
      name: user?.name || "",
      phone: user?.phone || "",
      address: user?.address || "",
    });
  }, [user]);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const { data } = await complaintAPI.getAll();
        if (active) setComplaints(data.complaints || []);
      } catch {
        // ignore
      } finally {
        if (active) setLoadingComplaints(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, []);

  const stats = useMemo(() => {
    const total = complaints.length;
    const pending = complaints.filter((c) =>
      ["Submitted", "Under Review", "Assigned"].includes(c.status)
    ).length;
    const inProgress = complaints.filter((c) => c.status === "In Progress").length;
    const resolved = complaints.filter((c) => c.status === "Resolved").length;
    return { total, pending, inProgress, resolved };
  }, [complaints]);

  const filteredComplaints = useMemo(() => {
    return complaints.filter((c) => {
      if (statusFilter && c.status !== statusFilter) return false;
      if (searchTerm.trim()) {
        const q = searchTerm.trim().toLowerCase();
        const hit =
          c.complaintId?.toLowerCase().includes(q) ||
          c.title?.toLowerCase().includes(q) ||
          c.category?.toLowerCase().includes(q) ||
          c.ward?.toLowerCase().includes(q) ||
          c.location?.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [complaints, statusFilter, searchTerm]);

  const resolvedComplaints = useMemo(
    () => complaints.filter((c) => c.status === "Resolved"),
    [complaints]
  );

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateProfile(form);
      showToast("Profile updated successfully.", "success");
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to update profile.", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleFeedbackSubmit = async (e) => {
    e.preventDefault();
    if (!feedbackTarget?._id) return;
    setSubmittingFeedback(true);
    try {
      const { data } = await complaintAPI.submitFeedback(feedbackTarget._id, {
        rating,
        comment: feedbackComment,
      });
      setComplaints((prev) =>
        prev.map((c) =>
          c._id === feedbackTarget._id
            ? { ...c, feedback: data.complaint.feedback }
            : c
        )
      );
      setFeedbackTarget(null);
      setFeedbackComment("");
      setRating(5);
      showToast("Thank you! Your feedback has been recorded.", "success");
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to submit feedback.", "error");
    } finally {
      setSubmittingFeedback(false);
    }
  };

  const initials = (user?.name || "C")
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="page-enter">
      {/* Welcome Banner */}
      <div className="page-banner">
        <div
          className="container"
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 20,
            flexWrap: "wrap",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <div
              style={{
                width: 56,
                height: 56,
                borderRadius: 16,
                background: "linear-gradient(135deg, #2563eb, #4f46e5)",
                display: "grid",
                placeItems: "center",
                fontWeight: 800,
                fontSize: "1.25rem",
                color: "#fff",
                boxShadow: "0 8px 20px rgba(37, 99, 235, 0.35)",
              }}
            >
              {initials}
            </div>
            <div>
              <div style={{ fontSize: "0.76rem", color: "#93c5fd", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em" }}>
                {user?.role === "citizen" ? "Citizen Dashboard" : "Portal Account"}
              </div>
              <h1>Welcome back, {user?.name}</h1>
              <p>
                Track your submitted grievances, monitor live updates, and manage your civic profile.
              </p>
            </div>
          </div>

          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <Link to="/register-complaint" className="btn btn-primary">
              <FilePlus2 size={17} /> Report New Issue
            </Link>
            <Link to="/track" className="btn btn-outline-light">
              <SearchCheck size={17} /> Track by ID
            </Link>
          </div>
        </div>
      </div>

      <div
        className="container"
        style={{ padding: "32px 20px 60px", display: "flex", flexDirection: "column", gap: 28 }}
      >
        {/* Statistics Row */}
        <div className="grid-4">
          <DashboardCard
            title="Total Complaints"
            value={stats.total}
            subtitle="All submitted grievances"
            icon={Layers}
            iconClass="icon-box-blue"
          />
          <DashboardCard
            title="Pending"
            value={stats.pending}
            subtitle="Submitted / Under Review / Assigned"
            icon={Clock}
            iconClass="icon-box-amber"
          />
          <DashboardCard
            title="In Progress"
            value={stats.inProgress}
            subtitle="Active field action"
            icon={Wrench}
            iconClass="icon-box-indigo"
          />
          <DashboardCard
            title="Resolved"
            value={stats.resolved}
            subtitle="Completed & verified"
            icon={CheckCircle2}
            iconClass="icon-box-green"
          />
        </div>

        {/* Profile Summary & Edit Form */}
        <div className="grid-2" style={{ alignItems: "start" }}>
          <div className="card card-padded">
            <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 18 }}>
              <div className="icon-box icon-box-indigo">
                <User size={21} />
              </div>
              <div>
                <h2 style={{ fontSize: "1.2rem" }}>Profile Summary &amp; Settings</h2>
                <span className="badge badge-assigned" style={{ marginTop: 4, textTransform: "uppercase" }}>
                  Role: {user?.role}
                </span>
              </div>
            </div>

            <form onSubmit={handleSave} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div className="form-group">
                <label className="form-label">Full Name</label>
                <input
                  type="text"
                  className="form-control"
                  value={form.name}
                  onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Email (Read-Only)</label>
                <input
                  type="email"
                  className="form-control"
                  value={user?.email || ""}
                  disabled
                  style={{ background: "#f1f5f9", color: "var(--text-muted)" }}
                />
              </div>

              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Phone Number</label>
                  <input
                    type="tel"
                    className="form-control"
                    value={form.phone}
                    onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Address</label>
                  <input
                    type="text"
                    className="form-control"
                    value={form.address}
                    onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))}
                  />
                </div>
              </div>

              <div>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  <Save size={16} />
                  {saving ? "Saving..." : "Save Profile Changes"}
                </button>
              </div>
            </form>
          </div>

          {/* Feedback & Quick Actions Card */}
          <div className="card card-padded">
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, marginBottom: 14 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div className="icon-box icon-box-amber">
                  <Star size={20} />
                </div>
                <div>
                  <h2 style={{ fontSize: "1.18rem" }}>Citizen Feedback &amp; Ratings</h2>
                  <p style={{ fontSize: "0.82rem", color: "var(--text-muted)" }}>
                    Rate municipal resolution quality on closed complaints
                  </p>
                </div>
              </div>
            </div>

            {user?.department?.name && (
              <div style={{ background: "var(--primary-50)", padding: 12, borderRadius: 10, marginBottom: 14, border: "1px solid var(--primary-100)" }}>
                <div className="form-hint">Assigned Municipal Department</div>
                <strong>{user.department.name}</strong>
              </div>
            )}

            {resolvedComplaints.length === 0 ? (
              <div style={{ background: "#f8fafc", padding: 18, borderRadius: 12, border: "1px solid var(--border-color)", color: "var(--text-muted)", fontSize: "0.88rem" }}>
                Once your reported complaints are marked <strong>Resolved</strong>, you can submit satisfaction ratings and comments here.
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 10, maxHeight: 290, overflowY: "auto" }}>
                {resolvedComplaints.slice(0, 5).map((c) => (
                  <div
                    key={c._id}
                    style={{
                      background: "#f8fafc",
                      border: "1px solid var(--border-color)",
                      borderRadius: 12,
                      padding: 13,
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: 12,
                      flexWrap: "wrap",
                    }}
                  >
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ fontFamily: "monospace", fontSize: "0.78rem", fontWeight: 700, color: "var(--primary)" }}>
                        {c.complaintId}
                      </div>
                      <div style={{ fontWeight: 600, fontSize: "0.88rem", color: "var(--text-primary)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {c.title}
                      </div>
                    </div>

                    {c.feedback?.rating ? (
                      <div style={{ display: "flex", alignItems: "center", gap: 4, background: "#fffbeb", padding: "4px 10px", borderRadius: 999, border: "1px solid #fde68a" }}>
                        <Star size={14} fill="#f59e0b" color="#f59e0b" />
                        <strong style={{ fontSize: "0.8rem" }}>{c.feedback.rating}/5</strong>
                      </div>
                    ) : user?.role === "citizen" ? (
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => {
                          setFeedbackTarget(c);
                          setRating(5);
                          setFeedbackComment("");
                        }}
                      >
                        <Star size={14} /> Rate Resolution
                      </button>
                    ) : (
                      <span className="badge badge-submitted">No feedback yet</span>
                    )}
                  </div>
                ))}
              </div>
            )}

            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 18 }}>
              <Link to="/register-complaint" className="btn btn-outline btn-sm">
                <FilePlus2 size={15} /> Register Complaint
              </Link>
              {(user?.role === "admin" || user?.role === "officer") && (
                <Link to="/dashboard" className="btn btn-navy btn-sm">
                  Open Staff Dashboard <ArrowRight size={15} />
                </Link>
              )}
            </div>
          </div>
        </div>

        {/* Complaint History Section */}
        <div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 14,
              flexWrap: "wrap",
              marginBottom: 16,
            }}
          >
            <div>
              <h2 style={{ fontSize: "1.35rem" }}>
                {user?.role === "citizen"
                  ? "Complaint History & Live Status"
                  : "Department / Assigned Complaints"}
              </h2>
              <p style={{ fontSize: "0.85rem", color: "var(--text-muted)" }}>
                Filter your complaints or switch between card and table views.
              </p>
            </div>

            <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
              <div style={{ position: "relative" }}>
                <Search size={15} color="#64748b" style={{ position: "absolute", left: 10, top: 11 }} />
                <input
                  type="text"
                  className="form-control"
                  style={{ paddingLeft: 32, width: 210, paddingTop: 7, paddingBottom: 7 }}
                  placeholder="Search ID, title..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              <select
                className="form-control"
                style={{ width: 160, paddingTop: 7, paddingBottom: 7 }}
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="">All Statuses</option>
                {STATUS_LIST.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
              <div style={{ display: "inline-flex", border: "1px solid var(--border-color)", borderRadius: 8, overflow: "hidden", background: "#fff" }}>
                <button
                  type="button"
                  onClick={() => setViewMode("cards")}
                  className="btn btn-ghost btn-sm"
                  style={{
                    borderRadius: 0,
                    background: viewMode === "cards" ? "var(--primary-50)" : "transparent",
                    color: viewMode === "cards" ? "var(--primary)" : "var(--text-muted)",
                  }}
                  title="Card View"
                >
                  <LayoutGrid size={16} />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("table")}
                  className="btn btn-ghost btn-sm"
                  style={{
                    borderRadius: 0,
                    background: viewMode === "table" ? "var(--primary-50)" : "transparent",
                    color: viewMode === "table" ? "var(--primary)" : "var(--text-muted)",
                  }}
                  title="Table View"
                >
                  <List size={16} />
                </button>
              </div>
            </div>
          </div>

          {loadingComplaints ? (
            <LoadingSpinner label="Loading complaint records..." />
          ) : filteredComplaints.length === 0 ? (
            <EmptyState
              title="No Complaints Found"
              description={
                complaints.length === 0
                  ? "You haven't filed any complaints yet. Report your first civic issue now."
                  : "No complaints match your current filter."
              }
              action={
                <Link to="/register-complaint" className="btn btn-primary">
                  Report an Issue
                </Link>
              }
            />
          ) : viewMode === "cards" ? (
            <div className="grid-3">
              {filteredComplaints.map((c) => (
                <ComplaintCard key={c._id} complaint={c} />
              ))}
            </div>
          ) : (
            <div className="card">
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Complaint ID</th>
                      <th>Title</th>
                      <th>Category</th>
                      <th>Ward &amp; Area</th>
                      <th>Date</th>
                      <th>Priority</th>
                      <th>Status</th>
                      <th style={{ textAlign: "right" }}>Details</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredComplaints.map((c) => (
                      <tr key={c._id}>
                        <td>
                          <span style={{ fontFamily: "monospace", fontWeight: 700, color: "var(--primary)" }}>
                            {c.complaintId}
                          </span>
                        </td>
                        <td style={{ fontWeight: 600, maxWidth: 220 }}>{c.title}</td>
                        <td>{c.category}</td>
                        <td>{c.ward} • {c.location}</td>
                        <td style={{ whiteSpace: "nowrap" }}>{formatDate(c.createdAt)}</td>
                        <td><PriorityBadge priority={c.priority} /></td>
                        <td><StatusBadge status={c.status} /></td>
                        <td style={{ textAlign: "right" }}>
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => setSelectedComplaint(c)}
                          >
                            <Eye size={14} /> History
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Complaint Detail & Timeline Modal */}
      {selectedComplaint && (
        <div className="modal-backdrop" onClick={() => setSelectedComplaint(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="card-header">
              <div>
                <span style={{ fontFamily: "monospace", fontWeight: 800, color: "var(--primary)" }}>
                  {selectedComplaint.complaintId}
                </span>
                <h3 style={{ fontSize: "1.18rem", marginTop: 2 }}>
                  {selectedComplaint.title}
                </h3>
              </div>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setSelectedComplaint(null)}
              >
                <X size={18} />
              </button>
            </div>
            <div className="card-body" style={{ display: "flex", flexDirection: "column", gap: 18 }}>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <StatusBadge status={selectedComplaint.status} />
                <PriorityBadge priority={selectedComplaint.priority} />
                <span className="badge badge-submitted">{selectedComplaint.category}</span>
              </div>
              <p style={{ color: "var(--text-secondary)" }}>{selectedComplaint.description}</p>
              <div style={{ fontSize: "0.84rem", color: "var(--text-muted)" }}>
                Submitted: {formatDateTime(selectedComplaint.createdAt)} • {selectedComplaint.ward}, {selectedComplaint.location}
              </div>
              {selectedComplaint.image && (
                <img
                  src={resolveMediaUrl(selectedComplaint.image)}
                  alt="Reported issue"
                  style={{ maxHeight: 200, width: "100%", objectFit: "cover", borderRadius: 10 }}
                />
              )}
              <ComplaintTimeline
                status={selectedComplaint.status}
                statusHistory={selectedComplaint.statusHistory || []}
                rejectionReason={selectedComplaint.officerRemarks || selectedComplaint.resolutionNotes}
              />
            </div>
          </div>
        </div>
      )}

      {/* Citizen Feedback Modal */}
      {feedbackTarget && (
        <div className="modal-backdrop" onClick={() => setFeedbackTarget(null)}>
          <div className="modal-card" style={{ maxWidth: 520 }} onClick={(e) => e.stopPropagation()}>
            <div className="card-header">
              <div>
                <span style={{ fontFamily: "monospace", fontWeight: 800, color: "var(--primary)" }}>
                  {feedbackTarget.complaintId}
                </span>
                <h3 style={{ fontSize: "1.15rem", marginTop: 2 }}>
                  Rate Complaint Resolution
                </h3>
              </div>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setFeedbackTarget(null)}
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleFeedbackSubmit} className="card-body" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <p style={{ fontSize: "0.9rem", color: "var(--text-secondary)" }}>
                {feedbackTarget.title}
              </p>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{ fontSize: "0.88rem", fontWeight: 600 }}>Your Rating:</span>
                {[1, 2, 3, 4, 5].map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setRating(num)}
                    style={{ border: "none", background: "transparent", cursor: "pointer", padding: 2 }}
                  >
                    <Star
                      size={24}
                      fill={num <= rating ? "#f59e0b" : "none"}
                      color="#f59e0b"
                    />
                  </button>
                ))}
              </div>
              <div className="form-group">
                <label className="form-label">Feedback Comments (Optional)</label>
                <textarea
                  className="form-control"
                  value={feedbackComment}
                  onChange={(e) => setFeedbackComment(e.target.value)}
                  placeholder="Share how satisfied you are with the municipal resolution..."
                />
              </div>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
                <button type="button" className="btn btn-outline" onClick={() => setFeedbackTarget(null)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={submittingFeedback}>
                  {submittingFeedback ? "Submitting..." : "Submit Feedback"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProfilePage;
