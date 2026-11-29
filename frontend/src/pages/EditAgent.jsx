import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../api/axios";

function EditAgent() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: "",
    description: "",
    system_prompt: "",
    ai_model: "openai/gpt-4o-mini",
    temperature: "0.7",
    status: "active",
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let isMounted = true;

    const fetchAgent = async () => {
      try {
        const response = await api.get(`/agents/${id}/`);

        if (isMounted) {
          const agent = response.data;

          setFormData({
            name: agent.name || "",
            description: agent.description || "",
            system_prompt: agent.system_prompt || "",
            ai_model: agent.ai_model || "openai/gpt-4o-mini",
            temperature: String(agent.temperature ?? 0.7),
            status: agent.status || "active",
          });
        }
      } catch (err) {
        if (isMounted) {
          setError(
            err.response?.data?.detail ||
              "Failed to load agent details. Please try again."
          );
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchAgent();

    return () => {
      isMounted = false;
    };
  }, [id]);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!formData.name.trim()) {
      setError("Agent name is required.");
      return;
    }

    const temperature = Number(formData.temperature);

    if (
      formData.temperature.trim() === "" ||
      !Number.isFinite(temperature) ||
      temperature < 0 ||
      temperature > 2
    ) {
      setError("Temperature must be a valid number between 0 and 2.");
      return;
    }

    if (!formData.ai_model.trim()) {
      setError("AI model is required.");
      return;
    }

    if (!["active", "inactive"].includes(formData.status)) {
      setError("Please select a valid agent status.");
      return;
    }

    setSaving(true);

    try {
      const payload = {
        name: formData.name.trim(),
        description: formData.description.trim(),
        system_prompt: formData.system_prompt.trim(),
        ai_model: formData.ai_model.trim(),
        temperature,
        status: formData.status,
      };

      await api.patch(`/agents/${id}/`, payload);

      setSuccess("Agent updated successfully.");

      setTimeout(() => {
        navigate("/agents");
      }, 800);
    } catch (err) {
      const data = err.response?.data;

      setError(
        data?.detail ||
          data?.message ||
          (typeof data === "object" && data
            ? Object.entries(data)
                .map(([key, value]) => {
                  const message = Array.isArray(value)
                    ? value.join(" ")
                    : typeof value === "string"
                    ? value
                    : JSON.stringify(value);

                  return `${key}: ${message}`;
                })
                .join(" ")
            : "Failed to update agent. Please try again.")
      );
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

  const secondaryButtonStyle = {
    backgroundColor: "#303035",
    color: "#FFFFFF",
    border: "1px solid #48484F",
    borderRadius: "8px",
    padding: "9px 16px",
  };

  if (loading) {
    return (
      <div className="fp-dashboard container-fluid py-4">
        <div className="fp-panel p-4 rounded-3">
          <p className="fp-muted mb-0">
            Loading agent details...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="fp-dashboard container-fluid py-4">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <div>
          <h2 className="text-white fw-bold mb-2">
            Edit Agent
          </h2>

          <p className="fp-muted mb-0">
            Update your AI agent configuration and settings.
          </p>
        </div>

        <button
          type="button"
          className="btn"
          style={secondaryButtonStyle}
          onClick={() => navigate("/agents")}
        >
          <i className="bi bi-arrow-left me-2" aria-hidden="true"></i>
          Back to Agents
        </button>
      </div>

      <div className="fp-panel p-3 p-md-4 rounded-3">
        {error && (
          <div className="alert alert-danger" role="alert">
            {error}
          </div>
        )}

        {success && (
          <div className="alert alert-success" role="status">
            {success}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          {/* Agent Name */}
          <div className="mb-4">
            <label
              htmlFor="name"
              className="form-label"
              style={labelStyle}
            >
              Agent Name <span className="text-danger">*</span>
            </label>

            <input
              id="name"
              name="name"
              type="text"
              className="form-control"
              style={inputStyle}
              value={formData.name}
              onChange={handleChange}
              placeholder="Enter agent name"
              required
            />
          </div>

          {/* Description */}
          <div className="mb-4">
            <label
              htmlFor="description"
              className="form-label"
              style={labelStyle}
            >
              Description
            </label>

            <textarea
              id="description"
              name="description"
              className="form-control"
              style={inputStyle}
              value={formData.description}
              onChange={handleChange}
              placeholder="Describe what your agent does"
              rows="3"
            />
          </div>

          {/* System Prompt */}
          <div className="mb-4">
            <label
              htmlFor="system_prompt"
              className="form-label"
              style={labelStyle}
            >
              System Prompt
            </label>

            <textarea
              id="system_prompt"
              name="system_prompt"
              className="form-control"
              style={inputStyle}
              value={formData.system_prompt}
              onChange={handleChange}
              placeholder="Define the agent's role, behavior, and instructions"
              rows="6"
            />
          </div>

          {/* AI Model and Temperature */}
          <div className="row g-3 mb-4">
            <div className="col-12 col-md-6">
              <label
                htmlFor="ai_model"
                className="form-label"
                style={labelStyle}
              >
                AI Model
              </label>

              <input
                id="ai_model"
                name="ai_model"
                type="text"
                className="form-control"
                style={inputStyle}
                value={formData.ai_model}
                onChange={handleChange}
                placeholder="openai/gpt-4o-mini"
              />
            </div>

            <div className="col-12 col-md-6">
              <label
                htmlFor="temperature"
                className="form-label"
                style={labelStyle}
              >
                Temperature (0-2)
              </label>

              <input
                id="temperature"
                name="temperature"
                type="number"
                className="form-control"
                style={inputStyle}
                value={formData.temperature}
                onChange={handleChange}
                min="0"
                max="2"
                step="0.1"
              />

              <small className="fp-muted d-block mt-2">
                Lower values produce more predictable responses.
              </small>
            </div>
          </div>

          {/* Status */}
          <div className="mb-4">
            <label
              htmlFor="status"
              className="form-label"
              style={labelStyle}
            >
              Status
            </label>

            <select
              id="status"
              name="status"
              className="form-select"
              style={inputStyle}
              value={formData.status}
              onChange={handleChange}
            >
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>

          {/* Buttons */}
          <div className="d-flex flex-wrap gap-2 pt-3 border-top border-secondary">
            <button
              type="submit"
              className="btn fw-semibold"
              disabled={saving}
              style={{
                backgroundColor: "#00D6A0",
                color: "#101012",
                border: "1px solid #00D6A0",
                borderRadius: "8px",
                padding: "9px 18px",
                opacity: saving ? 0.7 : 1,
              }}
            >
              {saving ? (
                <>
                  <span
                    className="spinner-border spinner-border-sm me-2"
                    aria-hidden="true"
                  ></span>
                  Saving...
                </>
              ) : (
                <>
                  <i
                    className="bi bi-check2-circle me-2"
                    aria-hidden="true"
                  ></i>
                  Save Changes
                </>
              )}
            </button>

            <button
              type="button"
              className="btn"
              style={secondaryButtonStyle}
              onClick={() => navigate("/agents")}
              disabled={saving}
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default EditAgent;
