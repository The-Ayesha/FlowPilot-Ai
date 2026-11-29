import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../api/axios";

function AddKnowledgeText() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [knowledgeBases, setKnowledgeBases] = useState([]);
  const [knowledgeBase, setKnowledgeBase] = useState("");
  const [text, setText] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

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

    if (data.text?.length) {
      return data.text[0];
    }

    if (data.knowledge_base?.length) {
      return data.knowledge_base[0];
    }

    if (data.non_field_errors?.length) {
      return data.non_field_errors[0];
    }

    return "Unable to add text. Please check your input and try again.";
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
    setSuccess("");

    if (!knowledgeBase) {
      setError("Please select a knowledge base.");
      return;
    }

    if (!text.trim()) {
      setError("Please enter some text.");
      return;
    }

    setSaving(true);

    try {
      await api.post(`/agents/${id}/knowledge/text/`, {
        knowledge_base: Number(knowledgeBase),
        text: text.trim(),
      });

      setSuccess("Text submitted successfully for processing.");
      setText("");

      setTimeout(() => {
        navigate(`/agents/${id}/knowledge`);
      }, 1000);
    } catch (err) {
      console.error("Add Text Error:", err);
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
        <div className="fp-panel rounded-3 p-5 text-center">
          <div
            className="spinner-border"
            style={{ color: "#00D6A0" }}
            role="status"
          >
            <span className="visually-hidden">Loading...</span>
          </div>
          <p className="fp-muted mt-3 mb-0">
            Loading knowledge bases...
          </p>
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
            <i className="bi bi-file-earmark-text" />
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
            <h1 className="h3 fw-bold mb-1 text-white">
              Add Text Knowledge
            </h1>
            <p className="fp-muted mb-0">
              Provide useful information for your AI agent.
            </p>
          </div>
        </div>

        <button
          className="btn"
          style={secondaryButtonStyle}
          type="button"
          onClick={() => navigate(`/agents/${id}/knowledge`)}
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
              width: 42,
              height: 42,
              borderRadius: 10,
              backgroundColor: "rgba(0,214,160,0.12)",
              color: "#00D6A0",
              fontSize: 20,
            }}
          >
            <i className="bi bi-stars" />
          </div>

          <div>
            <h2 className="h6 fw-bold text-white mb-2">
              Help your AI agent understand your information
            </h2>
            <p className="fp-muted small mb-0" style={{ lineHeight: 1.7 }}>
              Select a knowledge base and enter clear, relevant text.
              Your submitted content will be sent for processing.
            </p>
          </div>
        </div>
      </div>

      {/* Form Panel */}
      <div className="fp-panel rounded-3 p-3 p-md-4">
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
              fontSize: 20,
            }}
          >
            <i className="bi bi-pencil-square" />
          </div>

          <div>
            <h2 className="h5 fw-bold text-white mb-1">
              Text Details
            </h2>
            <p className="fp-muted small mb-0">
              Complete the fields below to add text knowledge.
            </p>
          </div>
        </div>

        {error && (
          <div
            className="alert alert-danger d-flex align-items-start gap-2"
            role="alert"
          >
            <i className="bi bi-exclamation-circle-fill mt-1" />
            <div>{error}</div>
          </div>
        )}

        {success && (
          <div
            className="alert alert-success d-flex align-items-start gap-2"
            role="alert"
          >
            <i className="bi bi-check-circle-fill mt-1" />
            <div>{success}</div>
          </div>
        )}

        {knowledgeBases.length === 0 ? (
          <div className="text-center py-4">
            <div
              className="d-flex align-items-center justify-content-center mx-auto mb-3"
              style={{
                width: 60,
                height: 60,
                borderRadius: 14,
                backgroundColor: "rgba(0,214,160,0.12)",
                color: "#00D6A0",
                fontSize: 26,
              }}
            >
              <i className="bi bi-database-add" />
            </div>

            <h3 className="h5 fw-bold text-white">
              No knowledge base found
            </h3>
            <p className="fp-muted mb-4">
              Create a knowledge base for this agent before adding text.
            </p>

            <button
              className="btn"
              style={primaryButtonStyle}
              type="button"
              onClick={() =>
                navigate(`/agents/${id}/knowledge/create`)
              }
            >
              <i className="bi bi-plus-lg me-2" />
              Create Knowledge Base
            </button>
          </div>
        ) : (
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
                style={{ ...inputStyle, minHeight: 46 }}
                value={knowledgeBase}
                onChange={(e) => setKnowledgeBase(e.target.value)}
                required
                disabled={saving}
              >
                <option value="">Select Knowledge Base</option>

                {knowledgeBases.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name || `Knowledge Base ${item.id}`}
                  </option>
                ))}
              </select>

              <div className="fp-muted small mt-2">
                Choose where this text should be stored.
              </div>
            </div>

            <div className="mb-4">
              <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
                <label
                  htmlFor="knowledgeText"
                  className="form-label mb-0"
                  style={labelStyle}
                >
                  Text Content
                </label>

                <span className="fp-muted small">
                  {text.length} characters
                </span>
              </div>

              <textarea
                id="knowledgeText"
                className="form-control"
                style={{
                  ...inputStyle,
                  lineHeight: 1.8,
                  resize: "vertical",
                }}
                value={text}
                onChange={(e) => setText(e.target.value)}
                rows={10}
                placeholder="Enter the information your AI agent should know..."
                required
                disabled={saving}
              />

              <div className="fp-muted small mt-2">
                Enter clear and relevant information that may help your AI
                agent answer user questions.
              </div>
            </div>

            <div
              className="d-flex flex-column flex-sm-row justify-content-end gap-2 pt-4"
              style={{ borderTop: "1px solid #303035" }}
            >
              <button
                className="btn"
                style={secondaryButtonStyle}
                type="button"
                onClick={() => navigate(`/agents/${id}/knowledge`)}
                disabled={saving}
              >
                Cancel
              </button>

              <button
                className="btn"
                style={primaryButtonStyle}
                type="submit"
                disabled={saving || !knowledgeBase || !text.trim()}
              >
                {saving ? (
                  <>
                    <span
                      className="spinner-border spinner-border-sm me-2"
                      role="status"
                      aria-hidden="true"
                    />
                    Adding...
                  </>
                ) : (
                  <>
                    <i className="bi bi-plus-lg me-2" />
                    Add Text
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

export default AddKnowledgeText;
