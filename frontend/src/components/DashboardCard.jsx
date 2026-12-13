const DashboardCard = ({
  title,
  value,
  subtitle,
  icon: Icon,
  iconClass = "icon-box-blue",
}) => {
  return (
    <div
      className="card card-hover card-padded"
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "flex-start",
        gap: 14,
      }}
    >
      <div style={{ minWidth: 0 }}>
        <div
          style={{
            fontSize: "0.81rem",
            fontWeight: 600,
            color: "var(--text-muted)",
          }}
        >
          {title}
        </div>
        <div
          style={{
            fontFamily: "var(--font-heading)",
            fontSize: "1.9rem",
            fontWeight: 800,
            color: "var(--text-primary)",
            marginTop: 6,
            lineHeight: 1.1,
          }}
        >
          {value}
        </div>
        {subtitle && (
          <div
            style={{
              fontSize: "0.77rem",
              color: "var(--text-muted)",
              marginTop: 8,
            }}
          >
            {subtitle}
          </div>
        )}
      </div>
      {Icon && (
        <div className={`icon-box ${iconClass}`}>
          <Icon size={22} />
        </div>
      )}
    </div>
  );
};

export default DashboardCard;
