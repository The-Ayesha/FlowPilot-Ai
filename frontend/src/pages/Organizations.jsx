import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";

function Organizations() {
  const navigate = useNavigate();

  const [organizations, setOrganizations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const getReadableError = (err) => {
    const data = err.response?.data;

    if (!data) {
      return err.request
        ? "Unable to connect to the server. Please try again."
        : "Something went wrong. Please try again.";
    }

    if (typeof data === "string") return data;
    if (typeof data.detail === "string") return data.detail;

    if (data.non_field_errors?.length) {
      return data.non_field_errors[0];
    }

    return "Unable to load organizations. Please try again.";
  };

  const getRoleLabel = (role) => {
    switch (role) {
      case "owner":
        return "Owner";
      case "admin":
        return "Admin";
      case "member":
        return "Member";
      default:
        return "Not available";
    }
  };

  const getRoleStyle = (role) => {
    const styles = {
      owner: {
        backgroundColor: "rgba(0,214,160,0.12)",
        color: "#00D6A0",
        border: "1px solid rgba(0,214,160,0.3)",
      },
      admin: {
        backgroundColor: "rgba(59,130,246,0.12)",
        color: "#60A5FA",
        border: "1px solid rgba(59,130,246,0.3)",
      },
      member: {
        backgroundColor: "rgba(156,163,175,0.12)",
        color: "#D1D5DB",
        border: "1px solid rgba(156,163,175,0.3)",
      },
    };

    return styles[role] || {
      backgroundColor: "#303035",
      color: "#FFFFFF",
      border: "1px solid #48484F",
    };
  };

  useEffect(() => {
    let mounted = true;

    const fetchOrganizations = async () => {
      try {
        setError("");

        const response = await api.get("/organizations/");
        const data = response.data;

        const organizationList = Array.isArray(data)
          ? data
          : data?.results || data?.organizations || [];

        if (mounted) {
          setOrganizations(organizationList);
        }
      } catch (err) {
        console.error("Organizations Error:", err);

        if (mounted) {
          setError(getReadableError(err));
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    fetchOrganizations();

    return () => {
      mounted = false;
    };
  }, []);

  const primaryButtonStyle = {
    backgroundColor: "#00D6A0",
    color: "#101012",
    border: "1px solid #00D6A0",
    borderRadius: "8px",
    padding: "9px 16px",
    fontWeight: 600,
    whiteSpace: "nowrap",
  };

  const secondaryButtonStyle = {
    backgroundColor: "#303035",
    color: "#FFFFFF",
    border: "1px solid #48484F",
    borderRadius: "8px",
    padding: "9px 16px",
    fontWeight: 500,
    whiteSpace: "nowrap",
  };

  return (
    <div className="fp-dashboard container-fluid py-4">
      <div className="w-100">
        {/* Page heading and actions */}
        <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 mb-4">
          <div className="d-flex align-items-center gap-3">
            <div
              className="rounded-4 d-flex align-items-center justify-content-center flex-shrink-0"
              style={{
                width: "54px",
                height: "54px",
                backgroundColor: "rgba(0,214,160,0.12)",
                color: "#00D6A0",
              }}
            >
              <i className="bi bi-buildings fs-2" aria-hidden="true" />
            </div>

            <div>
              <h1 className="fw-bold text-white mb-1">
                Organizations
              </h1>

              <p className="fp-muted mb-0" style={{ fontSize: "14px" }}>
                Manage your FlowPilot AI organizations.
              </p>
            </div>
          </div>

          <div className="d-flex flex-wrap align-items-center gap-2 ms-md-auto">
            <button
              type="button"
              className="btn"
              style={secondaryButtonStyle}
              onClick={() => navigate("/dashboard")}
            >
              <i className="bi bi-arrow-left me-2" aria-hidden="true" />
              Back to Dashboard
            </button>

            <button
              type="button"
              className="btn"
              style={primaryButtonStyle}
              onClick={() => navigate("/organizations/create")}
            >
              <i className="bi bi-plus-lg me-2" aria-hidden="true" />
              Create Organization
            </button>
          </div>
        </div>

        {/* Summary panel */}
        <div className="fp-panel rounded-3 p-4 mb-4 d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-3">
          <div className="d-flex align-items-center gap-3">
            <div
              className="rounded-3 d-flex align-items-center justify-content-center flex-shrink-0"
              style={{
                width: "44px",
                height: "44px",
                backgroundColor: "rgba(0,214,160,0.12)",
                color: "#00D6A0",
              }}
            >
              <i className="bi bi-building-check fs-4" aria-hidden="true" />
            </div>

            <div>
              <div className="fw-semibold text-white mb-1">
                Your organizations
              </div>

              <div className="fp-muted small">
                View your organization details, ownership and role.
              </div>
            </div>
          </div>

          <span
            className="rounded-3 px-3 py-2 align-self-start align-self-sm-center"
            style={{
              backgroundColor: "#101012",
              border: "1px solid #303035",
              color: "#00D6A0",
              fontWeight: 600,
            }}
          >
            <i className="bi bi-buildings me-2" aria-hidden="true" />
            {organizations.length}{" "}
            {organizations.length === 1
              ? "Organization"
              : "Organizations"}
          </span>
        </div>

        {/* Loading state */}
        {loading && (
          <div className="fp-panel rounded-3 p-5 text-center">
            <div
              className="spinner-border mb-3"
              style={{ color: "#00D6A0" }}
              role="status"
            >
              <span className="visually-hidden">Loading...</span>
            </div>

            <h2 className="h5 text-white">
              Loading organizations...
            </h2>

            <p className="fp-muted mb-0">
              Please wait while we retrieve your organizations.
            </p>
          </div>
        )}

        {/* Error state */}
        {!loading && error && (
          <div
            className="alert alert-danger d-flex align-items-start gap-2 rounded-3"
            role="alert"
          >
            <i
              className="bi bi-exclamation-circle-fill mt-1"
              aria-hidden="true"
            />

            <div className="flex-grow-1">{error}</div>

            <button
              type="button"
              className="btn-close"
              aria-label="Close"
              onClick={() => setError("")}
            />
          </div>
        )}

        {/* Empty state */}
        {!loading && !error && organizations.length === 0 && (
          <div className="fp-panel rounded-3 p-5 text-center">
            <div
              className="rounded-4 d-inline-flex align-items-center justify-content-center mb-3"
              style={{
                width: "64px",
                height: "64px",
                backgroundColor: "rgba(0,214,160,0.12)",
                color: "#00D6A0",
              }}
            >
              <i className="bi bi-buildings fs-2" aria-hidden="true" />
            </div>

            <h2 className="h4 fw-bold text-white">
              No organizations found
            </h2>

            <p className="fp-muted mb-4">
              Create your first organization to get started with
              FlowPilot AI.
            </p>

            <button
              type="button"
              className="btn"
              style={primaryButtonStyle}
              onClick={() => navigate("/organizations/create")}
            >
              <i className="bi bi-plus-lg me-2" aria-hidden="true" />
              Create Organization
            </button>
          </div>
        )}

        {/* Organization cards */}
        {!loading && !error && organizations.length > 0 && (
          <>
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h2 className="h5 fw-bold text-white mb-0">
                Your organizations
              </h2>

              <span className="fp-muted small">
                {organizations.length} total
              </span>
            </div>

            <div className="row g-4">
              {organizations.map((organization) => (
                <div
                  className="col-12 col-xl-6"
                  key={organization.id}
                >
                  <div className="fp-panel h-100 rounded-3">
                    <div className="p-3 p-md-4">
                      {/* Organization identity */}
                      <div className="d-flex align-items-center gap-3 pb-3 border-bottom border-secondary">
                        <div
                          className="rounded-3 d-flex align-items-center justify-content-center fw-bold fs-4 flex-shrink-0"
                          style={{
                            width: "52px",
                            height: "52px",
                            backgroundColor: "rgba(0,214,160,0.12)",
                            color: "#00D6A0",
                          }}
                        >
                          {organization.name
                            ? organization.name.charAt(0).toUpperCase()
                            : "O"}
                        </div>

                        <div className="min-w-0 flex-grow-1">
                          <h2 className="h5 fw-bold text-white mb-1 text-break">
                            {organization.name || "Unnamed Organization"}
                          </h2>

                          <span className="fp-muted small">
                            Organization details
                          </span>
                        </div>

                        {/* Current user's organization role */}
                        <span
                          className="rounded-3 px-3 py-2 small fw-semibold flex-shrink-0"
                          style={getRoleStyle(organization.user_role)}
                        >
                          {getRoleLabel(organization.user_role)}
                        </span>
                      </div>

                      {/* Organization information */}
                      <div className="pt-2">
                        <div className="py-3 border-bottom border-secondary">
                          <div className="fp-muted small mb-1">
                            <i className="bi bi-hash me-2" aria-hidden="true" />
                            Organization ID
                          </div>

                          <div className="fw-semibold text-white text-break">
                            {organization.id ?? "Not available"}
                          </div>
                        </div>

                        <div className="py-3 border-bottom border-secondary">
                          <div className="fp-muted small mb-1">
                            <i className="bi bi-person me-2" aria-hidden="true" />
                            Owner
                          </div>

                          <div className="fw-semibold text-white text-break">
                            {organization.owner ?? "Not available"}
                          </div>
                        </div>

                        <div className="pt-3">
                          <div className="fp-muted small mb-1">
                            <i className="bi bi-calendar3 me-2" aria-hidden="true" />
                            Created
                          </div>

                          <div className="fw-semibold text-white">
                            {organization.created_at
                              ? new Date(
                                  organization.created_at
                                ).toLocaleString()
                              : "Not available"}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default Organizations;
