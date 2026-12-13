import { useEffect, useState } from "react";
import {
  BrainCircuit,
  BarChart3,
  MapPinned,
  CheckCircle2,
  Building2,
  Sparkles,
  AlertTriangle,
  Info,
  Clock,
  Layers,
  TrendingUp,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  AreaChart,
  Area,
} from "recharts";
import { analyticsAPI } from "../services/api";
import DashboardCard from "../components/DashboardCard";
import LoadingSpinner from "../components/LoadingSpinner";

const PIE_COLORS = ["#64748b", "#2563eb", "#f59e0b", "#ef4444"];

const QUICK_SAMPLES = [
  "Sewage water is overflowing from an open manhole near Main Market causing waterlogging.",
  "Multiple street light poles are dark on Railway Station Road for the past 4 nights.",
  "Deep potholes and broken road divider causing traffic hazards near Bus Stand.",
];

const InsightsPage = () => {
  const [loading, setLoading] = useState(true);
  const [overview, setOverview] = useState(null);
  const [priorityDist, setPriorityDist] = useState([]);
  const [categories, setCategories] = useState([]);
  const [wards, setWards] = useState([]);
  const [highZones, setHighZones] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [trends, setTrends] = useState([]);
  const [insightsData, setInsightsData] = useState({
    intelligenceMessages: [],
    suggestedCategories: [],
    methodologyNote: "",
  });

  const [sampleText, setSampleText] = useState(QUICK_SAMPLES[0]);
  const [liveSuggestion, setLiveSuggestion] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);

  useEffect(() => {
    let active = true;
    const loadAnalytics = async () => {
      try {
        const [ovRes, catRes, wardRes, deptRes, trRes, insRes] =
          await Promise.all([
            analyticsAPI.getOverview(),
            analyticsAPI.getCategories(),
            analyticsAPI.getWards(),
            analyticsAPI.getDepartments(),
            analyticsAPI.getTrends(),
            analyticsAPI.getInsights(),
          ]);

        if (!active) return;
        setOverview(ovRes.data.overview);
        setPriorityDist(ovRes.data.priorityDistribution || []);
        setCategories(catRes.data.categories || []);
        setWards(wardRes.data.wards || []);
        setHighZones(wardRes.data.highComplaintZones || []);
        setDepartments(deptRes.data.departments || []);
        setTrends(trRes.data.monthlyTrends || []);
        setInsightsData(insRes.data);
      } catch {
        // handled gracefully
      } finally {
        if (active) setLoading(false);
      }
    };
    loadAnalytics();
    return () => {
      active = false;
    };
  }, []);

  const handleAnalyzeDescription = async (e) => {
    e.preventDefault();
    if (!sampleText.trim()) return;
    setAnalyzing(true);
    try {
      const { data } = await analyticsAPI.getInsights(sampleText.trim());
      setLiveSuggestion(data.suggestion);
    } catch {
      // ignore
    } finally {
      setAnalyzing(false);
    }
  };

  if (loading) {
    return (
      <LoadingSpinner
        label="Computing rule-based civic analytics from database..."
        fullPage
      />
    );
  }

  return (
    <div className="page-enter">
      <div className="page-banner">
        <div className="container">
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
            <BrainCircuit size={22} color="#93c5fd" />
            <span
              style={{
                fontSize: "0.75rem",
                fontWeight: 700,
                textTransform: "uppercase",
                color: "#93c5fd",
                letterSpacing: "0.08em",
              }}
            >
              Civic Analytics &amp; Decision-Support Platform
            </span>
          </div>
          <h1>AI Civic Insights &amp; Urban Analytics</h1>
          <p>
            Area-wise trends, department workload intelligence, priority distribution, and transparent rule-based civic insights generated from live complaint records.
          </p>
        </div>
      </div>

      <div
        className="container"
        style={{ padding: "32px 20px 60px", display: "flex", flexDirection: "column", gap: 26 }}
      >
        {/* KPI Overview Cards */}
        <div className="grid-4">
          <DashboardCard
            title="Total Complaints Analyzed"
            value={overview?.total ?? 0}
            subtitle="Live database records"
            icon={Layers}
            iconClass="icon-box-blue"
          />
          <DashboardCard
            title="Pending Queue"
            value={overview?.pending ?? 0}
            subtitle="Awaiting final closure"
            icon={AlertTriangle}
            iconClass="icon-box-amber"
          />
          <DashboardCard
            title="Resolved Complaints"
            value={overview?.resolved ?? 0}
            subtitle={`${overview?.resolutionRate ?? 0}% resolution rate`}
            icon={CheckCircle2}
            iconClass="icon-box-green"
          />
          <DashboardCard
            title="Avg. Resolution Time"
            value={`${overview?.avgResolutionHours ?? 0} hrs`}
            subtitle="Across resolved cases"
            icon={Clock}
            iconClass="icon-box-indigo"
          />
        </div>

        {/* AI-Generated Insights Cards (Advisory Only) */}
        <div
          className="card card-padded"
          style={{
            borderLeft: "5px solid var(--secondary)",
            background: "linear-gradient(135deg, #eef2ff 0%, #ffffff 48%)",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: 12,
              marginBottom: 18,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <div className="icon-box icon-box-indigo">
                <Sparkles size={21} />
              </div>
              <div>
                <h2 style={{ fontSize: "1.25rem" }}>AI-Generated Civic Intelligence</h2>
                <p style={{ fontSize: "0.84rem", color: "var(--text-secondary)" }}>
                  Advisory insights derived dynamically from live civic complaint patterns.
                </p>
              </div>
            </div>
            <span className="badge badge-in-progress">
              Suggestions Only • Human Review Required
            </span>
          </div>

          <div className="grid-2" style={{ gap: 14 }}>
            {insightsData.intelligenceMessages?.map((item) => {
              const bg =
                item.severity === "danger"
                  ? "#fef2f2"
                  : item.severity === "warning"
                  ? "#fffbeb"
                  : item.severity === "success"
                  ? "#f0fdf4"
                  : "#eff6ff";
              const border =
                item.severity === "danger"
                  ? "#fecaca"
                  : item.severity === "warning"
                  ? "#fde68a"
                  : item.severity === "success"
                  ? "#bbf7d0"
                  : "#bfdbfe";

              return (
                <div
                  key={item.id}
                  style={{
                    background: bg,
                    border: `1px solid ${border}`,
                    borderRadius: 12,
                    padding: 16,
                  }}
                >
                  <div style={{ fontWeight: 700, fontSize: "0.95rem", color: "var(--text-primary)" }}>
                    {item.title}
                  </div>
                  <p style={{ fontSize: "0.88rem", color: "var(--text-secondary)", marginTop: 5 }}>
                    {item.message}
                  </p>
                  <div style={{ fontSize: "0.75rem", color: "var(--text-muted)", marginTop: 8 }}>
                    Rule Basis: {item.ruleBasis}
                  </div>
                </div>
              );
            })}
          </div>

          <div
            style={{
              marginTop: 16,
              padding: "10px 14px",
              background: "#f8fafc",
              borderRadius: 10,
              border: "1px solid var(--border-color)",
              display: "flex",
              alignItems: "center",
              gap: 8,
              fontSize: "0.8rem",
              color: "var(--text-secondary)",
            }}
          >
            <Info size={16} color="#4f46e5" style={{ flexShrink: 0 }} />
            <span>
              {insightsData.methodologyNote ||
                "AI insights are advisory only and do not automatically assign, prioritize, or close municipal complaints."}
            </span>
          </div>
        </div>

        {/* Row 1: Frequently Reported Issues & Priority Trends */}
        <div className="grid-2">
          <div className="card card-padded">
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
              <div className="icon-box icon-box-blue" style={{ width: 38, height: 38 }}>
                <BarChart3 size={19} />
              </div>
              <div>
                <h3 style={{ fontSize: "1.1rem" }}>Frequently Reported Issues</h3>
                <p style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>
                  Pending vs. resolved breakdown across civic categories
                </p>
              </div>
            </div>

            <div style={{ width: "100%", height: 300 }}>
              <ResponsiveContainer>
                <BarChart data={categories} margin={{ top: 10, right: 16, left: -8, bottom: 32 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis
                    dataKey="category"
                    tick={{ fontSize: 11 }}
                    angle={-20}
                    textAnchor="end"
                    interval={0}
                  />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="resolved" name="Resolved" fill="#16a34a" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="pending" name="Pending" fill="#2563eb" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="card card-padded">
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
              <div className="icon-box icon-box-amber" style={{ width: 38, height: 38 }}>
                <TrendingUp size={19} />
              </div>
              <div>
                <h3 style={{ fontSize: "1.1rem" }}>Priority Trends &amp; Severity Spread</h3>
                <p style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>
                  Complaint volume segmented by Low, Medium, High, and Urgent priority
                </p>
              </div>
            </div>
            <div style={{ width: "100%", height: 300 }}>
              <ResponsiveContainer>
                <PieChart>
                  <Pie
                    data={priorityDist}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={58}
                    outerRadius={96}
                    paddingAngle={3}
                    label={({ name, value }) => `${name}: ${value}`}
                  >
                    {priorityDist.map((entry, idx) => (
                      <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Row 2: Area-wise Trends & Pending vs Resolved Area Chart */}
        <div className="grid-2">
          <div className="card card-padded">
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
              <div className="icon-box icon-box-indigo" style={{ width: 38, height: 38 }}>
                <MapPinned size={19} />
              </div>
              <div>
                <h3 style={{ fontSize: "1.1rem" }}>Area-Wise Complaint Trends (By Ward)</h3>
                <p style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>
                  Total vs. resolved complaints across municipal wards
                </p>
              </div>
            </div>
            <div style={{ width: "100%", height: 290 }}>
              <ResponsiveContainer>
                <BarChart data={wards} margin={{ top: 8, right: 12, left: -12, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="ward" tick={{ fontSize: 12 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="total" name="Total Complaints" fill="#4f46e5" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="resolved" name="Resolved" fill="#16a34a" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="card card-padded">
            <div style={{ marginBottom: 16 }}>
              <h3 style={{ fontSize: "1.1rem" }}>Pending vs. Resolved Monthly Volume</h3>
              <p style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>
                Reporting &amp; resolution momentum over time
              </p>
            </div>
            <div style={{ width: "100%", height: 290 }}>
              <ResponsiveContainer>
                <AreaChart data={trends} margin={{ top: 8, right: 12, left: -12, bottom: 8 }}>
                  <defs>
                    <linearGradient id="reportedGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2563eb" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#2563eb" stopOpacity={0.02} />
                    </linearGradient>
                    <linearGradient id="resolvedGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#16a34a" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#16a34a" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Legend />
                  <Area
                    type="monotone"
                    dataKey="reported"
                    name="Reported"
                    stroke="#2563eb"
                    fill="url(#reportedGrad)"
                    strokeWidth={2.5}
                  />
                  <Area
                    type="monotone"
                    dataKey="resolved"
                    name="Resolved"
                    stroke="#16a34a"
                    fill="url(#resolvedGrad)"
                    strokeWidth={2.5}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Row 3: Department Workload Analysis & Backlog Line Chart */}
        <div className="grid-2">
          <div className="card card-padded">
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
              <div className="icon-box icon-box-teal" style={{ width: 38, height: 38 }}>
                <Building2 size={19} />
              </div>
              <div>
                <h3 style={{ fontSize: "1.1rem" }}>Department Workload Analysis</h3>
                <p style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>
                  Pending backlog vs. completed repairs per municipal wing
                </p>
              </div>
            </div>
            <div style={{ width: "100%", height: 300 }}>
              <ResponsiveContainer>
                <BarChart data={departments} margin={{ bottom: 28, left: -10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis
                    dataKey="shortName"
                    tick={{ fontSize: 11 }}
                    angle={-15}
                    textAnchor="end"
                    interval={0}
                  />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="pending" name="Pending Workload" fill="#f59e0b" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="resolved" name="Completed Work" fill="#4f46e5" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="card card-padded">
            <div style={{ marginBottom: 16 }}>
              <h3 style={{ fontSize: "1.1rem" }}>Backlog vs. Resolution Trend Line</h3>
              <p style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>
                Monthly open backlog compared with resolved complaints
              </p>
            </div>
            <div style={{ width: "100%", height: 300 }}>
              <ResponsiveContainer>
                <LineChart data={trends} margin={{ top: 8, right: 12, left: -12, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Legend />
                  <Line type="monotone" dataKey="reported" name="Reported" stroke="#2563eb" strokeWidth={2.5} />
                  <Line type="monotone" dataKey="pending" name="Still Pending" stroke="#ef4444" strokeWidth={2.2} />
                  <Line type="monotone" dataKey="resolved" name="Resolved" stroke="#16a34a" strokeWidth={2.5} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* High Complaint Zones & Department Performance Tables */}
        <div className="grid-2">
          <div className="card">
            <div className="card-header">
              <h3 style={{ fontSize: "1.06rem" }}>High Complaint Zones &amp; Hotspots</h3>
            </div>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Area / Location</th>
                    <th>Ward</th>
                    <th>Reports</th>
                    <th>Pending</th>
                    <th>Top Issue</th>
                  </tr>
                </thead>
                <tbody>
                  {highZones.map((z, idx) => (
                    <tr key={idx}>
                      <td><strong>{z.area}</strong></td>
                      <td>{z.ward}</td>
                      <td>{z.total}</td>
                      <td>
                        <span className="badge badge-under-review">{z.pending}</span>
                      </td>
                      <td>{z.topIssue}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h3 style={{ fontSize: "1.06rem" }}>Department Performance Summary</h3>
            </div>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Department</th>
                    <th>Assigned</th>
                    <th>Resolved</th>
                    <th>Rate</th>
                    <th>Avg. Time</th>
                  </tr>
                </thead>
                <tbody>
                  {departments.map((d) => (
                    <tr key={d._id}>
                      <td><strong>{d.name}</strong></td>
                      <td>{d.totalAssigned}</td>
                      <td>{d.resolved}</td>
                      <td>
                        <span className="badge badge-resolved">{d.resolutionRate}%</span>
                      </td>
                      <td>{d.avgResolutionHours} hrs</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Suggested Categories & Interactive Rule Analyzer */}
        <div className="card card-padded">
          <div style={{ marginBottom: 16 }}>
            <h3 style={{ fontSize: "1.18rem", marginBottom: 4 }}>
              Suggested Complaint Categories (Advisory Pattern Analysis)
            </h3>
            <p style={{ fontSize: "0.86rem", color: "var(--text-muted)" }}>
              Recurring issue clusters identified from stored civic reports with transparent explanations.
            </p>
          </div>

          <div className="table-wrap" style={{ marginBottom: 22 }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Suggested Category</th>
                  <th>Frequency</th>
                  <th>Wards Affected</th>
                  <th>Rule Explanation</th>
                </tr>
              </thead>
              <tbody>
                {insightsData.suggestedCategories?.map((sc) => (
                  <tr key={sc.category}>
                    <td><strong>{sc.category}</strong></td>
                    <td>{sc.frequency} ({sc.sharePercent}%)</td>
                    <td>{sc.affectedWards} ward(s)</td>
                    <td style={{ color: "var(--text-secondary)" }}>{sc.whySuggested}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div
            style={{
              background: "#f8fafc",
              padding: 20,
              borderRadius: 14,
              border: "1px solid var(--border-color)",
            }}
          >
            <h4 style={{ fontSize: "1rem", marginBottom: 6 }}>
              Interactive Category Suggestion Tester
            </h4>
            <p style={{ fontSize: "0.83rem", color: "var(--text-muted)", marginBottom: 12 }}>
              Try a sample civic complaint description to preview the advisory category suggestion:
            </p>

            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12 }}>
              {QUICK_SAMPLES.map((sample, idx) => (
                <button
                  key={idx}
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => setSampleText(sample)}
                >
                  Sample {idx + 1}
                </button>
              ))}
            </div>

            <form
              onSubmit={handleAnalyzeDescription}
              style={{ display: "flex", gap: 10, flexWrap: "wrap" }}
            >
              <input
                type="text"
                className="form-control"
                value={sampleText}
                onChange={(e) => setSampleText(e.target.value)}
                style={{ flex: 1, minWidth: 260 }}
              />
              <button type="submit" className="btn btn-primary" disabled={analyzing}>
                <Sparkles size={16} />
                {analyzing ? "Analyzing..." : "Analyze Description"}
              </button>
            </form>

            {liveSuggestion && (
              <div
                style={{
                  marginTop: 14,
                  padding: 14,
                  background: "#ffffff",
                  borderRadius: 10,
                  border: "1px solid var(--primary-100)",
                }}
              >
                <div>
                  Advisory Category:{" "}
                  <strong style={{ color: "var(--primary)" }}>
                    {liveSuggestion.suggestedCategory}
                  </strong>{" "}
                  <span className="badge badge-assigned" style={{ marginLeft: 6 }}>
                    {liveSuggestion.confidenceLabel}
                  </span>
                </div>
                <p style={{ fontSize: "0.85rem", color: "var(--text-secondary)", marginTop: 5 }}>
                  {liveSuggestion.explanation}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default InsightsPage;
