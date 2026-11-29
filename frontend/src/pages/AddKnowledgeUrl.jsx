import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../api/axios";

function AddKnowledgeUrl() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [knowledgeBases, setKnowledgeBases] = useState([]);
  const [knowledgeBase, setKnowledgeBase] = useState("");
  const [url, setUrl] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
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

      return "Unable to complete the request. Please check your input.";
    }

    if (err.request) {
      return "Unable to connect to the server. Please try again.";
    }

    return "Something went wrong. Please try again.";
  };

  useEffect(() => {
    const fetchKnowledgeBases = async () => {
      try {
        const response = await api.get(`/agents/${id}/knowledge/`);

        const data = Array.isArray(response.data)
          ? response.data
          : response.data?.results || [];

        setKnowledgeBases(data);

        if (data.length > 0) {
          setKnowledgeBase(String(data[0].id));
        }
      } catch (err) {
        console.error("Knowledge Base Load Error:", err);
        setError(getReadableError(err));
      } finally {
        setLoading(false);
      }
    };

    fetchKnowledgeBases();
  }, [id]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!knowledgeBase) {
      setError("Please select a Knowledge Base.");
      return;
    }

    if (!url.trim()) {
      setError("Please enter a website URL.");
      return;
    }

    setSaving(true);

    try {
      await api.post(`/agents/${id}/knowledge/url/`, {
        knowledge_base: Number(knowledgeBase),
        url: url.trim(),
      });

      navigate(`/agents/${id}/knowledge`);
    } catch (err) {
      console.error("Add URL Error:", err);
      setError(getReadableError(err));
    } finally {
      setSaving(false);
    }
  };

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

  if (loading) {
    return (
      <div className="fp-dashboard container-fluid py-4">
        <div className="fp-panel rounded-3 p-4 d-flex align-items-center gap-3">
          <div
            className="spinner-border spinner-border-sm"
            role="status"
            aria-label="Loading"
            style={{ color: "#00D6A0" }}
          />
          <span className="fp-muted">
            Loading knowledge bases...
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="fp-dashboard container-fluid py-4">
      {/* Header */}
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <div className="d-flex align-items-center gap-3">
          <div
            className="d-flex align-items-center justify-content-center flex-shrink-0"
            style={{
              width: 52,
              height: 52,
              borderRadius: 12,
              backgroundColor: "rgba(0,214,160,0.12)",
              color: "#00D6A0",
              fontSize: 24,
            }}
          >
            <i className="bi bi-globe2" />
          </div>

          <div>
            <div
              className="small fw-bold mb-1"
              style={{
                color: "#00D6A0",
                letterSpacing: "1.2px",
                fontSize: 10,
              }}
            >
              AI AGENT STUDIO
            </div>

            <h1 className="h3 fw-bold text-white mb-1">
              Add Website Knowledge
            </h1>

            <p className="fp-muted mb-0">
              Connect a website to provide your AI agent with useful information.
            </p>
          </div>
        </div>

        <button
          className="btn"
          type="button"
          onClick={() => navigate(`/agents/${id}/knowledge`)}
          style={secondaryButtonStyle}
        >
          <i className="bi bi-arrow-left me-2" />
          Back to Knowledge Base
        </button>
      </div>

      {/* Information Banner */}
      <div className="fp-panel rounded-3 p-3 p-md-4 mb-4">
        <div className="d-flex align-items-start gap-3">
          <div
            className="d-flex align-items-center justify-content-center flex-shrink-0"
            style={{
              width: 44,
              height: 44,
              borderRadius: 10,
              backgroundColor: "rgba(0,214,160,0.12)",
              color: "#00D6A0",
              fontSize: 21,
            }}
          >
            <i className="bi bi-stars" />
          </div>

          <div>
            <h2 className="h6 fw-bold text-white mb-2">
              Website Data Source
            </h2>

            <p className="fp-muted small mb-0" style={{ lineHeight: 1.7 }}>
              Select a Knowledge Base and enter the full URL of the website
              you want to add. The website will be submitted for processing.
            </p>
          </div>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div
          className="alert alert-danger rounded-3 d-flex align-items-start gap-2 mb-4"
          role="alert"
        >
          <i className="bi bi-exclamation-circle-fill mt-1" />
          <div>{error}</div>
        </div>
      )}

      {/* Main Panel */}
      <div className="fp-panel rounded-3 p-3 p-md-4">
        {knowledgeBases.length === 0 ? (
          <div className="text-center py-4">
            <div
              className="d-flex align-items-center justify-content-center mx-auto mb-3"
              style={{
                width: 64,
                height: 64,
                borderRadius: 14,
                backgroundColor: "rgba(0,214,160,0.12)",
                color: "#00D6A0",
                fontSize: 27,
              }}
            >
              <i className="bi bi-database-exclamation" />
            </div>

            <h2 className="h5 fw-bold text-white mb-2">
              No Knowledge Base Found
            </h2>

            <p className="fp-muted mb-4">
              Create a Knowledge Base for this agent before adding website
              information.
            </p>

            <button
              className="btn"
              type="button"
              onClick={() =>
                navigate(`/agents/${id}/knowledge/create`)
              }
              style={primaryButtonStyle}
            >
              <i className="bi bi-plus-lg me-2" />
              Create Knowledge Base
            </button>
          </div>
        ) : (
          <>
            <div
              className="d-flex align-items-center gap-3 pb-4 mb-4"
              style={{ borderBottom: "1px solid #303035" }}
            >
              <div
                className="d-flex align-items-center justify-content-center flex-shrink-0"
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 10,
                  backgroundColor: "rgba(0,214,160,0.12)",
                  color: "#00D6A0",
                  fontSize: 21,
                }}
              >
                <i className="bi bi-link-45deg" />
              </div>

              <div>
                <h2 className="h5 fw-bold text-white mb-1">
                  Website Details
                </h2>
                <p className="fp-muted small mb-0">
                  Select a knowledge base and provide the website URL.
                </p>
              </div>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="mb-4">
                <label
                  htmlFor="knowledgeBase"
                  className="form-label d-block"
                  style={labelStyle}
                >
                  Knowledge Base
                </label>

                <select
                  id="knowledgeBase"
                  className="form-select"
                  value={knowledgeBase}
                  onChange={(e) => setKnowledgeBase(e.target.value)}
                  required
                  disabled={saving}
                  style={{ ...inputStyle, minHeight: 46 }}
                >
                  <option value="">Select Knowledge Base</option>

                  {knowledgeBases.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name || `Knowledge Base ${item.id}`}
                    </option>
                  ))}
                </select>

                <div className="fp-muted small mt-2">
                  Choose where the website information should be stored.
                </div>
              </div>

              <div className="mb-4">
                <label
                  htmlFor="websiteUrl"
                  className="form-label d-block"
                  style={labelStyle}
                >
                  Website URL
                </label>

                <div className="input-group">
                  <span
                    className="input-group-text"
                    style={{
                      backgroundColor: "#19191c",
                      color: "#00D6A0",
                      border: "1px solid #303035",
                      borderRadius: "8px 0 0 8px",
                    }}
                  >
                    <i className="bi bi-link-45deg fs-5" />
                  </span>

                  <input
                    id="websiteUrl"
                    type="url"
                    className="form-control"
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    placeholder="https://example.com"
                    required
                    disabled={saving}
                    style={{
                      ...inputStyle,
                      borderRadius: "0 8px 8px 0",
                    }}
                  />
                </div>

                <div className="fp-muted small mt-2">
                  Enter a complete website URL, including https://
                </div>
              </div>

              <div
                className="rounded-3 p-3 mb-4 d-flex align-items-start gap-2"
                style={{
                  backgroundColor: "rgba(0,214,160,0.06)",
                  border: "1px solid #303035",
                }}
              >
                <i
                  className="bi bi-info-circle mt-1"
                  style={{ color: "#00D6A0" }}
                />

                <p className="fp-muted small mb-0">
                  Make sure the website is accessible and that you have
                  permission to use its content.
                </p>
              </div>

              <div
                className="d-flex flex-column flex-sm-row justify-content-end gap-2 pt-4"
                style={{ borderTop: "1px solid #303035" }}
              >
                <button
                  className="btn"
                  type="button"
                  onClick={() =>
                    navigate(`/agents/${id}/knowledge`)
                  }
                  disabled={saving}
                  style={secondaryButtonStyle}
                >
                  Cancel
                </button>

                <button
                  className="btn"
                  type="submit"
                  disabled={saving || !knowledgeBase || !url.trim()}
                  style={primaryButtonStyle}
                >
                  {saving ? (
                    <>
                      <span
                        className="spinner-border spinner-border-sm me-2"
                        role="status"
                        aria-hidden="true"
                      />
                      Adding Website...
                    </>
                  ) : (
                    <>
                      <i className="bi bi-link-45deg me-2" />
                      Add Website
                    </>
                  )}
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
}

export default AddKnowledgeUrl;
