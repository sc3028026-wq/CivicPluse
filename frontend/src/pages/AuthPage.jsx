import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { LogIn, UserPlus, Landmark, ShieldCheck, Eye, EyeOff } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";

export const LoginPage = () => {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirect = searchParams.get("redirect");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const data = await login({ email, password });
      showToast(`Welcome back, ${data.user.name}!`, "success");
      if (redirect) {
        navigate(redirect, { replace: true });
      } else if (data.user.role === "admin" || data.user.role === "officer") {
        navigate("/dashboard", { replace: true });
      } else {
        navigate("/profile", { replace: true });
      }
    } catch (err) {
      const msg =
        err.response?.data?.message || "Invalid email or password.";
      setError(msg);
      showToast(msg, "error");
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (demoEmail, demoPassword) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setError("");
  };

  return (
    <div className="page-enter" style={{ padding: "52px 20px" }}>
      <div
        className="container grid-2"
        style={{ maxWidth: 980, gap: 28, alignItems: "stretch" }}
      >
        {/* Left Info Panel */}
        <div
          className="card card-padded"
          style={{
            background: "linear-gradient(135deg, #0f172a 0%, #1e3a8a 55%, #312e81 100%)",
            color: "#ffffff",
            border: "none",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
          }}
        >
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 20 }}>
              <div
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 12,
                  background: "linear-gradient(135deg, #2563eb, #4f46e5)",
                  display: "grid",
                  placeItems: "center",
                  boxShadow: "0 6px 16px rgba(37, 99, 235, 0.35)",
                }}
              >
                <Landmark size={21} />
              </div>
              <div>
                <div style={{ fontWeight: 800, fontSize: "1.06rem" }}>
                  CivicPulse Municipal Portal
                </div>
                <div style={{ fontSize: "0.76rem", color: "#93c5fd" }}>
                  Role-Based Municipal Access
                </div>
              </div>
            </div>

            <h1 style={{ color: "#ffffff", fontSize: "1.85rem", marginBottom: 10 }}>
              Portal Sign In
            </h1>
            <p style={{ color: "#cbd5e1", fontSize: "0.93rem", marginBottom: 24 }}>
              Sign in as a Citizen to submit &amp; track grievances, as a Department Officer to resolve field repairs, or as a Municipal Admin to oversee operations.
            </p>
          </div>

          <div
            style={{
              background: "rgba(255,255,255,0.08)",
              border: "1px solid rgba(255,255,255,0.16)",
              borderRadius: 14,
              padding: 16,
              backdropFilter: "blur(8px)",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 6,
                fontSize: "0.8rem",
                fontWeight: 700,
                color: "#93c5fd",
                marginBottom: 10,
              }}
            >
              <ShieldCheck size={15} />
              <span>Demo Accounts (Click to Autofill)</span>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <button
                type="button"
                className="btn btn-outline-light btn-sm"
                style={{ justifyContent: "space-between" }}
                onClick={() => fillDemo("santosh.kurmi@example.com", "Citizen@123")}
              >
                <span>Citizen Demo</span>
                <span style={{ fontSize: "0.73rem", opacity: 0.85 }}>santosh.kurmi@example.com</span>
              </button>
              <button
                type="button"
                className="btn btn-outline-light btn-sm"
                style={{ justifyContent: "space-between" }}
                onClick={() => fillDemo("road.officer@municipal.gov.in", "Officer@123")}
              >
                <span>Department Officer</span>
                <span style={{ fontSize: "0.73rem", opacity: 0.85 }}>road.officer@municipal.gov.in</span>
              </button>
              <button
                type="button"
                className="btn btn-outline-light btn-sm"
                style={{ justifyContent: "space-between" }}
                onClick={() => fillDemo("admin@municipal.gov.in", "Admin@123")}
              >
                <span>Municipal Admin</span>
                <span style={{ fontSize: "0.73rem", opacity: 0.85 }}>admin@municipal.gov.in</span>
              </button>
            </div>
          </div>
        </div>

        {/* Right Login Form */}
        <div className="card card-padded" style={{ padding: 32 }}>
          <h2 style={{ fontSize: "1.45rem", marginBottom: 6 }}>Sign In to Your Account</h2>
          <p style={{ fontSize: "0.88rem", color: "var(--text-muted)", marginBottom: 22 }}>
            Enter your registered email and password below.
          </p>

          {error && (
            <div
              style={{
                background: "#fef2f2",
                border: "1px solid #fecaca",
                color: "#b91c1c",
                padding: "11px 14px",
                borderRadius: 10,
                fontSize: "0.86rem",
                marginBottom: 16,
              }}
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 18 }}>
            <div className="form-group">
              <label className="form-label">Email Address</label>
              <input
                type="email"
                className="form-control"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Password</label>
              <div style={{ position: "relative" }}>
                <input
                  type={showPassword ? "text" : "password"}
                  className="form-control"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  style={{ paddingRight: 42 }}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  style={{
                    position: "absolute",
                    right: 10,
                    top: "50%",
                    transform: "translateY(-50%)",
                    border: "none",
                    background: "transparent",
                    cursor: "pointer",
                    color: "#64748b",
                    padding: 4,
                  }}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-lg"
              disabled={submitting}
              style={{ marginTop: 4 }}
            >
              <LogIn size={18} />
              {submitting ? "Signing In..." : "Sign In"}
            </button>
          </form>

          <div
            style={{
              marginTop: 22,
              paddingTop: 18,
              borderTop: "1px solid var(--border-color)",
              fontSize: "0.88rem",
              color: "var(--text-secondary)",
              textAlign: "center",
            }}
          >
            New to the Civic Portal?{" "}
            <Link
              to={`/register${redirect ? `?redirect=${encodeURIComponent(redirect)}` : ""}`}
              style={{ color: "var(--primary)", fontWeight: 600 }}
            >
              Create a Citizen Account
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export const RegisterPage = () => {
  const { register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirect = searchParams.get("redirect");

  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    address: "",
    password: "",
    confirmPassword: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (form.password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError("Password and Confirm Password do not match.");
      return;
    }

    setSubmitting(true);
    try {
      await register(form);
      showToast("Citizen account created successfully!", "success");
      navigate(redirect || "/register-complaint", { replace: true });
    } catch (err) {
      const msg =
        err.response?.data?.message || "Registration failed. Please check your inputs.";
      setError(msg);
      showToast(msg, "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page-enter" style={{ padding: "52px 20px" }}>
      <div className="container" style={{ maxWidth: 640 }}>
        <div className="card card-padded" style={{ padding: 32 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 10 }}>
            <div className="icon-box icon-box-indigo">
              <UserPlus size={22} />
            </div>
            <div>
              <h1 style={{ fontSize: "1.55rem" }}>Citizen Account Registration</h1>
              <p style={{ fontSize: "0.86rem", color: "var(--text-muted)" }}>
                Register once to file complaints, receive status notifications, and rate resolutions.
              </p>
            </div>
          </div>

          {error && (
            <div
              style={{
                background: "#fef2f2",
                border: "1px solid #fecaca",
                color: "#b91c1c",
                padding: "11px 14px",
                borderRadius: 10,
                fontSize: "0.86rem",
                margin: "14px 0",
              }}
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="form-grid" style={{ marginTop: 20 }}>
            <div className="form-group">
              <label className="form-label">
                Full Name <span className="req">*</span>
              </label>
              <input
                type="text"
                className="form-control"
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                placeholder="Santosh Kumar Kurmi"
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">
                Phone Number <span className="req">*</span>
              </label>
              <input
                type="tel"
                className="form-control"
                value={form.phone}
                onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                placeholder="9826011223"
                required
              />
            </div>

            <div className="form-group full">
              <label className="form-label">
                Email Address <span className="req">*</span>
              </label>
              <input
                type="email"
                className="form-control"
                value={form.email}
                onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                placeholder="citizen@example.com"
                required
              />
            </div>

            <div className="form-group full">
              <label className="form-label">Residential Address</label>
              <input
                type="text"
                className="form-control"
                value={form.address}
                onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))}
                placeholder="House No, Street, Ward / Locality"
              />
            </div>

            <div className="form-group">
              <label className="form-label">
                Password <span className="req">*</span>
              </label>
              <input
                type="password"
                className="form-control"
                value={form.password}
                onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
                placeholder="Minimum 6 characters"
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">
                Confirm Password <span className="req">*</span>
              </label>
              <input
                type="password"
                className="form-control"
                value={form.confirmPassword}
                onChange={(e) =>
                  setForm((p) => ({ ...p, confirmPassword: e.target.value }))
                }
                placeholder="Re-enter password"
                required
              />
            </div>

            <div className="form-group full" style={{ marginTop: 6 }}>
              <button
                type="submit"
                className="btn btn-primary btn-lg"
                disabled={submitting}
              >
                <UserPlus size={18} />
                {submitting ? "Creating Account..." : "Register Citizen Account"}
              </button>
            </div>
          </form>

          <div
            style={{
              marginTop: 20,
              paddingTop: 16,
              borderTop: "1px solid var(--border-color)",
              textAlign: "center",
              fontSize: "0.88rem",
              color: "var(--text-secondary)",
            }}
          >
            Already have an account?{" "}
            <Link
              to={`/login${redirect ? `?redirect=${encodeURIComponent(redirect)}` : ""}`}
              style={{ color: "var(--primary)", fontWeight: 600 }}
            >
              Sign In
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
