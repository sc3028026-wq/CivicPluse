import { useState, useEffect, useCallback, useMemo } from "react";
import { Link } from "react-router-dom";
import {
  LayoutDashboard,
  ClipboardList,
  Building2,
  Users,
  UserCog,
  CheckCircle2,
  Clock,
  Wrench,
  XCircle,
  Search,
  X,
  UploadCloud,
  RefreshCw,
  Bell,
  Phone,
  Mail,
  Layers,
  ShieldCheck,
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
} from "recharts";
import { adminAPI, complaintAPI, resolveMediaUrl } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import {
  ISSUE_CATEGORIES,
  WARDS,
  PRIORITIES,
  STATUS_LIST,
  formatDateTime,
} from "../constants/civicData";
import Sidebar from "../components/Sidebar";
import DashboardCard from "../components/DashboardCard";
import ComplaintTable from "../components/ComplaintTable";
import ComplaintTimeline from "../components/ComplaintTimeline";
import { StatusBadge, PriorityBadge } from "../components/StatusBadge";
import { TableSkeleton } from "../components/LoadingSpinner";

const NEXT_STATUS_OPTIONS = {
  Submitted: ["Under Review", "Assigned", "Rejected"],
  "Under Review": ["Assigned", "In Progress", "Rejected"],
  Assigned: ["In Progress", "Resolved", "Rejected"],
  "In Progress": ["Resolved", "Rejected"],
  Resolved: [],
  Rejected: [],
};

const PRIORITY_COLORS = ["#64748b", "#2563eb", "#f59e0b", "#ef4444"];

