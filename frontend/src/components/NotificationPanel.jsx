import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Bell, CheckCheck } from "lucide-react";
import { authAPI } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { formatDateTime } from "../constants/civicData";

const NotificationPanel = () => {
  const { isAuthenticated, unreadNotifications, setUnreadNotifications } = useAuth();
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);
  const panelRef = useRef(null);
  const navigate = useNavigate();

  const fetchNotifications = async () => {
    if (!isAuthenticated) return;
    setLoading(true);
    try {
      const { data } = await authAPI.getNotifications();
      setNotifications(data.notifications || []);
      setUnreadNotifications(data.unreadCount || 0);
    } catch {
      // ignore silently
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const handleOutside = (e) => {
      if (panelRef.current && !panelRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const handleToggle = () => {
    const next = !open;
    setOpen(next);
    if (next) {
      fetchNotifications();
    }
  };

  const handleReadOne = async (item) => {
    try {
      if (!item.isRead) {
        await authAPI.markNotificationRead(item._id);
        setNotifications((prev) =>
          prev.map((n) => (n._id === item._id ? { ...n, isRead: true } : n))
        );
        setUnreadNotifications((c) => Math.max(0, c - 1));
      }
      if (item.complaintCode) {
        setOpen(false);
        navigate(`/track?id=${encodeURIComponent(item.complaintCode)}`);
      }
    } catch {
      // ignore
    }
  };

  const handleMarkAll = async () => {
    try {
      await authAPI.markAllNotificationsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadNotifications(0);
    } catch {
      // ignore
    }
  };

  if (!isAuthenticated) return null;

  return (
    <div ref={panelRef} style={{ position: "relative" }}>
      <button
        type="button"
        onClick={handleToggle}
        className="btn btn-outline btn-sm"
        style={{ position: "relative", padding: "8px 10px", borderRadius: 10 }}
        aria-label="Notifications"
      >
        <Bell size={17} />
        {unreadNotifications > 0 && (
          <span
            style={{
              position: "absolute",
              top: -5,
              right: -5,
              background: "#ef4444",
              color: "#fff",
              fontSize: "0.66rem",
              fontWeight: 700,
              minWidth: 18,
              height: 18,
              borderRadius: "999px",
              display: "grid",
              placeItems: "center",
              padding: "0 4px",
              boxShadow: "0 2px 6px rgba(239, 68, 68, 0.4)",
            }}
          >
            {unreadNotifications > 9 ? "9+" : unreadNotifications}
          </span>
        )}
      </button>

      {open && (
        <div
          className="card"
          style={{
            position: "absolute",
            right: 0,
            top: "calc(100% + 10px)",
            width: 350,
            maxWidth: "90vw",
            zIndex: 70,
            boxShadow: "var(--shadow-lg)",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              padding: "13px 16px",
              borderBottom: "1px solid var(--border-color)",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              background: "#f8fafc",
            }}
          >
            <strong style={{ fontSize: "0.9rem", color: "var(--text-primary)" }}>
              Portal Notifications
            </strong>
            {unreadNotifications > 0 && (
              <button
                type="button"
                onClick={handleMarkAll}
                className="btn btn-ghost btn-sm"
                style={{ fontSize: "0.75rem", padding: "4px 8px" }}
              >
                <CheckCheck size={14} /> Mark all read
              </button>
            )}
          </div>

          <div style={{ maxHeight: 330, overflowY: "auto" }}>
            {loading ? (
              <div style={{ padding: 24, textAlign: "center", color: "var(--text-muted)", fontSize: "0.85rem" }}>
                Loading notifications...
              </div>
            ) : notifications.length === 0 ? (
              <div style={{ padding: 26, textAlign: "center", color: "var(--text-muted)", fontSize: "0.85rem" }}>
                You're all caught up! No notifications yet.
              </div>
            ) : (
              notifications.map((item) => (
                <button
                  key={item._id}
                  type="button"
                  onClick={() => handleReadOne(item)}
                  style={{
                    width: "100%",
                    textAlign: "left",
                    padding: "12px 16px",
                    border: "none",
                    borderBottom: "1px solid var(--border-color)",
                    background: item.isRead ? "#ffffff" : "#eff6ff",
                    cursor: "pointer",
                    display: "block",
                    transition: "background-color 0.15s ease",
                  }}
                >
                  <div
                    style={{
                      fontSize: "0.84rem",
                      color: "var(--text-primary)",
                      fontWeight: item.isRead ? 400 : 600,
                    }}
                  >
                    {item.message}
                  </div>
                  <div style={{ fontSize: "0.72rem", color: "var(--text-muted)", marginTop: 4 }}>
                    {formatDateTime(item.createdAt)}
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationPanel;
