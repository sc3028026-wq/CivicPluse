import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  Landmark,
  Home,
  FilePlus2,
  SearchCheck,
  LayoutDashboard,
  BrainCircuit,
  LogIn,
  LogOut,
  Menu,
  X,
  PhoneCall,
  ShieldCheck,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import NotificationPanel from "./NotificationPanel";

const Navbar = () => {
  const { isAuthenticated, user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate("/");
  };

  const isStaff =
    isAuthenticated && (user?.role === "admin" || user?.role === "officer");
  const isCitizen = isAuthenticated && user?.role === "citizen";

  const navItems = [
    { to: "/", label: "Home", icon: Home },
    { to: "/register-complaint", label: "Report Issue", icon: FilePlus2 },
    { to: "/track", label: "Track Complaint", icon: SearchCheck },
    ...(isStaff
      ? [{ to: "/dashboard", label: "Dashboard", icon: LayoutDashboard }]
      : []),
    ...(isCitizen
      ? [{ to: "/profile", label: "My Dashboard", icon: LayoutDashboard }]
      : []),
    { to: "/insights", label: "AI Insights", icon: BrainCircuit },
  ];

  const userInitials = (user?.name || "U")
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <>
      <div className="gov-strip">
        <div className="container gov-strip-inner">
          <div className="gov-strip-item">
            <span className="gov-strip-dot" aria-hidden="true" />
            <ShieldCheck size={13} color="#93c5fd" />
            <span>
              Official Municipal Corporation Portal • Digital Civic Grievance System
            </span>
          </div>
          <div className="gov-strip-item">
            <PhoneCall size={13} color="#93c5fd" />
            <span>24×7 Civic Helpline: 1800-11-4500 • kapilvastu@municipal.gov.in</span>
          </div>
        </div>
      </div>

      <header className="navbar">
        <div className="container navbar-inner">
          <Link
            to="/"
            className="brand-link"
            onClick={() => setMobileOpen(false)}
          >
            <div className="brand-emblem">
              <Landmark size={21} />
            </div>
            <div>
              <div className="brand-title">CivicPulse Municipal</div>
              <div className="brand-subtitle">
                Civic Issue &amp; Grievance Platform
              </div>
            </div>
          </Link>

          <nav className="nav-links" aria-label="Main navigation">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === "/"}
                  className={({ isActive }) =>
                    `nav-link ${isActive ? "active" : ""}`
                  }
                >
                  <Icon size={16} />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>

          <div className="nav-actions">
            <NotificationPanel />

            {isAuthenticated ? (
              <div
                className="desktop-only"
                style={{ display: "flex", alignItems: "center", gap: 8 }}
              >
                <Link to="/profile" className="nav-user-pill" title="View Profile & Activity">
                  <span className="nav-avatar">{userInitials}</span>
                  <span>{user?.name?.split(" ")[0]}</span>
                  <span className="nav-role-tag">{user?.role}</span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="btn btn-ghost btn-sm"
                  title="Sign Out"
                  aria-label="Sign Out"
                >
                  <LogOut size={16} />
                </button>
              </div>
            ) : (
              <div className="desktop-only" style={{ display: "flex", gap: 8 }}>
                <Link to="/login" className="btn btn-outline btn-sm">
                  <LogIn size={15} /> Login
                </Link>
                <Link to="/register" className="btn btn-primary btn-sm">
                  Register
                </Link>
              </div>
            )}

            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        <div className={`mobile-drawer ${mobileOpen ? "open" : ""}`}>
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === "/"}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
              >
                <Icon size={16} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}

          <div
            style={{
              borderTop: "1px solid var(--border-color)",
              paddingTop: 12,
              marginTop: 6,
              display: "flex",
              flexDirection: "column",
              gap: 8,
            }}
          >
            {isAuthenticated ? (
              <>
                <Link
                  to="/profile"
                  className="btn btn-outline btn-sm"
                  onClick={() => setMobileOpen(false)}
                >
                  <span className="nav-avatar" style={{ width: 22, height: 22, fontSize: "0.68rem" }}>
                    {userInitials}
                  </span>
                  <span>
                    {user?.name} ({user?.role})
                  </span>
                </Link>
                <button
                  type="button"
                  className="btn btn-navy btn-sm"
                  onClick={handleLogout}
                >
                  <LogOut size={15} /> Sign Out
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="btn btn-outline btn-sm"
                  onClick={() => setMobileOpen(false)}
                >
                  <LogIn size={15} /> Login
                </Link>
                <Link
                  to="/register"
                  className="btn btn-primary btn-sm"
                  onClick={() => setMobileOpen(false)}
                >
                  Citizen Register
                </Link>
              </>
            )}
          </div>
        </div>
      </header>
    </>
  );
};

export default Navbar;
