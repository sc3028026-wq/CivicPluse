import { Link } from "react-router-dom";
import { Landmark, Mail, Phone, MapPin, ShieldCheck, ArrowUpRight } from "lucide-react";

const Footer = () => {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 14 }}>
              <div
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 11,
                  background: "linear-gradient(135deg, #2563eb, #4f46e5)",
                  display: "grid",
                  placeItems: "center",
                  color: "#fff",
                  boxShadow: "0 6px 16px rgba(37, 99, 235, 0.3)",
                }}
              >
                <Landmark size={20} />
              </div>
              <div>
                <div style={{ color: "#fff", fontWeight: 700, fontSize: "1.02rem" }}>
                  CivicPulse Municipal Portal
                </div>
                <div style={{ fontSize: "0.75rem", color: "#94a3b8" }}>
                  Digital Governance &amp; Civic Issue Tracking
                </div>
              </div>
            </div>
            <p style={{ fontSize: "0.86rem", color: "#94a3b8", maxWidth: 330, lineHeight: 1.65 }}>
              A unified civic grievance resolution platform connecting citizens, field officers, and municipal administrators for faster, transparent urban service delivery.
            </p>
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                marginTop: 14,
                fontSize: "0.76rem",
                color: "#93c5fd",
                background: "rgba(37, 99, 235, 0.14)",
                border: "1px solid rgba(147, 197, 253, 0.25)",
                padding: "4px 10px",
                borderRadius: 999,
              }}
            >
              <ShieldCheck size={13} />
              <span>Verified Citizen Grievance System</span>
            </div>
          </div>

          <div>
            <div className="footer-heading">Citizen Services</div>
            <ul className="footer-list">
              <li><Link to="/">Municipal Home</Link></li>
              <li><Link to="/register-complaint">Report a Civic Issue</Link></li>
              <li><Link to="/track">Track Complaint Status</Link></li>
              <li><Link to="/insights">AI Civic Insights</Link></li>
            </ul>
          </div>

          <div>
            <div className="footer-heading">Portal Access</div>
            <ul className="footer-list">
              <li><Link to="/login">Citizen &amp; Staff Login</Link></li>
              <li><Link to="/register">Citizen Registration</Link></li>
              <li><Link to="/dashboard">Officer &amp; Admin Dashboard</Link></li>
              <li><Link to="/profile">Citizen Dashboard &amp; Profile</Link></li>
            </ul>
          </div>

          <div>
            <div className="footer-heading">Municipal Helpline</div>
            <ul className="footer-list">
              <li style={{ display: "flex", alignItems: "center", gap: 9 }}>
                <Phone size={15} color="#60a5fa" />
                <span>Toll-Free: 1800-11-4500</span>
              </li>
              <li style={{ display: "flex", alignItems: "center", gap: 9 }}>
                <Mail size={15} color="#60a5fa" />
                <span>kapilvastu@municipal.gov.in</span>
              </li>
              <li style={{ display: "flex", alignItems: "flex-start", gap: 9 }}>
                <MapPin size={15} color="#60a5fa" style={{ marginTop: 3, flexShrink: 0 }} />
                <span>Municipal Corporation Bhavan, Civil Lines, Ward 06</span>
              </li>
              <li style={{ marginTop: 4 }}>
                <Link
                  to="/register-complaint"
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 4,
                    color: "#93c5fd",
                    fontWeight: 600,
                    fontSize: "0.82rem",
                  }}
                >
                  Submit Emergency Grievance <ArrowUpRight size={14} />
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div
          style={{
            paddingTop: 22,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 12,
            fontSize: "0.8rem",
            color: "#94a3b8",
          }}
        >
          <span>© {new Date().getFullYear()} Municipal Complaint &amp; Civic Issue Tracking Platform.</span>
          <span>Developed by Santosh Kumar Kurmi • College Major Project</span>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
