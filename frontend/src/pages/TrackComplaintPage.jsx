import { useState, useEffect, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Search,
  SearchCheck,
  MapPin,
  Calendar,
  Building2,
  UserCheck,
  MessageSquare,
  Star,
  Image as ImageIcon,
} from "lucide-react";
import { complaintAPI, resolveMediaUrl } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { formatDateTime } from "../constants/civicData";
import { StatusBadge, PriorityBadge } from "../components/StatusBadge";
import ComplaintTimeline from "../components/ComplaintTimeline";
import LoadingSpinner from "../components/LoadingSpinner";
import EmptyState from "../components/EmptyState";

const TrackComplaintPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { isAuthenticated, user, uiPrefs, updateUiPrefs } = useAuth();
  const { showToast } = useToast();

  const initialId = searchParams.get("id") || uiPrefs?.lastTrackedId || "";
  const [queryId, setQueryId] = useState(initialId);
  const [complaint, setComplaint] = useState(null);
  const [myComplaints, setMyComplaints] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadingMine, setLoadingMine] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const [rating, setRating] = useState(5);
  const [feedbackComment, setFeedbackComment] = useState("");
  const [submittingFeedback, setSubmittingFeedback] = useState(false);

  const performTrack = useCallback(
    async (idToTrack) => {
      const cleaned = (idToTrack || "").trim().toUpperCase();
      if (!cleaned) return;
      setLoading(true);
      setErrorMsg("");
      try {
        const { data } = await complaintAPI.track(cleaned);
        setComplaint(data.complaint);
        updateUiPrefs({ lastTrackedId: cleaned });
      } catch (err) {
        setComplaint(null);
        setErrorMsg(
          err.response?.data?.message ||
            `No complaint found matching "${cleaned}".`
        );
      } finally {
        setLoading(false);
      }
    },
    [updateUiPrefs]
  );

  useEffect(() => {
    const paramId = searchParams.get("id");
    if (paramId) {
      setQueryId(paramId);
      performTrack(paramId);
    }
  }, [searchParams, performTrack]);

  useEffect(() => {
    if (!isAuthenticated) {
      setMyComplaints([]);
      return;
    }
    let active = true;
    const loadMine = async () => {
      setLoadingMine(true);
      try {
        const { data } = await complaintAPI.getAll();
        if (active) setMyComplaints(data.complaints || []);
      } catch {
        // ignore
      } finally {
        if (active) setLoadingMine(false);
      }
    };
    loadMine();
    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (!queryId.trim()) {
      showToast("Please enter a complaint reference number.", "warning");
      return;
    }
    const clean = queryId.trim().toUpperCase();
    setSearchParams({ id: clean });
    performTrack(clean);
  };

  const handleFeedbackSubmit = async (e) => {
    e.preventDefault();
    if (!complaint?._id) return;
    setSubmittingFeedback(true);
    try {
      const { data } = await complaintAPI.submitFeedback(complaint._id, {
        rating,
        comment: feedbackComment,
      });
      setComplaint((prev) => ({ ...prev, feedback: data.complaint.feedback }));
      showToast("Feedback submitted successfully. Thank you!", "success");
    } catch (err) {
      showToast(
        err.response?.data?.message || "Could not submit feedback.",
        "error"
      );
    } finally {
      setSubmittingFeedback(false);
    }
  };

  const sampleIds = ["CMP-2026-0001", "CMP-2026-0007", "CMP-2026-0018", "CMP-2026-0019"];

  return (
    <div className="page-enter">
      <div className="page-banner">
        <div className="container">
          <h1>Track Municipal Complaint Status</h1>
          <p>
            Search by your Complaint Reference Number to inspect live progress, department assignment, and field resolution proof.
          </p>
        </div>
      </div>

      <div className="container" style={{ padding: "32px 20px 60px" }}>
        {/* Search Box */}
        <div className="card card-padded" style={{ marginBottom: 24 }}>
          <form
            onSubmit={handleSearchSubmit}
            style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}
          >
            <div style={{ position: "relative", flex: 1, minWidth: 240 }}>
              <Search
                size={18}
                color="#64748b"
                style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)" }}
              />
              <input
                type="text"
                className="form-control"
                value={queryId}
                onChange={(e) => setQueryId(e.target.value)}
                placeholder="Enter Complaint Reference Number (e.g. CMP-2026-0001)"
                style={{ paddingLeft: 42, height: 46 }}
              />
            </div>
            <button type="submit" className="btn btn-primary btn-lg">
              <SearchCheck size={18} /> Track Complaint
            </button>
          </form>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              flexWrap: "wrap",
              marginTop: 14,
              fontSize: "0.8rem",
              color: "var(--text-muted)",
            }}
          >
            <span>Quick lookup IDs:</span>
            {sampleIds.map((sid) => (
              <button
                key={sid}
                type="button"
                onClick={() => {
                  setQueryId(sid);
                  setSearchParams({ id: sid });
                  performTrack(sid);
                }}
                style={{
                  border: "1px solid var(--border-strong)",
                  background: "#f8fafc",
                  borderRadius: 7,
                  padding: "4px 10px",
                  fontSize: "0.78rem",
                  fontFamily: "monospace",
                  fontWeight: 600,
                  cursor: "pointer",
                  color: "var(--primary)",
                }}
              >
                {sid}
              </button>
            ))}
          </div>
        </div>

        {/* Citizen's Own Complaints Quick Strip */}
        {isAuthenticated && (
          <div className="card card-padded" style={{ marginBottom: 24 }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 14,
                flexWrap: "wrap",
                gap: 8,
              }}
            >
              <div>
                <h2 style={{ fontSize: "1.1rem" }}>
                  {user?.role === "citizen"
                    ? "My Submitted Complaints"
                    : "Recent Portal Complaints"}
                </h2>
                <p style={{ fontSize: "0.82rem", color: "var(--text-muted)" }}>
                  Select any complaint below to view its live vertical timeline.
                </p>
              </div>
              <span className="badge badge-assigned">
                {myComplaints.length} records
              </span>
            </div>

            {loadingMine ? (
              <LoadingSpinner label="Loading your complaints..." />
            ) : myComplaints.length === 0 ? (
              <p style={{ fontSize: "0.88rem", color: "var(--text-muted)" }}>
                You haven't submitted any complaints yet.
              </p>
            ) : (
              <div style={{ display: "flex", gap: 12, overflowX: "auto", paddingBottom: 6 }}>
                {myComplaints.slice(0, 8).map((c) => {
                  const selected = complaint?.complaintId === c.complaintId;
                  return (
                    <button
                      key={c._id}
                      type="button"
                      onClick={() => {
                        setQueryId(c.complaintId);
                        setSearchParams({ id: c.complaintId });
                        performTrack(c.complaintId);
                      }}
                      style={{
                        minWidth: 240,
                        textAlign: "left",
                        padding: 13,
                        borderRadius: 12,
                        border: selected
                          ? "2px solid var(--primary)"
                          : "1px solid var(--border-color)",
                        background: selected ? "var(--primary-50)" : "#f8fafc",
                        cursor: "pointer",
                        transition: "all 0.16s ease",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          gap: 6,
                          marginBottom: 6,
                        }}
                      >
                        <span style={{ fontFamily: "monospace", fontWeight: 700, color: "var(--primary)", fontSize: "0.8rem" }}>
                          {c.complaintId}
                        </span>
                        <StatusBadge status={c.status} />
                      </div>
                      <div
                        style={{
                          fontSize: "0.86rem",
                          fontWeight: 600,
                          color: "var(--text-primary)",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {c.title}
                      </div>
                      <div style={{ fontSize: "0.75rem", color: "var(--text-muted)", marginTop: 4 }}>
                        {c.category} • {c.ward}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Result Area */}
        {loading ? (
          <LoadingSpinner label="Fetching complaint record from database..." />
        ) : errorMsg ? (
          <EmptyState
            title="Complaint Not Found"
            description={errorMsg}
          />
        ) : !complaint ? (
          <EmptyState
            icon={SearchCheck}
            title="Enter a Reference ID to Track"
            description="Search with your Complaint Reference Number (such as CMP-2026-0001) to view department assignment, officer remarks, vertical resolution timeline, and completion photos."
          />
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
            {/* Header Summary */}
            <div className="card card-padded">
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "flex-start",
                  gap: 16,
                  flexWrap: "wrap",
                  paddingBottom: 18,
                  borderBottom: "1px solid var(--border-color)",
                }}
              >
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                    <span
                      style={{
                        fontFamily: "monospace",
                        fontSize: "1.05rem",
                        fontWeight: 800,
                        color: "var(--primary)",
                        background: "var(--primary-50)",
                        border: "1px solid var(--primary-100)",
                        padding: "4px 11px",
                        borderRadius: 8,
                      }}
                    >
                      {complaint.complaintId}
                    </span>
                    <StatusBadge status={complaint.status} />
                    <PriorityBadge priority={complaint.priority} />
                  </div>
                  <h2 style={{ fontSize: "1.45rem", marginTop: 12 }}>
                    {complaint.title}
                  </h2>
                  <p style={{ color: "var(--text-secondary)", marginTop: 8, fontSize: "0.95rem" }}>
                    {complaint.description}
                  </p>
                </div>
              </div>

              <div className="grid-4" style={{ marginTop: 20 }}>
                <div style={{ background: "#f8fafc", padding: 12, borderRadius: 10 }}>
                  <div className="form-hint">Category</div>
                  <strong style={{ color: "var(--secondary)" }}>{complaint.category}</strong>
                </div>
                <div style={{ background: "#f8fafc", padding: 12, borderRadius: 10 }}>
                  <div className="form-hint">Location &amp; Ward</div>
                  <strong style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                    <MapPin size={14} color="#64748b" />
                    {complaint.location}, {complaint.ward}
                  </strong>
                </div>
                <div style={{ background: "#f8fafc", padding: 12, borderRadius: 10 }}>
                  <div className="form-hint">Assigned Department</div>
                  <strong style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                    <Building2 size={14} color="#64748b" />
                    {complaint.department?.name || "Pending Assignment"}
                  </strong>
                </div>
                <div style={{ background: "#f8fafc", padding: 12, borderRadius: 10 }}>
                  <div className="form-hint">Assigned Officer</div>
                  <strong style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                    <UserCheck size={14} color="#64748b" />
                    {complaint.assignedOfficer?.name || "To be assigned"}
                  </strong>
                </div>
                <div style={{ background: "#f8fafc", padding: 12, borderRadius: 10 }}>
                  <div className="form-hint">Submitted On</div>
                  <strong style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                    <Calendar size={14} color="#64748b" />
                    {formatDateTime(complaint.createdAt)}
                  </strong>
                </div>
                {complaint.resolvedAt && (
                  <div style={{ background: "#f0fdf4", padding: 12, borderRadius: 10, border: "1px solid #dcfce7" }}>
                    <div className="form-hint">Resolved On</div>
                    <strong style={{ color: "var(--success-600)" }}>
                      {formatDateTime(complaint.resolvedAt)}
                    </strong>
                  </div>
                )}
              </div>
            </div>

            {/* Vertical Timeline + Remarks & Photos */}
            <div className="grid-2" style={{ alignItems: "start" }}>
              <div className="card card-padded">
                <h3 style={{ fontSize: "1.15rem", marginBottom: 4 }}>
                  Complaint Progress Timeline
                </h3>
                <p style={{ fontSize: "0.84rem", color: "var(--text-muted)", marginBottom: 18 }}>
                  Real-time vertical progress from submission to municipal resolution.
                </p>

                <ComplaintTimeline
                  status={complaint.status}
                  statusHistory={complaint.statusHistory || []}
                  rejectionReason={complaint.officerRemarks || complaint.resolutionNotes}
                />
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
                <div className="card card-padded">
                  <h3 style={{ fontSize: "1.1rem", marginBottom: 14, display: "flex", alignItems: "center", gap: 8 }}>
                    <MessageSquare size={18} color="#2563eb" />
                    Officer Remarks &amp; Resolution Notes
                  </h3>
                  <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                    <div style={{ background: "#f8fafc", padding: 14, borderRadius: 10, border: "1px solid var(--border-color)" }}>
                      <div className="form-hint">Officer Remarks</div>
                      <p style={{ fontSize: "0.9rem", color: "var(--text-primary)", marginTop: 4 }}>
                        {complaint.officerRemarks || "No remarks recorded yet."}
                      </p>
                    </div>
                    <div style={{ background: "#f0fdf4", padding: 14, borderRadius: 10, border: "1px solid #dcfce7" }}>
                      <div className="form-hint">Resolution Notes</div>
                      <p style={{ fontSize: "0.9rem", color: "var(--text-primary)", marginTop: 4 }}>
                        {complaint.resolutionNotes ||
                          "Resolution details will appear once the field team completes work."}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="card card-padded">
                  <h3 style={{ fontSize: "1.1rem", marginBottom: 14, display: "flex", alignItems: "center", gap: 8 }}>
                    <ImageIcon size={18} color="#4f46e5" />
                    Before &amp; After Photo Evidence
                  </h3>
                  <div className="grid-2" style={{ gap: 12 }}>
                    <div>
                      <div className="form-hint" style={{ marginBottom: 6 }}>
                        Reported Issue Photo
                      </div>
                      {complaint.image ? (
                        <img
                          src={resolveMediaUrl(complaint.image)}
                          alt="Before issue"
                          style={{
                            width: "100%",
                            height: 160,
                            objectFit: "cover",
                            borderRadius: 10,
                            border: "1px solid var(--border-strong)",
                          }}
                        />
                      ) : (
                        <div
                          style={{
                            height: 160,
                            background: "#f8fafc",
                            border: "1px dashed var(--border-strong)",
                            borderRadius: 10,
                            display: "grid",
                            placeItems: "center",
                            fontSize: "0.8rem",
                            color: "var(--text-muted)",
                          }}
                        >
                          No photo uploaded
                        </div>
                      )}
                    </div>
                    <div>
                      <div className="form-hint" style={{ marginBottom: 6 }}>
                        After Resolution Photo
                      </div>
                      {complaint.resolutionImage ? (
                        <img
                          src={resolveMediaUrl(complaint.resolutionImage)}
                          alt="After resolution"
                          style={{
                            width: "100%",
                            height: 160,
                            objectFit: "cover",
                            borderRadius: 10,
                            border: "1px solid #bbf7d0",
                          }}
                        />
                      ) : (
                        <div
                          style={{
                            height: 160,
                            background: "#f8fafc",
                            border: "1px dashed var(--border-strong)",
                            borderRadius: 10,
                            display: "grid",
                            placeItems: "center",
                            fontSize: "0.8rem",
                            color: "var(--text-muted)",
                          }}
                        >
                          Pending completion photo
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Citizen Feedback Section */}
            {complaint.status === "Resolved" && (
              <div className="card card-padded">
                <h3 style={{ fontSize: "1.12rem", marginBottom: 12, display: "flex", alignItems: "center", gap: 8 }}>
                  <Star size={18} color="#f59e0b" />
                  Citizen Resolution Feedback
                </h3>

                {complaint.feedback?.rating ? (
                  <div style={{ background: "#fffbeb", border: "1px solid #fde68a", padding: 16, borderRadius: 12 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 6 }}>
                      {Array.from({ length: 5 }).map((_, idx) => (
                        <Star
                          key={idx}
                          size={18}
                          fill={idx < complaint.feedback.rating ? "#f59e0b" : "none"}
                          color="#f59e0b"
                        />
                      ))}
                      <strong style={{ marginLeft: 6 }}>
                        {complaint.feedback.rating} / 5
                      </strong>
                    </div>
                    {complaint.feedback.comment && (
                      <p style={{ fontSize: "0.92rem", color: "var(--text-secondary)" }}>
                        “{complaint.feedback.comment}”
                      </p>
                    )}
                  </div>
                ) : complaint.isOwner ? (
                  <form onSubmit={handleFeedbackSubmit} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <span style={{ fontSize: "0.88rem", fontWeight: 600 }}>Your Rating:</span>
                      {[1, 2, 3, 4, 5].map((num) => (
                        <button
                          key={num}
                          type="button"
                          onClick={() => setRating(num)}
                          style={{
                            border: "none",
                            background: "transparent",
                            cursor: "pointer",
                            padding: 2,
                          }}
                        >
                          <Star
                            size={24}
                            fill={num <= rating ? "#f59e0b" : "none"}
                            color="#f59e0b"
                          />
                        </button>
                      ))}
                    </div>
                    <textarea
                      className="form-control"
                      value={feedbackComment}
                      onChange={(e) => setFeedbackComment(e.target.value)}
                      placeholder="Share your feedback on how quickly and cleanly the municipal team resolved this issue..."
                    />
                    <div>
                      <button
                        type="submit"
                        className="btn btn-primary"
                        disabled={submittingFeedback}
                      >
                        {submittingFeedback ? "Submitting..." : "Submit Citizen Feedback"}
                      </button>
                    </div>
                  </form>
                ) : (
                  <p style={{ fontSize: "0.86rem", color: "var(--text-muted)" }}>
                    No citizen feedback submitted for this resolved complaint yet.
                  </p>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default TrackComplaintPage;
