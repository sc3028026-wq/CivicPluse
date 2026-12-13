import { useState } from "react";
import { Menu, X, Shield } from "lucide-react";
import { useAuth } from "../context/AuthContext";

const Sidebar = ({ items = [], activeKey, onSelect, footerSlot = null }) => {
  const { user } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const activeItem = items.find((i) => i.key === activeKey);

  const handleSelect = (key) => {
    onSelect(key);
    setMobileOpen(false);
  };

  return (
    <>
      {/* Mobile / Tablet Sidebar Trigger Bar */}
      <div className="sidebar-mobile-bar">
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div
            className="icon-box icon-box-indigo"
            style={{ width: 34, height: 34, borderRadius: 9 }}
          >
            {activeItem?.icon ? <activeItem.icon size={17} /> : <Shield size={17} />}
          </div>
          <div>
            <div style={{ fontSize: "0.7rem", color: "var(--text-muted)", fontWeight: 600, textTransform: "uppercase" }}>
              Dashboard Section
            </div>
            <div style={{ fontSize: "0.9rem", fontWeight: 700, color: "var(--text-primary)" }}>
              {activeItem?.label || "Navigation"}
            </div>
          </div>
        </div>
        <button
          type="button"
          className="btn btn-outline btn-sm"
          onClick={() => setMobileOpen(true)}
        >
          <Menu size={16} /> Menu
        </button>
      </div>

      {/* Backdrop for Mobile Drawer */}
      <div
        className={`sidebar-backdrop ${mobileOpen ? "open" : ""}`}
        onClick={() => setMobileOpen(false)}
      />

      <aside className={`sidebar ${mobileOpen ? "mobile-open" : ""}`}>
        {mobileOpen && (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: 12,
            }}
          >
            <strong style={{ fontSize: "0.92rem", color: "var(--text-primary)" }}>
              Workspace Menu
            </strong>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setMobileOpen(false)}
              aria-label="Close sidebar menu"
            >
              <X size={18} />
            </button>
          </div>
        )}

        <div className="sidebar-user">
          <div
            style={{
              fontSize: "0.7rem",
              fontWeight: 700,
              textTransform: "uppercase",
              letterSpacing: "0.06em",
              color: "var(--secondary)",
            }}
          >
            {user?.role === "admin"
              ? "Municipal Administrator"
              : user?.role === "officer"
              ? "Department Officer"
              : "Registered Citizen"}
          </div>
          <div
            style={{
              fontWeight: 700,
              color: "var(--text-primary)",
              marginTop: 4,
              fontSize: "0.98rem",
            }}
          >
            {user?.name}
          </div>
          {user?.department?.name && (
            <div style={{ fontSize: "0.78rem", color: "var(--text-muted)", marginTop: 2 }}>
              {user.department.name}
            </div>
          )}
        </div>

        <nav className="sidebar-nav" aria-label="Dashboard navigation">
          {items.map((item) => {
            const Icon = item.icon;
            const active = activeKey === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => handleSelect(item.key)}
                className={`sidebar-item ${active ? "active" : ""}`}
              >
                {Icon && <Icon size={17} />}
                <span style={{ flex: 1 }}>{item.label}</span>
                {item.badge !== undefined && (
                  <span
                    style={{
                      fontSize: "0.72rem",
                      fontWeight: 700,
                      padding: "2px 8px",
                      borderRadius: 999,
                      background: active
                        ? "rgba(255,255,255,0.22)"
                        : "#e2e8f0",
                      color: active ? "#ffffff" : "#1e293b",
                    }}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {footerSlot && (
          <div
            style={{
              marginTop: 16,
              paddingTop: 14,
              borderTop: "1px solid var(--border-color)",
            }}
          >
            {footerSlot}
          </div>
        )}
      </aside>
    </>
  );
};

export default Sidebar;
