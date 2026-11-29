
function BrandLogo({ size = 42, showName = true }) {
  return (
    <div className="d-inline-flex align-items-center gap-2">
      <span
        className="d-inline-flex align-items-center justify-content-center flex-shrink-0"
        style={{
          width: size,
          height: size,
          borderRadius: 9,
          backgroundColor: "#fff",
        }}
      >
        <svg
          width={size * 0.62}
          height={size * 0.62}
          viewBox="0 0 32 32"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-label="FlowPilot AI logo"
          role="img"
        >
          <g
            stroke="#111"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <rect x="4.5" y="4.5" width="12" height="12" rx="2.5" />
            <rect x="15.5" y="15.5" width="12" height="12" rx="2.5" />
            <path d="M13.5 13.5L18.5 18.5" />
          </g>
          <circle cx="10.5" cy="10.5" r="1.5" fill="#111" />
          <circle cx="21.5" cy="21.5" r="1.5" fill="#111" />
        </svg>
      </span>

      {showName && (
        <span
          style={{
            color: "#fff",
            fontSize: size * 0.43,
            fontWeight: 700,
            letterSpacing: "-0.4px",
            whiteSpace: "nowrap",
          }}
        >
          FlowPilot AI
        </span>
      )}
    </div>
  );
}

export default BrandLogo;
