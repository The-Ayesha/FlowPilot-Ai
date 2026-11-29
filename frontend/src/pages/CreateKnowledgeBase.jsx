import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../api/axios";

function CreateKB() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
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

  const primaryButtonStyle = {
    backgroundColor: "#00D6A0",
    color: "#101012",
    border: "1px solid #00D6A0",
    borderRadius: "8px",
    padding: "9px 18px",
    fontWeight: 600,
  };

  const secondaryButtonStyle = {
    backgroundColor: "#303035",
    color: "#FFFFFF",
    border: "1px solid #48484F",
    borderRadius: "8px",
    padding: "9px 16px",
    fontWeight: 500,
  };

  const getReadableError = (err) => {
    const data = err.response?.data;

    if (!data) {
      return err.request
        ? "Unable to connect to the server. Please try again."
        : "Something went wrong. Please try again.";
    }

    if (typeof data === "string") {
      return data;
    }

    if (data.detail) {
      return data.detail;
    }

    if (data.name?.length) {
      return data.name[0];
    }

    if (data.description?.length) {
      return data.description[0];
    }

    if (data.non_field_errors?.length) {
      return data.non_field_errors[0];
    }

    return "Unable to create knowledge base. Please try again.";
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    const trimmedName = name.trim();

    if (!trimmedName) {
      setError("Please enter a knowledge base name.");
      return;
    }

    setSaving(true);

    try {
      await api.post(`/agents/${id}/knowledge/`, {
        name: trimmedName,
        description: description.trim(),
      });

      setSuccess("Knowledge base created successfully.");

      setTimeout(() => {
        navigate(`/agents/${id}/knowledge`);
      }, 1000);
    } catch (err) {
      console.error("Create Knowledge Base Error:", err);
      setError(getReadableError(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fp-dashboard container-fluid py-4">
      {/* Page Header */}
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <div className="d-flex align-items-center gap-3">
          <div
            className="d-flex align-items-center justify-content-center flex-shrink-0"
            style={{
              width: 54,
              height: 54,
              borderRadius: "12px",
              backgroundColor: "rgba(0, 214, 160, 0.12)",
              color: "#00D6A0",
              fontSize: 25,
            }}
          >
            <i className="bi bi-database-add" />
          </div>

          <div>
            <div
              className="small fw-bold mb-1"
              style={{
                color: "#00D6A0",
                letterSpacing: "1.4px",
                fontSize: 10,
              }}
            >
              AI AGENT STUDIO
            </div>

            <h1
              className="fw-bold mb-1"
              style={{
                color: "#FFFFFF",
                fontSize: "clamp(1.6rem, 3vw, 1.9rem)",
              }}
            >
              Create Knowledge Base
            </h1>

            <p
              className="small mb-0"
              style={{ color: "#A1A1AA" }}
            >
              Organize information your AI agent can use to answer questions.
            </p>
          </div>
        </div>

        <button
          type="button"
          className="btn"
          onClick={() => navigate(`/agents/${id}/knowledge`)}
          style={secondaryButtonStyle}
        >
          <i className="bi bi-arrow-left me-2" />
          Back to Knowledge Base
        </button>
      </div>

      {/* Information Banner */}
      <div
        className="p-3 p-md-4 mb-4"
        style={{
          backgroundColor: "#19191c",
          border: "1px solid #303035",
          borderRadius: "12px",
        }}
      >
        <div className="d-flex align-items-start gap-3">
          <div
            className="d-flex align-items-center justify-content-center flex-shrink-0"
            style={{
              width: 46,
              height: 46,
              borderRadius: "10px",
              backgroundColor: "rgba(0, 214, 160, 0.12)",
              color: "#00D6A0",
              fontSize: 22,
            }}
          >
            <i className="bi bi-stars" />
          </div>

          <div>
            <h2
              className="h6 fw-bold mb-2"
              style={{ color: "#FFFFFF" }}
            >
              Knowledge Base Details
            </h2>

            <p
              className="small mb-0"
              style={{ color: "#A1A1AA", lineHeight: 1.7 }}
            >
              Give your Knowledge Base a clear name and an optional
              description. You can add text, website URLs, and documents
              after creating it.
            </p>
          </div>
        </div>
      </div>

      {/* Form Panel */}
      <div
        className="p-3 p-md-4"
        style={{
          backgroundColor: "#19191c",
          border: "1px solid #303035",
          borderRadius: "12px",
        }}
      >
        {/* Form Heading */}
        <div
          className="d-flex align-items-center gap-3 pb-4 mb-4"
          style={{ borderBottom: "1px solid #303035" }}
        >
          <div
            className="d-flex align-items-center justify-content-center flex-shrink-0"
            style={{
              width: 48,
              height: 48,
              borderRadius: "10px",
              backgroundColor: "rgba(0, 214, 160, 0.12)",
              color: "#00D6A0",
              fontSize: 22,
            }}
          >
            <i className="bi bi-database" />
          </div>

          <div>
            <h2
              className="h5 fw-bold mb-1"
              style={{ color: "#FFFFFF" }}
            >
              Basic Information
            </h2>

            <p
              className="small mb-0"
              style={{ color: "#A1A1AA" }}
            >
              Enter the details for your new Knowledge Base.
            </p>
          </div>
        </div>

        {/* Associated Agent */}
        <div
          className="rounded-3 p-3 mb-4 d-flex align-items-center gap-3"
          style={{
            backgroundColor: "#101012",
            border: "1px solid #303035",
          }}
        >
          <i
            className="bi bi-robot fs-4"
            style={{ color: "#00D6A0" }}
          />

          <div>
            <div
              className="small fw-semibold"
              style={{ color: "#FFFFFF" }}
            >
              Associated AI Agent
            </div>

            <div
              className="small"
              style={{ color: "#A1A1AA" }}
            >
              Agent ID: {id}
            </div>
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div
            className="d-flex align-items-start gap-2 p-3 mb-4"
            role="alert"
            style={{
              backgroundColor: "rgba(248, 113, 113, 0.08)",
              border: "1px solid rgba(248, 113, 113, 0.3)",
              borderRadius: "8px",
              color: "#FCA5A5",
            }}
          >
            <i className="bi bi-exclamation-circle-fill mt-1" />
            <div>{error}</div>
          </div>
        )}

        {/* Success Message */}
        {success && (
          <div
            className="d-flex align-items-start gap-2 p-3 mb-4"
            role="status"
            style={{
              backgroundColor: "rgba(0, 214, 160, 0.08)",
              border: "1px solid rgba(0, 214, 160, 0.3)",
              borderRadius: "8px",
              color: "#00D6A0",
            }}
          >
            <i className="bi bi-check-circle-fill mt-1" />
            <div>{success}</div>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          {/* Knowledge Base Name */}
          <div className="mb-4">
            <label
              htmlFor="knowledgeBaseName"
              className="form-label"
              style={labelStyle}
            >
              Knowledge Base Name
              <span className="text-danger ms-1">*</span>
            </label>

            <input
              id="knowledgeBaseName"
              type="text"
              className="form-control"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Customer Support Knowledge"
              maxLength={255}
              required
              disabled={saving}
              style={inputStyle}
            />

            <div
              className="form-text"
              style={{ color: "#A1A1AA" }}
            >
              Use a descriptive name that identifies the information stored.
            </div>
          </div>

          {/* Description */}
          <div className="mb-4">
            <label
              htmlFor="knowledgeBaseDescription"
              className="form-label"
              style={labelStyle}
            >
              Description
              <span
                className="ms-2 fw-normal"
                style={{ color: "#A1A1AA" }}
              >
                (Optional)
              </span>
            </label>

            <textarea
              id="knowledgeBaseDescription"
              className="form-control"
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the information this Knowledge Base will contain."
              disabled={saving}
              style={{
                ...inputStyle,
                resize: "vertical",
              }}
            />

            <div
              className="form-text"
              style={{ color: "#A1A1AA" }}
            >
              Briefly explain what your AI agent can learn from this source.
            </div>
          </div>

          {/* Information Note */}
          <div
            className="rounded-3 p-3 mb-4 d-flex align-items-start gap-2"
            style={{
              backgroundColor: "#101012",
              border: "1px solid #303035",
            }}
          >
            <i
              className="bi bi-info-circle mt-1"
              style={{ color: "#00D6A0" }}
            />

            <p
              className="small mb-0"
              style={{ color: "#A1A1AA", lineHeight: 1.7 }}
            >
              After creation, you can add text, website URLs, and PDF or
              TXT documents from the Knowledge Base page.
            </p>
          </div>

          {/* Actions */}
          <div
            className="d-flex flex-column flex-sm-row gap-2 justify-content-end pt-3"
            style={{ borderTop: "1px solid #303035" }}
          >
            <button
              type="button"
              className="btn"
              onClick={() => navigate(`/agents/${id}/knowledge`)}
              disabled={saving}
              style={secondaryButtonStyle}
            >
              Cancel
            </button>

            <button
              type="submit"
              className="btn"
              disabled={saving || !name.trim()}
              style={{
                ...primaryButtonStyle,
                opacity: saving || !name.trim() ? 0.65 : 1,
                cursor: saving || !name.trim() ? "not-allowed" : "pointer",
              }}
            >
              {saving ? (
                <>
                  <span
                    className="spinner-border spinner-border-sm me-2"
                    role="status"
                    aria-hidden="true"
                  />
                  Creating...
                </>
              ) : (
                <>
                  <i className="bi bi-plus-lg me-2" />
                  Create Knowledge Base
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default CreateKB;
