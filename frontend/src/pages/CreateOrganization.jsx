import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";

function getReadableError(err) {
  const data = err.response?.data;

  if (!err.response) {
    return err.request
      ? "Unable to connect to the server. Please try again."
      : "Something went wrong. Please try again.";
  }

  if (typeof data === "string") return data;
  if (typeof data?.detail === "string") return data.detail;
  if (typeof data?.message === "string") return data.message;

  if (data && typeof data === "object") {
    const messages = Object.values(data)
      .flat(Infinity)
      .filter((value) => typeof value === "string");

    if (messages.length > 0) return messages.join(" ");
  }

  return "Unable to create organization. Please try again.";
}

function CreateOrganization() {
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const inputStyle = {
    backgroundColor: "#101012",
    color: "#FFFFFF",
    border: "1px solid #303035",
    borderRadius: "8px",
  };

  const labelStyle = {
    color: "#E5E7EB",
    fontWeight: 500,
    marginBottom: "8px",
  };

  const secondaryButtonStyle = {
    backgroundColor: "#303035",
    color: "#FFFFFF",
    border: "1px solid #48484F",
    borderRadius: "8px",
    padding: "9px 16px",
    fontWeight: 500,
  };

  const primaryButtonStyle = {
    backgroundColor: "#00D6A0",
    color: "#101012",
    border: "1px solid #00D6A0",
    borderRadius: "8px",
    padding: "9px 18px",
    fontWeight: 600,
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!name.trim()) {
      setError("Organization name is required.");
      return;
    }

    setSaving(true);

    try {
      await api.post("/organizations/", {
        name: name.trim(),
      });

      setSuccess("Organization created successfully.");
      setName("");

      setTimeout(() => {
        navigate("/organizations");
      }, 800);
    } catch (err) {
      console.error("Create Organization Error:", err);
      setError(getReadableError(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fp-dashboard container-fluid py-4">
      {/* Page heading and Back button */}
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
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
            <i className="bi bi-building-add fs-2" aria-hidden="true"></i>
          </div>

          <div>
            <h1 className="fw-bold text-white mb-1">
              Create Organization
            </h1>
            <p className="fp-muted mb-0" style={{ fontSize: "14px" }}>
              Set up a new organization for your FlowPilot AI workspace.
            </p>
          </div>
        </div>

        <button
          type="button"
          className="btn mb-3"
          style={{
            ...secondaryButtonStyle,
            whiteSpace: "nowrap",
          }}
          onClick={() => navigate("/organizations")}
          disabled={saving}
        >
          <i className="bi bi-arrow-left me-2" aria-hidden="true"></i>
          Back to Organizations
        </button>
      </div>

      {/* Intro banner */}
      <div className="fp-panel rounded-3 p-3 p-md-4 mb-4 d-flex align-items-start gap-3">
        <div
          className="rounded-3 d-flex align-items-center justify-content-center flex-shrink-0"
          style={{
            width: "44px",
            height: "44px",
            backgroundColor: "rgba(0,214,160,0.12)",
            color: "#00D6A0",
          }}
        >
          <i className="bi bi-stars fs-4" aria-hidden="true"></i>
        </div>

        <div>
          <h2 className="h6 fw-semibold text-white mb-1">
            Set up your organization
          </h2>
          <p className="fp-muted small mb-0" style={{ lineHeight: 1.7 }}>
            Create an organization to manage your AI agents and workspace.
          </p>
        </div>
      </div>

      {/* Error message */}
      {error && (
        <div
          className="alert alert-danger d-flex align-items-start gap-2 rounded-3 mb-4"
          role="alert"
        >
          <i className="bi bi-exclamation-circle-fill mt-1"></i>
          <div className="flex-grow-1">{error}</div>
          <button
            type="button"
            className="btn-close"
            aria-label="Close"
            onClick={() => setError("")}
          ></button>
        </div>
      )}

      {/* Success message */}
      {success && (
        <div
          className="alert alert-success d-flex align-items-start gap-2 rounded-3 mb-4"
          role="status"
        >
          <i className="bi bi-check-circle-fill mt-1"></i>
          <div>{success}</div>
        </div>
      )}

      {/* Organization form */}
      <form onSubmit={handleSubmit}>
        <section className="fp-panel rounded-3 p-3 p-md-4 mb-4">
          <div className="d-flex align-items-center gap-3 mb-4">
            <div
              className="rounded-3 d-flex align-items-center justify-content-center flex-shrink-0"
              style={{
                width: "42px",
                height: "42px",
                backgroundColor: "rgba(0,214,160,0.12)",
                color: "#00D6A0",
              }}
            >
              <i className="bi bi-card-text fs-5" aria-hidden="true"></i>
            </div>

            <div>
              <h2 className="h5 fw-bold text-white mb-1">
                Organization Information
              </h2>
              <p className="fp-muted small mb-0">
                Enter the name and details of your organization.
              </p>
            </div>
          </div>

          <div className="mb-0">
            <label
              htmlFor="organizationName"
              className="form-label"
              style={labelStyle}
            >
              Organization Name <span className="text-danger">*</span>
            </label>

            <input
              id="organizationName"
              type="text"
              className="form-control"
              style={inputStyle}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. My Organization"
              maxLength={255}
              required
              disabled={saving}
            />

            <div className="fp-muted small mt-2">
              Choose a name that clearly identifies your organization.
            </div>
          </div>
        </section>

        {/* Form actions: same style as CreateAgent */}
        <div className="fp-panel rounded-3 p-3 p-md-4 d-flex flex-wrap justify-content-end gap-2">
          <button
            type="button"
            className="btn"
            style={secondaryButtonStyle}
            onClick={() => navigate("/organizations")}
            disabled={saving}
          >
            Cancel
          </button>

          <button
            type="submit"
            className="btn"
            style={{
              ...primaryButtonStyle,
              opacity: saving ? 0.7 : 1,
            }}
            disabled={saving || !name.trim()}
          >
            {saving ? (
              <>
                <span
                  className="spinner-border spinner-border-sm me-2"
                  role="status"
                  aria-hidden="true"
                ></span>
                Creating...
              </>
            ) : (
              <>
                <i className="bi bi-plus-lg me-2" aria-hidden="true"></i>
                Create Organization
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}

export default CreateOrganization;
