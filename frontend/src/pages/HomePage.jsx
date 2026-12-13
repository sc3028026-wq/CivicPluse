import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  FilePlus2,
  SearchCheck,
  ArrowRight,
  CheckCircle2,
  Clock,
  Activity,
  FileText,
  Building2,
  Megaphone,
  Phone,
  ClipboardCheck,
  UserCheck,
  Wrench,
  Sparkles,
  Search,
  Layers,
  ShieldCheck,
} from "lucide-react";
import { complaintAPI } from "../services/api";
import {
  ISSUE_CATEGORIES,
  MUNICIPAL_ANNOUNCEMENTS,
} from "../constants/civicData";
import ComplaintCard from "../components/ComplaintCard";
import { CardSkeleton } from "../components/LoadingSpinner";

const HOW_IT_WORKS = [
  {
    step: "01",
    title: "Report Civic Issue",
    description:
      "Submit complaint details, choose ward and category, and attach site photographs in under two minutes.",
    icon: ClipboardCheck,
    accent: "icon-box-blue",
  },
  {
    step: "02",
    title: "Control Room Triage",
    description:
      "Municipal administrators review submissions and assign the right department and field officer.",
    icon: UserCheck,
    accent: "icon-box-indigo",
  },
  {
    step: "03",
    title: "Field Action & Updates",
    description:
      "Assigned teams resolve the issue on-site and post timestamped remarks and completion photos.",
    icon: Wrench,
    accent: "icon-box-teal",
  },
  {
    step: "04",
    title: "Track & Rate Resolution",
    description:
      "Monitor live progress using your reference number and rate citizen satisfaction after closure.",
    icon: Sparkles,
    accent: "icon-box-green",
  },
];

const CitySkylineIllustration = () => (
  <svg
    viewBox="0 0 1200 220"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
    style={{
      position: "absolute",
      bottom: 0,
      left: 0,
      width: "100%",
      height: "auto",
      opacity: 0.14,
      pointerEvents: "none",
    }}
  >
    <path
      d="M0 220V165H48V118H96V145H136V90H194V132H238V68H298V140H340V104H402V150H454V54H522V135H570V88H638V148H690V72H762V136H816V102H880V152H936V64H1004V142H1064V112H1126V154H1164V128H1200V220H0Z"
      fill="url(#skylineGrad)"
    />
    <rect x="256" y="88" width="12" height="14" rx="2" fill="#93C5FD" />
    <rect x="274" y="88" width="12" height="14" rx="2" fill="#93C5FD" />
    <rect x="474" y="76" width="12" height="16" rx="2" fill="#C7D2FE" />
    <rect x="494" y="76" width="12" height="16" rx="2" fill="#C7D2FE" />
    <rect x="712" y="94" width="14" height="16" rx="2" fill="#93C5FD" />
    <rect x="734" y="94" width="14" height="16" rx="2" fill="#93C5FD" />
    <rect x="956" y="84" width="12" height="15" rx="2" fill="#C7D2FE" />
    <rect x="976" y="84" width="12" height="15" rx="2" fill="#C7D2FE" />
    <defs>
      <linearGradient id="skylineGrad" x1="0" y1="54" x2="1200" y2="220" gradientUnits="userSpaceOnUse">
        <stop stopColor="#60A5FA" />
        <stop offset="0.5" stopColor="#818CF8" />
        <stop offset="1" stopColor="#38BDF8" />
      </linearGradient>
    </defs>
  </svg>
);

