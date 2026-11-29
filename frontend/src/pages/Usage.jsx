import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";

function Usage() {
  const navigate = useNavigate();

  const [usageRecords, setUsageRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const getReadableError = (err) => {
    const data = err.response?.data;

    if (data) {
      if (typeof data === "string") return data;
      if (data.detail) return data.detail;

      const messages = Object.values(data)
        .flat()
        .filter((item) => typeof item === "string");

      if (messages.length > 0) {
        return messages.join(" ");
      }

      return "Unable to load usage records. Please try again.";
    }

    if (err.request) {
      return "Unable to connect to the server. Please try again.";
    }

    return "Something went wrong. Please try again.";
  };

  const formatDate = (value) => {
    if (!value) return "Not available";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return value;

    return date.toLocaleString();
  };

  const formatCost = (value) => {
    if (value == null || value === "") return "—";

    const amount = Number(value);

    return Number.isFinite(amount) ? `$${amount.toFixed(6)}` : "—";
  };

  const formatNumber = (value) => {
    if (value == null || value === "") return 0;

    const number = Number(value);

    return Number.isFinite(number) ? number.toLocaleString() : value;
  };

  useEffect(() => {
    const fetchUsage = async () => {
      try {
        const response = await api.get("/usage/");

        const data = Array.isArray(response.data)
          ? response.data
          : response.data?.results || [];

        setUsageRecords(data);
      } catch (err) {
        console.error("Usage Error:", err);
        setError(getReadableError(err));
      } finally {
        setLoading(false);
      }
    };

    fetchUsage();
  }, []);

  const totalRequests = usageRecords.reduce(
    (total, record) =>
      total + (Number(record.ai_request_count) || 0),
    0
  );

  const totalTokens = usageRecords.reduce(
    (total, record) =>
      total + (Number(record.tokens_used) || 0),
    0
  );

  const totalCost = usageRecords.reduce(
    (total, record) =>
      total + (Number(record.estimated_cost) || 0),
    0
  );

  const panelStyle = {
    background: "#19191c",
    border: "1px solid #303035",
    borderRadius: "12px",
  };

  const iconStyle = {
    width: "44px",
    height: "44px",
    background: "rgba(0, 214, 160, 0.10)",
    color: "#00D6A0",
    border: "1px solid rgba(0, 214, 160, 0.18)",
  };

  const primaryButtonStyle = {
    background: "#00D6A0",
    border: "1px solid #00D6A0",
    color: "#101012",
    borderRadius: "8px",
    fontWeight: 600,
  };

  const secondaryButtonStyle = {
    background: "#303035",
    border: "1px solid #48484F",
    color: "#FFFFFF",
    borderRadius: "8px",
  };

  return (
    <div className="fp-dashboard container-fluid py-4">
      {/* Page Header */}
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <div>
          <div
            className="small fw-semibold text-uppercase mb-2"
            style={{ color: "#00D6A0", letterSpacing: "1.5px" }}
          >
            AI WORKSPACE
          </div>

          <h1 className="h2 fw-bold mb-2 text-white">Usage</h1>

          <p className="fp-muted mb-0">
            Review your AI requests, token consumption, and estimated costs.
          </p>
        </div>

        <div className="d-flex align-items-center gap-3 flex-wrap">
          <div
            className="d-flex align-items-center gap-3 px-3"
            style={{
              ...panelStyle,
              height: "68px",
            }}
          >
            <div
              className="d-flex align-items-center justify-content-center rounded-3 flex-shrink-0"
              style={iconStyle}
            >
              <i className="bi bi-bar-chart-line fs-5" />
            </div>

            <div>
              <div className="small fp-muted">Usage Records</div>
              <div className="fs-5 fw-bold text-white">
                {loading ? "—" : usageRecords.length.toLocaleString()}
              </div>
            </div>
          </div>

          <button
            type="button"
            className="btn d-flex align-items-center justify-content-center gap-2 px-3"
            onClick={() => navigate("/dashboard")}
            style={{
              ...secondaryButtonStyle,
              height: "68px",
            }}
          >
            <i className="bi bi-arrow-left" />
            Back to Dashboard
          </button>
        </div>
      </div>

      {/* Introduction Banner */}
      <div
        className="p-4 p-lg-5 mb-4"
        style={{
          background:
            "linear-gradient(120deg, #191f20 0%, #19191c 65%, #17201e 100%)",
          border: "1px solid #303d39",
          borderRadius: "12px",
        }}
      >
        <div className="row align-items-center g-3">
          <div className="col">
            <span
              className="badge rounded-pill mb-3 px-3 py-2"
              style={{
                background: "rgba(0, 214, 160, 0.12)",
                color: "#00D6A0",
                border: "1px solid rgba(0, 214, 160, 0.22)",
              }}
            >
              <i className="bi bi-speedometer2 me-2" />
              AI Usage Overview
            </span>

            <h2 className="h4 fw-bold mb-2 text-white">
              Understand your AI consumption
            </h2>

            <p className="fp-muted mb-0" style={{ maxWidth: "650px" }}>
              Track recorded AI requests, tokens used, and estimated
              costs from your available usage records.
            </p>
          </div>

          <div className="col-auto d-none d-md-block">
            <i
              className="bi bi-graph-up-arrow"
              style={{
                fontSize: "64px",
                color: "rgba(0, 214, 160, 0.55)",
              }}
            />
          </div>
        </div>
      </div>

      {/* Loading */}
      {loading && (
        <div className="p-4 text-center" style={panelStyle}>
          <div
            className="spinner-border mb-3"
            role="status"
            aria-label="Loading usage records"
            style={{ color: "#00D6A0" }}
          />
          <p className="fp-muted mb-0">Loading usage records...</p>
        </div>
      )}

      {/* Error */}
      {!loading && error && (
        <div
          className="alert d-flex align-items-start gap-2 mb-4"
          role="alert"
          style={{
            background: "rgba(220, 53, 69, 0.10)",
            border: "1px solid rgba(220, 53, 69, 0.35)",
            color: "#ff858e",
            borderRadius: "10px",
          }}
        >
          <i className="bi bi-exclamation-circle-fill fs-5" />
          <div>{error}</div>
        </div>
      )}

      {/* Usage Summary */}
      {!loading && !error && usageRecords.length > 0 && (
        <>
          <div className="row g-3 mb-4">
            {/* Total Requests */}
            <div className="col-12 col-md-4">
              <div className="h-100 p-4" style={panelStyle}>
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <span className="small fp-muted">AI Requests</span>

                  <span
                    className="d-flex align-items-center justify-content-center rounded-3"
                    style={iconStyle}
                  >
                    <i className="bi bi-lightning-charge fs-5" />
                  </span>
                </div>

                <div className="h3 fw-bold mb-1 text-white">
                  {totalRequests.toLocaleString()}
                </div>

                <p className="small fp-muted mb-0">
                  Total recorded requests
                </p>
              </div>
            </div>

            {/* Total Tokens */}
            <div className="col-12 col-md-4">
              <div className="h-100 p-4" style={panelStyle}>
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <span className="small fp-muted">Tokens Used</span>

                  <span
                    className="d-flex align-items-center justify-content-center rounded-3"
                    style={{
                      ...iconStyle,
                      background: "rgba(91, 156, 255, 0.10)",
                      color: "#79B8FF",
                      borderColor: "rgba(91, 156, 255, 0.2)",
                    }}
                  >
                    <i className="bi bi-cpu fs-5" />
                  </span>
                </div>

                <div className="h3 fw-bold mb-1 text-white">
                  {totalTokens.toLocaleString()}
                </div>

                <p className="small fp-muted mb-0">
                  Total recorded tokens
                </p>
              </div>
            </div>

            {/* Total Cost */}
            <div className="col-12 col-md-4">
              <div className="h-100 p-4" style={panelStyle}>
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <span className="small fp-muted">Estimated Cost</span>

                  <span
                    className="d-flex align-items-center justify-content-center rounded-3"
                    style={{
                      ...iconStyle,
                      background: "rgba(0, 214, 160, 0.10)",
                    }}
                  >
                    <i className="bi bi-currency-dollar fs-5" />
                  </span>
                </div>

                <div className="h3 fw-bold mb-1 text-white text-break">
                  ${totalCost.toFixed(6)}
                </div>

                <p className="small fp-muted mb-0">
                  Sum of recorded estimated costs
                </p>
              </div>
            </div>
          </div>

          {/* Usage Records Heading */}
          <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
            <h2 className="h5 fw-bold text-white mb-0">Usage Records</h2>

            <span className="small fp-muted">
              {usageRecords.length} record
              {usageRecords.length !== 1 ? "s" : ""}
            </span>
          </div>

          {/* Usage Record Cards */}
          <div className="row g-3">
            {usageRecords.map((usage) => (
              <div className="col-12 col-md-6 col-xl-4" key={usage.id}>
                <div
                  className="h-100 d-flex flex-column p-4"
                  style={panelStyle}
                >
                  <div className="d-flex align-items-center gap-3 mb-4">
                    <div
                      className="d-flex align-items-center justify-content-center rounded-3 flex-shrink-0"
                      style={iconStyle}
                    >
                      <i className="bi bi-bar-chart-line fs-4" />
                    </div>

                    <div className="min-w-0">
                      <h3 className="h6 fw-bold text-white mb-1">
                        Usage Record #{usage.id}
                      </h3>

                      <span className="small fp-muted">
                        Record ID: {usage.id}
                      </span>
                    </div>
                  </div>

                  <div
                    className="rounded-3 p-3 mb-3"
                    style={{
                      background: "#101012",
                      border: "1px solid #303035",
                    }}
                  >
                    <div className="small fp-muted mb-1">
                      <i className="bi bi-building me-2" />
                      Organization
                    </div>

                    <div className="fw-semibold text-white text-break">
                      {usage.organization ?? "—"}
                    </div>
                  </div>

                  <div className="mb-3">
                    <div className="small fp-muted mb-1">
                      <i className="bi bi-robot me-2" />
                      Agent
                    </div>

                    <div className="fw-medium text-white text-break">
                      {usage.agent ?? "—"}
                    </div>
                  </div>

                  <div className="mb-3">
                    <div className="small fp-muted mb-1">
                      <i className="bi bi-chat-left-text me-2" />
                      Conversation
                    </div>

                    <div className="fw-medium text-white text-break">
                      {usage.conversation ?? "—"}
                    </div>
                  </div>

                  <hr style={{ borderColor: "#303035", opacity: 1 }} />

                  <div className="row g-3 mb-3">
                    <div className="col-6">
                      <div className="small fp-muted mb-1">AI Requests</div>

                      <div
                        className="fw-bold"
                        style={{ color: "#00D6A0" }}
                      >
                        {formatNumber(usage.ai_request_count)}
                      </div>
                    </div>

                    <div className="col-6">
                      <div className="small fp-muted mb-1">Tokens Used</div>

                      <div
                        className="fw-bold text-break"
                        style={{ color: "#79B8FF" }}
                      >
                        {formatNumber(usage.tokens_used)}
                      </div>
                    </div>
                  </div>

                  <div
                    className="rounded-3 p-3 mb-3"
                    style={{
                      background: "rgba(0, 214, 160, 0.07)",
                      border: "1px solid rgba(0, 214, 160, 0.2)",
                    }}
                  >
                    <div className="small fp-muted mb-1">Estimated Cost</div>

                    <div
                      className="h5 fw-bold mb-0 text-break"
                      style={{ color: "#00D6A0" }}
                    >
                      {formatCost(usage.estimated_cost)}
                    </div>
                  </div>

                  <div
                    className="border-top pt-3 mt-auto"
                    style={{ borderColor: "#303035" }}
                  >
                    <span className="small fp-muted">
                      <i className="bi bi-clock me-2" />
                      {formatDate(usage.created_at)}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Empty State */}
      {!loading && !error && usageRecords.length === 0 && (
        <div className="text-center py-5 px-3" style={panelStyle}>
          <div
            className="d-flex align-items-center justify-content-center rounded-circle mx-auto mb-3"
            style={{
              width: "84px",
              height: "84px",
              background: "rgba(0, 214, 160, 0.10)",
              color: "#00D6A0",
              border: "1px solid rgba(0, 214, 160, 0.18)",
            }}
          >
            <i className="bi bi-graph-up fs-1" />
          </div>

          <h2 className="h5 fw-bold text-white mb-2">
            No usage records found
          </h2>

          <p
            className="fp-muted mb-0 mx-auto"
            style={{ maxWidth: "440px" }}
          >
            Usage information will appear here when records are
            available from your AI workspace.
          </p>

          <button
            type="button"
            className="btn mt-4 px-4 py-2"
            onClick={() => navigate("/dashboard")}
            style={primaryButtonStyle}
          >
            <i className="bi bi-arrow-left me-2" />
            Back to Dashboard
          </button>
        </div>
      )}
    </div>
  );
}

export default Usage;