const DashboardPage = () => {
  const { user, uiPrefs, updateUiPrefs, unreadNotifications } = useAuth();
  const { showToast } = useToast();

  const isAdmin = user?.role === "admin";
  const [activeTab, setActiveTab] = useState(isAdmin ? "overview" : "complaints");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [dashboard, setDashboard] = useState({
    summary: { total: 0, pending: 0, inProgress: 0, resolved: 0, rejected: 0, resolutionRate: 0 },
    prioritySummary: { Low: 0, Medium: 0, High: 0, Urgent: 0 },
    departmentWorkload: [],
  });
  const [complaints, setComplaints] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [users, setUsers] = useState([]);
  const [userRoleFilter, setUserRoleFilter] = useState("all");
  const [userSearch, setUserSearch] = useState("");

  const [filters, setFilters] = useState({
    search: "",
    status: "",
    category: "",
    ward: "",
    priority: "",
  });

  // Modal states
  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [modalMode, setModalMode] = useState("view"); // view | assign | status
  const [saving, setSaving] = useState(false);

  // Assign form
  const [assignForm, setAssignForm] = useState({
    departmentId: "",
    officerId: "",
    priority: "Medium",
    remark: "",
  });

  // Status form
  const [statusForm, setStatusForm] = useState({
    status: "",
    priority: "Medium",
    officerRemarks: "",
    resolutionNotes: "",
  });
  const [resolutionFile, setResolutionFile] = useState(null);

  const fetchAll = useCallback(
    async (isManual = false) => {
      if (isManual) setRefreshing(true);
      else setLoading(true);
      try {
        const [dashRes, compRes, deptRes] = await Promise.all([
          adminAPI.getDashboard(),
          adminAPI.getComplaints(filters),
          adminAPI.getDepartments(),
        ]);
        setDashboard(dashRes.data);
        setComplaints(compRes.data.complaints || []);
        setDepartments(deptRes.data.departments || []);

        if (isAdmin) {
          const usersRes = await adminAPI.getUsers();
          setUsers(usersRes.data.users || []);
        }
      } catch (err) {
        showToast(
          err.response?.data?.message || "Failed to load department dashboard.",
          "error"
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [filters, isAdmin, showToast]
  );

  useEffect(() => {
    fetchAll(false);
  }, [fetchAll]);

  const openModal = (complaint, mode) => {
    setSelectedComplaint(complaint);
    setModalMode(mode);
    setResolutionFile(null);

    if (mode === "assign") {
      const defaultDeptId = complaint.department?._id || departments[0]?._id || "";
      const matchingDept = departments.find((d) => d._id === defaultDeptId);
      setAssignForm({
        departmentId: defaultDeptId,
        officerId:
          complaint.assignedOfficer?._id ||
          matchingDept?.officer?._id ||
          matchingDept?.officers?.[0]?._id ||
          "",
        priority: complaint.priority || "Medium",
        remark: complaint.officerRemarks || "",
      });
    } else if (mode === "status") {
      const nextOptions = NEXT_STATUS_OPTIONS[complaint.status] || [];
      setStatusForm({
        status: nextOptions[0] || complaint.status,
        priority: complaint.priority || "Medium",
        officerRemarks: complaint.officerRemarks || "",
        resolutionNotes: complaint.resolutionNotes || "",
      });
    }
  };

  const closeModal = () => {
    setSelectedComplaint(null);
    setResolutionFile(null);
  };

  const handleAssignSubmit = async (e) => {
    e.preventDefault();
    if (!selectedComplaint) return;
    setSaving(true);
    try {
      await complaintAPI.assign(selectedComplaint._id, assignForm);
      showToast("Complaint assigned to department successfully.", "success");
      closeModal();
      fetchAll(true);
    } catch (err) {
      showToast(
        err.response?.data?.message || "Failed to assign complaint.",
        "error"
      );
    } finally {
      setSaving(false);
    }
  };

  const handleStatusSubmit = async (e) => {
    e.preventDefault();
    if (!selectedComplaint) return;
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append("status", statusForm.status);
      fd.append("priority", statusForm.priority);
      fd.append("officerRemarks", statusForm.officerRemarks);
      fd.append("resolutionNotes", statusForm.resolutionNotes);
      if (resolutionFile) {
        fd.append("resolutionImage", resolutionFile);
      }
      await complaintAPI.updateStatus(selectedComplaint._id, fd);
      showToast("Complaint status updated successfully.", "success");
      closeModal();
      fetchAll(true);
    } catch (err) {
      showToast(
        err.response?.data?.message || "Failed to update complaint status.",
        "error"
      );
    } finally {
      setSaving(false);
    }
  };

  const selectedDeptObj = departments.find(
    (d) => d._id === assignForm.departmentId
  );
  const availableOfficers = selectedDeptObj?.officers || [];

  const officersList = useMemo(
    () => users.filter((u) => u.role === "officer"),
    [users]
  );

  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      if (userRoleFilter !== "all" && u.role !== userRoleFilter) return false;
      if (userSearch.trim()) {
        const q = userSearch.trim().toLowerCase();
        const hit =
          u.name?.toLowerCase().includes(q) ||
          u.email?.toLowerCase().includes(q) ||
          u.phone?.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [users, userRoleFilter, userSearch]);

  const priorityChartData = useMemo(
    () =>
      PRIORITIES.map((p) => ({
        name: p,
        value: dashboard.prioritySummary?.[p] ?? 0,
      })),
    [dashboard.prioritySummary]
  );

  const workloadChartData = useMemo(
    () =>
      (dashboard.departmentWorkload || []).map((d) => ({
        name: d.departmentCode || d.name,
        pending: d.pending || 0,
        resolved: d.resolved || 0,
      })),
    [dashboard.departmentWorkload]
  );

  const officerStatsMap = useMemo(() => {
    const map = new Map();
    for (const c of complaints) {
      const offId = c.assignedOfficer?._id;
      if (!offId) continue;
      if (!map.has(offId)) {
        map.set(offId, { total: 0, resolved: 0, pending: 0 });
      }
      const stat = map.get(offId);
      stat.total += 1;
      if (c.status === "Resolved") stat.resolved += 1;
      else if (c.status !== "Rejected") stat.pending += 1;
    }
    return map;
  }, [complaints]);

  const sidebarItems = isAdmin
    ? [
        {
          key: "overview",
          label: "Overview & Analytics",
          icon: LayoutDashboard,
        },
        {
          key: "complaints",
          label: "Complaint Management",
          icon: ClipboardList,
          badge: dashboard.summary.total,
        },
        {
          key: "departments",
          label: "Department Management",
          icon: Building2,
          badge: departments.length,
        },
        {
          key: "officers",
          label: "Officer Management",
          icon: UserCog,
          badge: officersList.length,
        },
        {
          key: "users",
          label: "User Management",
          icon: Users,
          badge: users.length,
        },
      ]
    : [
        {
          key: "complaints",
          label: "Assigned Complaints",
          icon: ClipboardList,
          badge: dashboard.summary.total,
        },
        {
          key: "workload",
          label: "Department Overview",
          icon: Building2,
          badge: departments.length,
        },
      ];

  return (
    <div className="page-enter">
      {/* Top Workspace Banner */}
      <div className="page-banner">
        <div
          className="container"
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 16,
            flexWrap: "wrap",
          }}
        >
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
              <ShieldCheck size={16} color="#93c5fd" />
              <span style={{ fontSize: "0.75rem", fontWeight: 700, textTransform: "uppercase", color: "#93c5fd", letterSpacing: "0.07em" }}>
                {isAdmin ? "Admin Control Center" : "Field Officer Workspace"}
              </span>
            </div>
            <h1>
              {isAdmin
                ? "Municipal Administration Dashboard"
                : `${user?.department?.name || "Department"} Officer Dashboard`}
            </h1>
            <p>
              {isAdmin
                ? "Monitor citywide civic operations, manage departments and officers, and assign complaints."
                : "Review assigned complaints, update repair progress, and record field resolutions."}
            </p>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <button
              type="button"
              onClick={() => fetchAll(true)}
              className="btn btn-outline-light btn-sm"
              disabled={refreshing}
            >
              <RefreshCw size={15} className={refreshing ? "spin" : ""} />
              {refreshing ? "Refreshing..." : "Refresh Data"}
            </button>
            <Link to="/profile" className="btn btn-outline-light btn-sm">
              <Bell size={15} />
              <span>Alerts ({unreadNotifications})</span>
            </Link>
          </div>
        </div>
      </div>

      <div className="container portal-layout">
        <Sidebar
          items={sidebarItems}
          activeKey={activeTab}
          onSelect={setActiveTab}
          footerSlot={
            <label
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                fontSize: "0.82rem",
                color: "var(--text-secondary)",
                cursor: "pointer",
              }}
            >
              <input
                type="checkbox"
                checked={Boolean(uiPrefs?.compactTable)}
                onChange={(e) => updateUiPrefs({ compactTable: e.target.checked })}
              />
              Compact table rows
            </label>
          }
        />

        <div style={{ display: "flex", flexDirection: "column", gap: 22, minWidth: 0 }}>
          {/* ADMIN OVERVIEW TAB */}
          {isAdmin && activeTab === "overview" && (
            <>
              <div className="grid-5">
                <DashboardCard
                  title="Total Users"
                  value={users.length}
                  subtitle="Citizens, Officers & Admins"
                  icon={Users}
                  iconClass="icon-box-indigo"
                />
                <DashboardCard
                  title="Total Complaints"
                  value={dashboard.summary.total}
                  subtitle="All municipal records"
                  icon={Layers}
                  iconClass="icon-box-blue"
                />
                <DashboardCard
                  title="Resolved"
                  value={dashboard.summary.resolved}
                  subtitle={`${dashboard.summary.resolutionRate || 0}% completion`}
                  icon={CheckCircle2}
                  iconClass="icon-box-green"
                />
                <DashboardCard
                  title="Pending & Active"
                  value={
                    (dashboard.summary.pending || 0) +
                    (dashboard.summary.inProgress || 0)
                  }
                  subtitle="Open civic queue"
                  icon={Clock}
                  iconClass="icon-box-amber"
                />
                <DashboardCard
                  title="Departments"
                  value={departments.length}
                  subtitle={`${officersList.length} field officers`}
                  icon={Building2}
                  iconClass="icon-box-teal"
                />
              </div>

              {/* Analytics Charts */}
              <div className="grid-2">
                <div className="card card-padded">
                  <div style={{ marginBottom: 14 }}>
                    <h3 style={{ fontSize: "1.08rem" }}>Department Workload Overview</h3>
                    <p style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>
                      Pending vs. resolved complaints across active municipal departments
                    </p>
                  </div>
                  <div style={{ width: "100%", height: 280 }}>
                    <ResponsiveContainer>
                      <BarChart data={workloadChartData} margin={{ top: 8, right: 12, left: -12, bottom: 8 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                        <Tooltip />
                        <Legend />
                        <Bar dataKey="pending" name="Pending" fill="#f59e0b" radius={[6, 6, 0, 0]} />
                        <Bar dataKey="resolved" name="Resolved" fill="#2563eb" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="card card-padded">
                  <div style={{ marginBottom: 14 }}>
                    <h3 style={{ fontSize: "1.08rem" }}>Complaint Priority Breakdown</h3>
                    <p style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>
                      Distribution across Low, Medium, High, and Urgent levels
                    </p>
                  </div>
                  <div style={{ width: "100%", height: 280 }}>
                    <ResponsiveContainer>
                      <PieChart>
                        <Pie
                          data={priorityChartData}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          innerRadius={56}
                          outerRadius={92}
                          paddingAngle={3}
                          label={({ name, value }) => `${name}: ${value}`}
                        >
                          {priorityChartData.map((entry, idx) => (
                            <Cell
                              key={entry.name}
                              fill={PRIORITY_COLORS[idx % PRIORITY_COLORS.length]}
                            />
                          ))}
                        </Pie>
                        <Tooltip />
                        <Legend />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              {/* Recent Complaints Quick Action Table */}
              <div>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 12,
                    marginBottom: 12,
                    flexWrap: "wrap",
                  }}
                >
                  <div>
                    <h3 style={{ fontSize: "1.15rem" }}>Recent Municipal Complaints</h3>
                    <p style={{ fontSize: "0.82rem", color: "var(--text-muted)" }}>
                      Latest 6 submissions — assign departments or inspect status directly
                    </p>
                  </div>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => setActiveTab("complaints")}
                  >
                    View All Complaints ({complaints.length})
                  </button>
                </div>

                {loading ? (
                  <TableSkeleton rows={4} />
                ) : (
                  <ComplaintTable
                    complaints={complaints.slice(0, 6)}
                    userRole={user?.role}
                    compact={Boolean(uiPrefs?.compactTable)}
                    onView={(c) => openModal(c, "view")}
                    onAssign={(c) => openModal(c, "assign")}
                    onUpdateStatus={(c) => openModal(c, "status")}
                  />
                )}
              </div>
            </>
          )}

          {/* OFFICER KPI SUMMARY + COMPLAINT MANAGEMENT TAB */}
          {activeTab === "complaints" && (
            <>
              <div className="grid-5">
                <DashboardCard
                  title={isAdmin ? "Total Complaints" : "Total Assigned"}
                  value={dashboard.summary.total}
                  subtitle="All recorded cases"
                  icon={LayoutDashboard}
                  iconClass="icon-box-blue"
                />
                <DashboardCard
                  title="Pending Queue"
                  value={dashboard.summary.pending}
                  subtitle="Submitted / Assigned"
                  icon={Clock}
                  iconClass="icon-box-amber"
                />
                <DashboardCard
                  title="In Progress"
                  value={dashboard.summary.inProgress}
                  subtitle="Active field repair"
                  icon={Wrench}
                  iconClass="icon-box-indigo"
                />
                <DashboardCard
                  title="Resolved"
                  value={dashboard.summary.resolved}
                  subtitle={`${dashboard.summary.resolutionRate || 0}% completion`}
                  icon={CheckCircle2}
                  iconClass="icon-box-green"
                />
                <DashboardCard
                  title="Rejected"
                  value={dashboard.summary.rejected}
                  subtitle="Closed on review"
                  icon={XCircle}
                  iconClass="icon-box-red"
                />
              </div>

              {/* Priority Summary Bar */}
              <div
                className="card"
                style={{
                  padding: "14px 20px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  flexWrap: "wrap",
                  gap: 12,
                }}
              >
                <strong style={{ fontSize: "0.88rem", color: "var(--text-primary)" }}>
                  Priority Queue Breakdown:
                </strong>
                <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
                  {PRIORITIES.map((p) => (
                    <div
                      key={p}
                      style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
                    >
                      <PriorityBadge priority={p} />
                      <strong style={{ fontSize: "0.88rem" }}>
                        {dashboard.prioritySummary?.[p] ?? 0}
                      </strong>
                    </div>
                  ))}
                </div>
              </div>

              {/* Filter Bar */}
              <div className="card card-padded">
                <div
                  className="form-grid"
                  style={{
                    gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))",
                    gap: 10,
                  }}
                >
                  <div style={{ position: "relative" }}>
                    <Search
                      size={16}
                      color="#64748b"
                      style={{ position: "absolute", left: 11, top: 13 }}
                    />
                    <input
                      type="text"
                      className="form-control"
                      style={{ paddingLeft: 34 }}
                      placeholder="Search ID, title, ward..."
                      value={filters.search}
                      onChange={(e) =>
                        setFilters((prev) => ({ ...prev, search: e.target.value }))
                      }
                    />
                  </div>

                  <select
                    className="form-control"
                    value={filters.status}
                    onChange={(e) =>
                      setFilters((prev) => ({ ...prev, status: e.target.value }))
                    }
                  >
                    <option value="">All Statuses</option>
                    {STATUS_LIST.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>

                  <select
                    className="form-control"
                    value={filters.category}
                    onChange={(e) =>
                      setFilters((prev) => ({ ...prev, category: e.target.value }))
                    }
                  >
                    <option value="">All Categories</option>
                    {ISSUE_CATEGORIES.map((c) => (
                      <option key={c.name} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>

                  <select
                    className="form-control"
                    value={filters.ward}
                    onChange={(e) =>
                      setFilters((prev) => ({ ...prev, ward: e.target.value }))
                    }
                  >
                    <option value="">All Wards</option>
                    {WARDS.map((w) => (
                      <option key={w} value={w}>
                        {w}
                      </option>
                    ))}
                  </select>

                  <select
                    className="form-control"
                    value={filters.priority}
                    onChange={(e) =>
                      setFilters((prev) => ({ ...prev, priority: e.target.value }))
                    }
                  >
                    <option value="">All Priorities</option>
                    {PRIORITIES.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {loading ? (
                <TableSkeleton rows={6} />
              ) : (
                <ComplaintTable
                  complaints={complaints}
                  userRole={user?.role}
                  compact={Boolean(uiPrefs?.compactTable)}
                  onView={(c) => openModal(c, "view")}
                  onAssign={(c) => openModal(c, "assign")}
                  onUpdateStatus={(c) => openModal(c, "status")}
                />
              )}
            </>
          )}

          {/* DEPARTMENT MANAGEMENT / WORKLOAD TAB */}
          {(activeTab === "departments" || activeTab === "workload") && (
            <div className="grid-2">
              {departments.map((dept) => {
                const total = dept.stats?.total || 0;
                const resolved = dept.stats?.resolved || 0;
                const pending = dept.stats?.pending || 0;
                const pct = total > 0 ? Math.round((resolved / total) * 100) : 0;

                return (
                  <div key={dept._id} className="card card-hover card-padded">
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "flex-start",
                        gap: 10,
                      }}
                    >
                      <div>
                        <span
                          style={{
                            fontFamily: "monospace",
                            fontSize: "0.74rem",
                            fontWeight: 700,
                            background: "var(--indigo-50)",
                            color: "var(--secondary)",
                            padding: "3px 8px",
                            borderRadius: 6,
                          }}
                        >
                          {dept.departmentCode}
                        </span>
                        <h3 style={{ fontSize: "1.1rem", marginTop: 8 }}>
                          {dept.name}
                        </h3>
                      </div>
                      <span className="badge badge-resolved">{pct}% resolved</span>
                    </div>

                    <p style={{ fontSize: "0.84rem", color: "var(--text-muted)", marginTop: 8 }}>
                      {dept.description}
                    </p>

                    <div style={{ marginTop: 14 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.75rem", color: "var(--text-muted)", marginBottom: 5 }}>
                        <span>Completion Progress</span>
                        <strong>{resolved} / {total} resolved</strong>
                      </div>
                      <div className="progress-track">
                        <div className="progress-fill" style={{ width: `${pct}%` }} />
                      </div>
                    </div>

                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(3, 1fr)",
                        gap: 10,
                        marginTop: 14,
                        background: "#f8fafc",
                        padding: 12,
                        borderRadius: 12,
                        textAlign: "center",
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 800, fontSize: "1.2rem" }}>{total}</div>
                        <div className="form-hint">Total</div>
                      </div>
                      <div>
                        <div style={{ fontWeight: 800, fontSize: "1.2rem", color: "var(--warning-700)" }}>
                          {pending}
                        </div>
                        <div className="form-hint">Pending</div>
                      </div>
                      <div>
                        <div style={{ fontWeight: 800, fontSize: "1.2rem", color: "var(--success-600)" }}>
                          {resolved}
                        </div>
                        <div className="form-hint">Resolved</div>
                      </div>
                    </div>

                    <div
                      style={{
                        fontSize: "0.81rem",
                        color: "var(--text-secondary)",
                        marginTop: 14,
                        display: "flex",
                        justifyContent: "space-between",
                        flexWrap: "wrap",
                        gap: 8,
                      }}
                    >
                      <span>
                        Lead: <strong>{dept.officer?.name || "Unassigned"}</strong>
                      </span>
                      <span style={{ display: "inline-flex", alignItems: "center", gap: 4, color: "var(--primary)" }}>
                        <Phone size={13} /> {dept.contact}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* OFFICER MANAGEMENT TAB (ADMIN ONLY) */}
          {isAdmin && activeTab === "officers" && (
            <div className="card">
              <div className="card-header">
                <div>
                  <h3 style={{ fontSize: "1.1rem" }}>Municipal Field Officers</h3>
                  <p style={{ fontSize: "0.82rem", color: "var(--text-muted)" }}>
                    Active department officers and their current complaint caseload
                  </p>
                </div>
                <span className="badge badge-assigned">{officersList.length} officers</span>
              </div>
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Officer Name</th>
                      <th>Department</th>
                      <th>Contact</th>
                      <th>Assigned Cases</th>
                      <th>Pending</th>
                      <th>Resolved</th>
                    </tr>
                  </thead>
                  <tbody>
                    {officersList.map((off) => {
                      const stat = officerStatsMap.get(off._id) || {
                        total: 0,
                        pending: 0,
                        resolved: 0,
                      };
                      return (
                        <tr key={off._id}>
                          <td>
                            <div style={{ fontWeight: 700, color: "var(--text-primary)" }}>
                              {off.name}
                            </div>
                            <div style={{ fontSize: "0.75rem", color: "var(--text-muted)", display: "flex", alignItems: "center", gap: 4 }}>
                              <Mail size={12} /> {off.email}
                            </div>
                          </td>
                          <td>
                            {off.department ? (
                              <span className="badge badge-assigned">{off.department.name}</span>
                            ) : (
                              <span style={{ color: "var(--text-muted)" }}>Unassigned</span>
                            )}
                          </td>
                          <td>{off.phone}</td>
                          <td><strong>{stat.total}</strong></td>
                          <td>
                            <span className="badge badge-under-review">{stat.pending}</span>
                          </td>
                          <td>
                            <span className="badge badge-resolved">{stat.resolved}</span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* USER MANAGEMENT TAB (ADMIN ONLY) */}
          {isAdmin && activeTab === "users" && (
            <div className="card">
              <div className="card-header">
                <div>
                  <h3 style={{ fontSize: "1.1rem" }}>Registered Municipal Portal Users</h3>
                  <p style={{ fontSize: "0.82rem", color: "var(--text-muted)" }}>
                    View and filter citizens, officers, and administrators
                  </p>
                </div>

                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                  <div style={{ position: "relative" }}>
                    <Search size={14} color="#64748b" style={{ position: "absolute", left: 10, top: 10 }} />
                    <input
                      type="text"
                      className="form-control"
                      style={{ paddingLeft: 30, paddingTop: 6, paddingBottom: 6, width: 190 }}
                      placeholder="Filter users..."
                      value={userSearch}
                      onChange={(e) => setUserSearch(e.target.value)}
                    />
                  </div>
                  <select
                    className="form-control"
                    style={{ paddingTop: 6, paddingBottom: 6, width: 130 }}
                    value={userRoleFilter}
                    onChange={(e) => setUserRoleFilter(e.target.value)}
                  >
                    <option value="all">All Roles ({users.length})</option>
                    <option value="citizen">Citizen</option>
                    <option value="officer">Officer</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
              </div>
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Phone</th>
                      <th>Role</th>
                      <th>Department</th>
                      <th>Address</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredUsers.map((u) => (
                      <tr key={u._id}>
                        <td><strong>{u.name}</strong></td>
                        <td>{u.email}</td>
                        <td>{u.phone}</td>
                        <td>
                          <span
                            className={`badge ${
                              u.role === "admin"
                                ? "badge-rejected"
                                : u.role === "officer"
                                ? "badge-assigned"
                                : "badge-resolved"
                            }`}
                          >
                            {u.role}
                          </span>
                        </td>
                        <td>{u.department?.name || "—"}</td>
                        <td style={{ maxWidth: 220 }}>{u.address || "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* COMPLAINT DETAIL / ASSIGN / STATUS MODAL */}
      {selectedComplaint && (
        <div className="modal-backdrop" onClick={closeModal}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="card-header">
              <div>
                <span style={{ fontFamily: "monospace", fontWeight: 800, color: "var(--primary)" }}>
                  {selectedComplaint.complaintId}
                </span>
                <h3 style={{ fontSize: "1.18rem", marginTop: 2 }}>
                  {modalMode === "assign"
                    ? "Assign Department & Officer"
                    : modalMode === "status"
                    ? "Update Complaint Status & Resolution"
                    : selectedComplaint.title}
                </h3>
              </div>
              <button type="button" className="btn btn-ghost btn-sm" onClick={closeModal}>
                <X size={18} />
              </button>
            </div>

            <div className="card-body">
              {modalMode === "view" && (
                <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    <StatusBadge status={selectedComplaint.status} />
                    <PriorityBadge priority={selectedComplaint.priority} />
                    <span className="badge badge-submitted">{selectedComplaint.category}</span>
                  </div>

                  <p style={{ color: "var(--text-secondary)" }}>{selectedComplaint.description}</p>

                  <div className="grid-2" style={{ background: "#f8fafc", padding: 14, borderRadius: 12, border: "1px solid var(--border-color)" }}>
                    <div>
                      <div className="form-hint">Citizen</div>
                      <strong>
                        {selectedComplaint.citizenName} ({selectedComplaint.contactNumber})
                      </strong>
                    </div>
                    <div>
                      <div className="form-hint">Location</div>
                      <strong>
                        {selectedComplaint.ward} — {selectedComplaint.location}
                      </strong>
                      <div style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>
                        {selectedComplaint.address}
                      </div>
                    </div>
                    <div>
                      <div className="form-hint">Department &amp; Officer</div>
                      <strong>{selectedComplaint.department?.name || "Unassigned"}</strong>
                      {selectedComplaint.assignedOfficer?.name && (
                        <div style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>
                          Officer: {selectedComplaint.assignedOfficer.name}
                        </div>
                      )}
                    </div>
                    <div>
                      <div className="form-hint">Submitted On</div>
                      <strong>{formatDateTime(selectedComplaint.createdAt)}</strong>
                    </div>
                  </div>

                  {(selectedComplaint.image || selectedComplaint.resolutionImage) && (
                    <div className="grid-2">
                      {selectedComplaint.image && (
                        <div>
                          <div className="form-hint" style={{ marginBottom: 4 }}>
                            Issue Photo
                          </div>
                          <img
                            src={resolveMediaUrl(selectedComplaint.image)}
                            alt="Issue"
                            style={{ width: "100%", maxHeight: 200, objectFit: "cover", borderRadius: 10 }}
                          />
                        </div>
                      )}
                      {selectedComplaint.resolutionImage && (
                        <div>
                          <div className="form-hint" style={{ marginBottom: 4 }}>
                            Resolution Photo
                          </div>
                          <img
                            src={resolveMediaUrl(selectedComplaint.resolutionImage)}
                            alt="Resolution"
                            style={{ width: "100%", maxHeight: 200, objectFit: "cover", borderRadius: 10 }}
                          />
                        </div>
                      )}
                    </div>
                  )}

                  <ComplaintTimeline
                    status={selectedComplaint.status}
                    statusHistory={selectedComplaint.statusHistory || []}
                    rejectionReason={
                      selectedComplaint.officerRemarks || selectedComplaint.resolutionNotes
                    }
                  />
                </div>
              )}

              {modalMode === "assign" && (
                <form onSubmit={handleAssignSubmit} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                  <div className="form-group">
                    <label className="form-label">Select Municipal Department</label>
                    <select
                      className="form-control"
                      value={assignForm.departmentId}
                      onChange={(e) => {
                        const deptId = e.target.value;
                        const dept = departments.find((d) => d._id === deptId);
                        setAssignForm((prev) => ({
                          ...prev,
                          departmentId: deptId,
                          officerId: dept?.officer?._id || dept?.officers?.[0]?._id || "",
                        }));
                      }}
                      required
                    >
                      <option value="">-- Select Department --</option>
                      {departments.map((d) => (
                        <option key={d._id} value={d._id}>
                          {d.name} ({d.departmentCode})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-grid">
                    <div className="form-group">
                      <label className="form-label">Assign Department Officer</label>
                      <select
                        className="form-control"
                        value={assignForm.officerId}
                        onChange={(e) =>
                          setAssignForm((prev) => ({ ...prev, officerId: e.target.value }))
                        }
                      >
                        <option value="">Auto-assign Department Head</option>
                        {availableOfficers.map((o) => (
                          <option key={o._id} value={o._id}>
                            {o.name} ({o.email})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="form-group">
                      <label className="form-label">Set Priority</label>
                      <select
                        className="form-control"
                        value={assignForm.priority}
                        onChange={(e) =>
                          setAssignForm((prev) => ({ ...prev, priority: e.target.value }))
                        }
                      >
                        {PRIORITIES.map((p) => (
                          <option key={p} value={p}>
                            {p}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Assignment Remarks</label>
                    <textarea
                      className="form-control"
                      value={assignForm.remark}
                      onChange={(e) =>
                        setAssignForm((prev) => ({ ...prev, remark: e.target.value }))
                      }
                      placeholder="Instructions for the field inspection team..."
                    />
                  </div>

                  <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
                    <button type="button" className="btn btn-outline" onClick={closeModal}>
                      Cancel
                    </button>
                    <button type="submit" className="btn btn-primary" disabled={saving}>
                      {saving ? "Assigning..." : "Confirm Assignment"}
                    </button>
                  </div>
                </form>
              )}

              {modalMode === "status" && (
                <form onSubmit={handleStatusSubmit} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                  <div className="form-grid">
                    <div className="form-group">
                      <label className="form-label">Next Complaint Status</label>
                      <select
                        className="form-control"
                        value={statusForm.status}
                        onChange={(e) =>
                          setStatusForm((prev) => ({ ...prev, status: e.target.value }))
                        }
                        required
                      >
                        <option value={selectedComplaint.status}>
                          Keep: {selectedComplaint.status}
                        </option>
                        {(NEXT_STATUS_OPTIONS[selectedComplaint.status] || []).map((st) => (
                          <option key={st} value={st}>
                            Move to: {st}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="form-group">
                      <label className="form-label">Priority</label>
                      <select
                        className="form-control"
                        value={statusForm.priority}
                        onChange={(e) =>
                          setStatusForm((prev) => ({ ...prev, priority: e.target.value }))
                        }
                      >
                        {PRIORITIES.map((p) => (
                          <option key={p} value={p}>
                            {p}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="form-group">
                    <label className="form-label">
                      Officer Remarks {statusForm.status === "Rejected" ? "(Required for Rejection)" : ""}
                    </label>
                    <textarea
                      className="form-control"
                      value={statusForm.officerRemarks}
                      onChange={(e) =>
                        setStatusForm((prev) => ({
                          ...prev,
                          officerRemarks: e.target.value,
                        }))
                      }
                      placeholder="Inspection findings, team deployment details, or rejection reason..."
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Resolution Notes</label>
                    <textarea
                      className="form-control"
                      value={statusForm.resolutionNotes}
                      onChange={(e) =>
                        setStatusForm((prev) => ({
                          ...prev,
                          resolutionNotes: e.target.value,
                        }))
                      }
                      placeholder="Summary of repair/clearance work completed..."
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">
                      Upload Resolution Photo (Optional • JPG, PNG, WEBP up to 5 MB)
                    </label>
                    <label className="upload-dropzone" style={{ padding: 16 }}>
                      <UploadCloud size={20} color="#2563eb" />
                      <span style={{ fontSize: "0.86rem", fontWeight: 500 }}>
                        {resolutionFile ? resolutionFile.name : "Choose completion photo..."}
                      </span>
                      <input
                        type="file"
                        accept=".jpg,.jpeg,.png,.webp"
                        style={{ display: "none" }}
                        onChange={(e) => setResolutionFile(e.target.files?.[0] || null)}
                      />
                    </label>
                  </div>

                  <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
                    <button type="button" className="btn btn-outline" onClick={closeModal}>
                      Cancel
                    </button>
                    <button type="submit" className="btn btn-primary" disabled={saving}>
                      {saving ? "Saving Update..." : "Save Status Update"}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DashboardPage;