const HomePage = () => {
  const [data, setData] = useState({
    stats: { total: 0, resolved: 0, inProgress: 0, pending: 0, resolutionRate: 0 },
    categoryCounts: {},
    recentComplaints: [],
    departments: [],
  });
  const [loading, setLoading] = useState(true);
  const [quickTrackId, setQuickTrackId] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    const loadHome = async () => {
      try {
        const res = await complaintAPI.getPublicHome();
        if (active && res.data?.success) {
          setData(res.data);
        }
      } catch {
        // Graceful fallback if backend is offline
      } finally {
        if (active) setLoading(false);
      }
    };
    loadHome();
    return () => {
      active = false;
    };
  }, []);

  const handleQuickTrack = (e) => {
    e.preventDefault();
    if (!quickTrackId.trim()) return;
    navigate(`/track?id=${encodeURIComponent(quickTrackId.trim().toUpperCase())}`);
  };

  const pendingTotal = (data.stats.pending || 0) + (data.stats.inProgress || 0);

  return (
    <div className="page-enter">
      {/* Hero Section */}
      <section className="hero-section">
        <div className="hero-glow-1" aria-hidden="true" />
        <div className="hero-glow-2" aria-hidden="true" />
        <CitySkylineIllustration />

        <div className="container hero-grid">
          <div>
            <div className="hero-badge">
              <ShieldCheck size={15} color="#93c5fd" />
              <span>Smart Civic Grievance &amp; Issue Tracking Portal</span>
            </div>

            <h1 className="hero-title">
              Building Better{" "}
              <span className="hero-title-accent">Communities</span> Together
            </h1>

            <p className="hero-desc">
              Report road damage, sanitation, water supply, and civic infrastructure issues directly to municipal departments—with live milestone tracking, transparent accountability, and AI-powered civic insights.
            </p>

            <div className="hero-ctas">
              <Link to="/register-complaint" className="btn btn-primary btn-lg">
                <FilePlus2 size={19} />
                Report an Issue
              </Link>
              <Link to="/track" className="btn btn-outline-light btn-lg">
                <SearchCheck size={19} />
                Track Complaint
              </Link>
            </div>

            <form onSubmit={handleQuickTrack} className="hero-quick-track">
              <Search size={17} color="#94a3b8" style={{ flexShrink: 0 }} />
              <input
                type="text"
                value={quickTrackId}
                onChange={(e) => setQuickTrackId(e.target.value)}
                placeholder="Quick Track by Reference ID (e.g. CMP-2026-0001)"
                aria-label="Complaint Reference Number"
              />
              <button type="submit" className="btn btn-teal btn-sm">
                Track Now
              </button>
            </form>
          </div>

          {/* Right Hero Live Snapshot Card */}
          <div className="hero-panel">
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 10,
              }}
            >
              <div>
                <div
                  style={{
                    fontSize: "0.74rem",
                    color: "#93c5fd",
                    fontWeight: 700,
                    textTransform: "uppercase",
                    letterSpacing: "0.06em",
                  }}
                >
                  Live Civic Telemetry
                </div>
                <div
                  style={{
                    fontSize: "1.12rem",
                    fontWeight: 700,
                    color: "#ffffff",
                    marginTop: 2,
                  }}
                >
                  Municipal Performance Snapshot
                </div>
              </div>
              <div
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 10,
                  background: "rgba(37, 99, 235, 0.28)",
                  border: "1px solid rgba(147, 197, 253, 0.35)",
                  display: "grid",
                  placeItems: "center",
                }}
              >
                <Activity size={20} color="#93c5fd" />
              </div>
            </div>

            <div className="hero-stat-grid">
              <div className="hero-stat-box">
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <span className="hero-stat-value">
                    {loading ? "—" : data.stats.total}
                  </span>
                  <FileText size={18} color="#60a5fa" />
                </div>
                <div className="hero-stat-label">Total Complaints</div>
              </div>

              <div className="hero-stat-box">
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <span className="hero-stat-value">
                    {loading ? "—" : data.stats.resolved}
                  </span>
                  <CheckCircle2 size={18} color="#4ade80" />
                </div>
                <div className="hero-stat-label">Resolved Issues</div>
              </div>

              <div className="hero-stat-box">
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <span className="hero-stat-value">
                    {loading ? "—" : pendingTotal}
                  </span>
                  <Clock size={18} color="#fbbf24" />
                </div>
                <div className="hero-stat-label">Active &amp; Pending</div>
              </div>

              <div className="hero-stat-box">
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <span className="hero-stat-value">
                    {loading ? "—" : `${data.stats.resolutionRate}%`}
                  </span>
                  <Sparkles size={18} color="#a5b4fc" />
                </div>
                <div className="hero-stat-label">Resolution Rate</div>
              </div>
            </div>

            <div
              style={{
                marginTop: 16,
                paddingTop: 14,
                borderTop: "1px solid rgba(255,255,255,0.14)",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                fontSize: "0.82rem",
                color: "#cbd5e1",
              }}
            >
              <span>Explore ward hotspots &amp; trends</span>
              <Link
                to="/insights"
                style={{
                  color: "#93c5fd",
                  fontWeight: 600,
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 4,
                }}
              >
                Open AI Insights <ArrowRight size={14} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Modern Statistics Strip */}
      <section style={{ marginTop: -28, position: "relative", zIndex: 5 }}>
        <div className="container">
          <div className="grid-4">
            <div className="card card-hover card-padded" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 14 }}>
              <div>
                <div style={{ fontSize: "0.8rem", fontWeight: 600, color: "var(--text-muted)" }}>
                  Total Complaints
                </div>
                <div style={{ fontFamily: "var(--font-heading)", fontSize: "1.9rem", fontWeight: 800, color: "var(--text-primary)", marginTop: 4 }}>
                  {loading ? "—" : data.stats.total}
                </div>
                <div style={{ fontSize: "0.75rem", color: "var(--text-muted)", marginTop: 4 }}>
                  Recorded in civic registry
                </div>
              </div>
              <div className="icon-box icon-box-blue">
                <Layers size={22} />
              </div>
            </div>

            <div className="card card-hover card-padded" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 14 }}>
              <div>
                <div style={{ fontSize: "0.8rem", fontWeight: 600, color: "var(--text-muted)" }}>
                  Resolved Complaints
                </div>
                <div style={{ fontFamily: "var(--font-heading)", fontSize: "1.9rem", fontWeight: 800, color: "var(--success-600)", marginTop: 4 }}>
                  {loading ? "—" : data.stats.resolved}
                </div>
                <div style={{ fontSize: "0.75rem", color: "var(--text-muted)", marginTop: 4 }}>
                  {data.stats.resolutionRate}% overall completion
                </div>
              </div>
              <div className="icon-box icon-box-green">
                <CheckCircle2 size={22} />
              </div>
            </div>

            <div className="card card-hover card-padded" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 14 }}>
              <div>
                <div style={{ fontSize: "0.8rem", fontWeight: 600, color: "var(--text-muted)" }}>
                  Pending Complaints
                </div>
                <div style={{ fontFamily: "var(--font-heading)", fontSize: "1.9rem", fontWeight: 800, color: "var(--warning-700)", marginTop: 4 }}>
                  {loading ? "—" : pendingTotal}
                </div>
                <div style={{ fontSize: "0.75rem", color: "var(--text-muted)", marginTop: 4 }}>
                  Under triage &amp; active repair
                </div>
              </div>
              <div className="icon-box icon-box-amber">
                <Clock size={22} />
              </div>
            </div>

            <div className="card card-hover card-padded" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 14 }}>
              <div>
                <div style={{ fontSize: "0.8rem", fontWeight: 600, color: "var(--text-muted)" }}>
                  Active Departments
                </div>
                <div style={{ fontFamily: "var(--font-heading)", fontSize: "1.9rem", fontWeight: 800, color: "var(--secondary)", marginTop: 4 }}>
                  {loading ? "—" : data.departments?.length || 0}
                </div>
                <div style={{ fontSize: "0.75rem", color: "var(--text-muted)", marginTop: 4 }}>
                  Municipal service divisions
                </div>
              </div>
              <div className="icon-box icon-box-indigo">
                <Building2 size={22} />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Civic Issue Categories */}
      <section className="section">
        <div className="container">
          <div className="section-header">
            <div>
              <span className="section-eyebrow">Civic Service Categories</span>
              <h2 className="section-title">Report Issues by Municipal Category</h2>
              <p className="section-subtitle">
                Choose a municipal service category to file an issue directly with the concerned civic engineering or sanitation wing.
              </p>
            </div>
            <Link to="/register-complaint" className="btn btn-outline">
              File New Complaint <ArrowRight size={16} />
            </Link>
          </div>

          <div className="grid-4">
            {ISSUE_CATEGORIES.map((cat) => {
              const Icon = cat.icon;
              const count = data.categoryCounts?.[cat.name] ?? 0;
              return (
                <div
                  key={cat.name}
                  className="category-card"
                  role="button"
                  tabIndex={0}
                  onClick={() =>
                    navigate(`/register-complaint?category=${encodeURIComponent(cat.name)}`)
                  }
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      navigate(`/register-complaint?category=${encodeURIComponent(cat.name)}`);
                    }
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                    <div className={`icon-box ${cat.colorClass}`}>
                      <Icon size={22} />
                    </div>
                    <span
                      style={{
                        fontSize: "0.75rem",
                        fontWeight: 700,
                        color: "var(--text-secondary)",
                        background: "var(--bg-subtle)",
                        padding: "3px 10px",
                        borderRadius: 999,
                      }}
                    >
                      {count} reports
                    </span>
                  </div>
                  <h3 style={{ fontSize: "1.03rem" }}>{cat.name}</h3>
                  <p style={{ fontSize: "0.84rem", color: "var(--text-muted)", flex: 1 }}>
                    {cat.description}
                  </p>
                  <span
                    style={{
                      fontSize: "0.82rem",
                      fontWeight: 600,
                      color: "var(--primary)",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 4,
                    }}
                  >
                    Report issue <ArrowRight size={14} />
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="section section-alt">
        <div className="container">
          <div className="section-header">
            <div>
              <span className="section-eyebrow">Transparent Workflow</span>
              <h2 className="section-title">How Civic Grievance Resolution Works</h2>
              <p className="section-subtitle">
                Every submission receives a unique tracking ID and moves through a transparent, timestamped resolution pipeline.
              </p>
            </div>
          </div>

          <div className="grid-4">
            {HOW_IT_WORKS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="card card-hover card-padded"
                  style={{
                    background: "linear-gradient(180deg, #f8fafc 0%, #ffffff 100%)",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      marginBottom: 16,
                    }}
                  >
                    <div className={`icon-box ${item.accent}`}>
                      <Icon size={21} />
                    </div>
                    <span
                      style={{
                        fontFamily: "var(--font-heading)",
                        fontWeight: 800,
                        fontSize: "1.45rem",
                        color: "#cbd5e1",
                      }}
                    >
                      {item.step}
                    </span>
                  </div>
                  <h3 style={{ fontSize: "1.03rem", marginBottom: 7 }}>
                    {item.title}
                  </h3>
                  <p style={{ fontSize: "0.86rem", color: "var(--text-secondary)" }}>
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Recently Reported Complaints */}
      <section className="section">
        <div className="container">
          <div className="section-header">
            <div>
              <span className="section-eyebrow">Public Transparency Feed</span>
              <h2 className="section-title">Recently Reported Civic Complaints</h2>
              <p className="section-subtitle">
                Live complaint submissions and resolution progress retrieved directly from the municipal database.
              </p>
            </div>
            <Link to="/track" className="btn btn-outline">
              Search All Complaints <ArrowRight size={16} />
            </Link>
          </div>

          {loading ? (
            <CardSkeleton count={3} />
          ) : data.recentComplaints?.length > 0 ? (
            <div className="grid-3">
              {data.recentComplaints.map((c) => (
                <ComplaintCard key={c._id} complaint={c} />
              ))}
            </div>
          ) : (
            <div className="card card-padded" style={{ textAlign: "center", color: "var(--text-muted)" }}>
              No public complaints recorded yet. Be the first citizen to report an issue!
            </div>
          )}
        </div>
      </section>

      {/* Municipal Announcements & Departments */}
      <section className="section section-alt">
        <div className="container grid-2" style={{ gap: 28, alignItems: "start" }}>
          <div>
            <div style={{ marginBottom: 18 }}>
              <span className="section-eyebrow">Civic Bulletins</span>
              <h2 className="section-title">Recent Announcements &amp; Updates</h2>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              {MUNICIPAL_ANNOUNCEMENTS.map((ann) => (
                <div key={ann.id} className="card card-hover card-padded">
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 8,
                      marginBottom: 8,
                    }}
                  >
                    <span className="badge badge-assigned">
                      <Megaphone size={12} /> {ann.tag}
                    </span>
                    <span style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>
                      {ann.date}
                    </span>
                  </div>
                  <h3 style={{ fontSize: "1.02rem", marginBottom: 6 }}>{ann.title}</h3>
                  <p style={{ fontSize: "0.86rem", color: "var(--text-secondary)" }}>
                    {ann.body}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div>
            <div style={{ marginBottom: 18 }}>
              <span className="section-eyebrow">Municipal Directory</span>
              <h2 className="section-title">Active Civic Departments</h2>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {data.departments?.map((dept) => (
                <div
                  key={dept._id}
                  className="card card-hover"
                  style={{
                    padding: "16px 18px",
                    display: "flex",
                    justifyContent: "space-between",
                    gap: 12,
                    alignItems: "center",
                    flexWrap: "wrap",
                  }}
                >
                  <div style={{ flex: 1, minWidth: 200 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <span
                        style={{
                          fontFamily: "monospace",
                          fontSize: "0.74rem",
                          fontWeight: 700,
                          background: "var(--indigo-50)",
                          color: "var(--secondary)",
                          padding: "2px 8px",
                          borderRadius: 5,
                        }}
                      >
                        {dept.departmentCode}
                      </span>
                      <strong style={{ fontSize: "0.95rem", color: "var(--text-primary)" }}>
                        {dept.name}
                      </strong>
                    </div>
                    <p style={{ fontSize: "0.82rem", color: "var(--text-muted)", marginTop: 4 }}>
                      {dept.description}
                    </p>
                  </div>
                  <div
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 6,
                      fontSize: "0.8rem",
                      fontWeight: 600,
                      color: "var(--primary)",
                      background: "var(--primary-50)",
                      padding: "5px 10px",
                      borderRadius: 999,
                      whiteSpace: "nowrap",
                    }}
                  >
                    <Phone size={13} />
                    <span>{dept.contact}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Public Service CTA Banner */}
      <section className="section">
        <div className="container">
          <div
            className="card card-padded"
            style={{
              background: "linear-gradient(135deg, #1e3a8a 0%, #312e81 60%, #4338ca 100%)",
              color: "#ffffff",
              border: "none",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 20,
              flexWrap: "wrap",
              padding: "32px 30px",
            }}
          >
            <div>
              <h2 style={{ color: "#ffffff", fontSize: "1.45rem" }}>
                Ready to Report or Track a Municipal Issue?
              </h2>
              <p style={{ color: "#dbeafe", fontSize: "0.93rem", marginTop: 6, maxWidth: 620 }}>
                Submit a grievance with photo proof, follow real-time officer updates, or inspect AI-powered city analytics.
              </p>
            </div>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <Link to="/register-complaint" className="btn btn-outline" style={{ borderColor: "#fff" }}>
                <FilePlus2 size={16} /> Report an Issue
              </Link>
              <Link to="/track" className="btn btn-outline-light">
                <SearchCheck size={16} /> Track Complaint
              </Link>
              <Link to="/insights" className="btn btn-outline-light">
                AI Civic Insights
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default HomePage;
