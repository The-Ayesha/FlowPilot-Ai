
import { useEffect, useState } from "react";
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

  return "Unable to create the agent. Please check your details and try again.";
}

function CreateAgent() {
  const [organizations, setOrganizations] = useState([]);
  const [organization, setOrganization] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [systemPrompt, setSystemPrompt] = useState("");
  const [aiModel, setAiModel] = useState("openai/gpt-4o-mini");
  const [temperature, setTemperature] = useState("0.7");
  const [status, setStatus] = useState("active");

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [loadingOrganizations, setLoadingOrganizations] = useState(true);

  const navigate = useNavigate();

  useEffect(() => {
    let isMounted = true;

    const fetchOrganizations = async () => {
      try {
        const response = await api.get("/organizations/");
        const data = response.data;

        const organizationList = Array.isArray(data)
          ? data
          : data?.results || data?.organizations || [];

        if (!isMounted) return;

        setOrganizations(organizationList);

        if (organizationList.length > 0) {
          setOrganization(String(organizationList[0].id));
        } else {
          setError(
            "Please create an organization before creating an AI agent."
          );
        }
      } catch (err) {
        console.error("Organization Error:", err);

        if (isMounted) {
          setError(
            "Unable to load organizations. Please refresh the page and try again."
          );
        }
      } finally {
        if (isMounted) setLoadingOrganizations(false);
      }
    };

    fetchOrganizations();

    return () => {
      isMounted = false;
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!organization) {
      setError("Please select an organization.");
      return;
    }

    if (!name.trim()) {
      setError("Agent name is required.");
      return;
    }

    if (!systemPrompt.trim()) {
      setError("System prompt is required.");
      return;
    }

    if (!aiModel.trim()) {
      setError("AI model is required.");
      return;
    }

    if (
      temperature === "" ||
      Number(temperature) < 0 ||
      Number(temperature) > 2
    ) {
      setError("Temperature must be between 0 and 2.");
      return;
    }

    setLoading(true);

    try {
      const agentData = {
        organization: Number(organization),
        name: name.trim(),
        description: description.trim(),
        system_prompt: systemPrompt.trim(),
        ai_model: aiModel.trim(),
        temperature: Number(temperature),
        status: status,
      };

      await api.post("/agents/", agentData);

      navigate("/agents");
    } catch (err) {
      console.error("Create Agent Error:", err);
      setError(getReadableError(err));
    } finally {
      setLoading(false);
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

  return (
    <div className="fp-dashboard container-fluid py-4">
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
            <i className="bi bi-robot fs-2" aria-hidden="true"></i>
          </div>

          <div>
            <h1 className="fw-bold text-white mb-1">Create AI Agent</h1>
            <p className="fp-muted mb-0" style={{ fontSize: "14px" }}>
              Configure your AI assistant and its behavior.
            </p>
          </div>
        </div>

        <button
          type="button"
          className="btn mb-3"
          style={secondaryButtonStyle}
          onClick={() => navigate("/agents")}
        >
          <i className="bi bi-arrow-left me-2" aria-hidden="true"></i>
          Back to Agents
        </button>
      </div>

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
            Set up your AI assistant
          </h2>
          <p className="fp-muted small mb-0" style={{ lineHeight: 1.7 }}>
            Choose an organization, define your agent's instructions, and
            configure its AI model and behavior.
          </p>
        </div>
      </div>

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

      {loadingOrganizations ? (
        <div className="fp-panel rounded-3 p-5 text-center">
          <div
            className="spinner-border mb-3"
            style={{ color: "#00D6A0" }}
            role="status"
          >
            <span className="visually-hidden">Loading...</span>
          </div>

          <h2 className="h5 text-white">Loading organizations...</h2>
          <p className="fp-muted mb-0">Please wait.</p>
        </div>
      ) : (
        <form onSubmit={handleSubmit}>
          {/* Basic Information */}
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
                <i className="bi bi-card-text fs-5"></i>
              </div>

              <div>
                <h2 className="h5 fw-bold text-white mb-1">
                  Basic Information
                </h2>
                <p className="fp-muted small mb-0">
                  Set your agent's name and description.
                </p>
              </div>
            </div>

            <div className="mb-3">
              <label
                htmlFor="organization"
                className="form-label"
                style={labelStyle}
              >
                Organization <span className="text-danger">*</span>
              </label>

              <select
                id="organization"
                className="form-select"
                style={inputStyle}
                value={organization}
                onChange={(e) => setOrganization(e.target.value)}
                required
                disabled={organizations.length === 0 || loading}
              >
                <option value="">Select Organization</option>

                {organizations.map((org) => (
                  <option key={org.id} value={org.id}>
                    {org.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="mb-3">
              <label
                htmlFor="agentName"
                className="form-label"
                style={labelStyle}
              >
                Agent Name <span className="text-danger">*</span>
              </label>

              <input
                id="agentName"
                type="text"
                className="form-control"
                style={inputStyle}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Customer Support Agent"
                required
                disabled={loading}
              />
            </div>

            <div className="mb-0">
              <label
                htmlFor="description"
                className="form-label"
                style={labelStyle}
              >
                Description
              </label>

              <input
                id="description"
                type="text"
                className="form-control"
                style={inputStyle}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Briefly describe what your agent does"
                disabled={loading}
              />

              <div className="fp-muted small mt-2">
                Provide a short summary to identify this agent.
              </div>
            </div>
          </section>

          {/* Agent Instructions */}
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
                <i className="bi bi-chat-square-text fs-5"></i>
              </div>

              <div>
                <h2 className="h5 fw-bold text-white mb-1">
                  Agent Instructions
                </h2>
                <p className="fp-muted small mb-0">
                  Define the role and behavior of your assistant.
                </p>
              </div>
            </div>

            <label
              htmlFor="systemPrompt"
              className="form-label"
              style={labelStyle}
            >
              System Prompt <span className="text-danger">*</span>
            </label>

            <textarea
              id="systemPrompt"
              className="form-control"
              style={{
                ...inputStyle,
                resize: "vertical",
                lineHeight: 1.7,
              }}
              value={systemPrompt}
              onChange={(e) => setSystemPrompt(e.target.value)}
              placeholder="Describe the agent's role, instructions, tone, and behavior..."
              rows={6}
              required
              disabled={loading}
            />

            <div className="fp-muted small mt-2">
              Define how your AI agent should respond to users.
            </div>
          </section>

          {/* Model Configuration */}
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
                <i className="bi bi-sliders fs-5"></i>
              </div>

              <div>
                <h2 className="h5 fw-bold text-white mb-1">
                  Model Configuration
                </h2>
                <p className="fp-muted small mb-0">
                  Configure the AI model and response behavior.
                </p>
              </div>
            </div>

            <div className="mb-3">
              <label
                htmlFor="aiModel"
                className="form-label"
                style={labelStyle}
              >
                AI Model <span className="text-danger">*</span>
              </label>

              <input
                id="aiModel"
                type="text"
                className="form-control"
                style={inputStyle}
                value={aiModel}
                onChange={(e) => setAiModel(e.target.value)}
                required
                disabled={loading}
              />

              <div className="fp-muted small mt-2">
                Example: openai/gpt-4o-mini
              </div>
            </div>

            <div className="mb-3">
              <label
                htmlFor="temperature"
                className="form-label"
                style={labelStyle}
              >
                Temperature (0-2)
              </label>

              <input
                id="temperature"
                type="number"
                className="form-control"
                style={inputStyle}
                min="0"
                max="2"
                step="0.1"
                value={temperature}
                onChange={(e) => setTemperature(e.target.value)}
                disabled={loading}
                required
              />

              <div className="fp-muted small mt-2">
                Lower values generally produce more consistent responses.
              </div>
            </div>

            <div className="mb-0">
              <label
                htmlFor="status"
                className="form-label"
                style={labelStyle}
              >
                Status
              </label>

              <select
                id="status"
                className="form-select"
                style={inputStyle}
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                disabled={loading}
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
          </section>

          {/* Form Actions */}
          <div className="fp-panel rounded-3 p-3 p-md-4 d-flex flex-wrap justify-content-end gap-2">
            <button
              className="btn"
              style={secondaryButtonStyle}
              type="button"
              onClick={() => navigate("/agents")}
              disabled={loading}
            >
              Cancel
            </button>

            <button
              className="btn"
              style={{
                ...primaryButtonStyle,
                opacity: loading ? 0.7 : 1,
              }}
              type="submit"
              disabled={
                loading ||
                !organization ||
                !name.trim() ||
                !systemPrompt.trim() ||
                !aiModel.trim()
              }
            >
              {loading ? (
                <>
                  <span
                    className="spinner-border spinner-border-sm me-2"
                    role="status"
                    aria-hidden="true"
                  ></span>
                  Creating Agent...
                </>
              ) : (
                <>
                  <i className="bi bi-plus-lg me-2"></i>
                  Create Agent
                </>
              )}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

export default CreateAgent;
