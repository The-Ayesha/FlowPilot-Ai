
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";

function Agents() {
  const [agents, setAgents] = useState([]);
  const [deletedAgents, setDeletedAgents] = useState([]);
  const [organizationRoles, setOrganizationRoles] = useState({});

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState(null);
  const [restoringId, setRestoringId] = useState(null);

  const [expandedWidgetId, setExpandedWidgetId] = useState(null);
  const [showDeleted, setShowDeleted] = useState(false);
  const [notice, setNotice] = useState("");

  const navigate = useNavigate();

  const secondaryButtonStyle = {
    backgroundColor: "#303035",
    color: "#FFFFFF",
    border: "1px solid #48484F",
    borderRadius: "8px",
    padding: "9px 16px",
    fontWeight: 500,
    whiteSpace: "nowrap",
  };

  const primaryButtonStyle = {
    backgroundColor: "#00D6A0",
    color: "#101012",
    border: "1px solid #00D6A0",
    borderRadius: "8px",
    padding: "9px 16px",
    fontWeight: 600,
    whiteSpace: "nowrap",
  };

  const getBackendBaseUrl = () => {
    const configuredBase =
      api.defaults.baseURL || window.location.origin;

    try {
      const url = new URL(configuredBase, window.location.origin);

      url.pathname = url.pathname
        .replace(/\/api\/?$/, "")
        .replace(/\/+$/, "");

      return url.toString().replace(/\/+$/, "");
    } catch {
      return window.location.origin;
    }
  };

  const getWidgetUrl = (agent) =>
    agent.widget_key
      ? `${getBackendBaseUrl()}/widget/${agent.widget_key}/`
      : "";

  const getEmbedCode = (agent) => {
    if (!agent.widget_key) return "";

    const scriptUrl = `${getBackendBaseUrl()}/static/agents/widget.js`;

    return `<script
  src="${scriptUrl}"
  data-widget-key="${agent.widget_key}">
</script>`;
  };

  const getReadableError = (err, action = "load") => {
    const data = err.response?.data;

    if (!data) {
      return err.request
        ? "Unable to connect to the server. Please try again."
        : "Something went wrong. Please try again.";
    }

    if (typeof data === "string") return data;
    if (data.detail) return data.detail;

    if (data.non_field_errors?.length) {
      return data.non_field_errors[0];
    }

    if (typeof data === "object") {
      const firstError = Object.values(data).flat()[0];

      if (typeof firstError === "string") {
        return firstError;
      }
    }

    if (action === "delete") {
      return "Unable to delete this agent. Please try again.";
    }

    if (action === "restore") {
      return "Unable to restore this agent. Please try again.";
    }

    return "Unable to load agents. Please try again.";
  };

  // Normalize regular and paginated API responses
  const getResponseList = (data) => {
    if (Array.isArray(data)) return data;

    return data?.results || data?.agents || [];
  };

  // Check whether the current user can manage an agent's organization
  const canManageAgent = (agent) => {
    const organizationId =
      typeof agent.organization === "object"
        ? agent.organization?.id
        : agent.organization;

    if (organizationId === undefined || organizationId === null) {
      return false;
    }

    const role = organizationRoles[String(organizationId)];

    return ["owner", "admin"].includes(
      String(role || "").toLowerCase()
    );
  };

  // User can create agents if they manage at least one organization
  const canCreateAgent = Object.values(organizationRoles).some(
    (role) =>
      ["owner", "admin"].includes(
        String(role || "").toLowerCase()
      )
  );

  // Load agents and organization roles
  const fetchAgents = async () => {
    try {
      setLoading(true);
      setError("");

      const [
        activeResponse,
        deletedResponse,
        organizationsResponse,
      ] = await Promise.all([
        api.get("/agents/"),
        api.get("/agents/deleted/"),
        api.get("/organizations/"),
      ]);

      const activeData = activeResponse.data;
      const deletedData = deletedResponse.data;
      const organizationsData = getResponseList(
        organizationsResponse.data
      );

      const roles = {};

      organizationsData.forEach((organization) => {
        roles[String(organization.id)] = organization.user_role;
      });

      setOrganizationRoles(roles);

      setAgents(getResponseList(activeData));
      setDeletedAgents(getResponseList(deletedData));
    } catch (err) {
      console.error("Agents Error:", err);
      setError(getReadableError(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAgents();
  }, []);

  // Soft delete agent
  const handleDelete = async (agentId) => {
    if (!window.confirm("Are you sure you want to delete this agent?")) {
      return;
    }

    const agentToDelete = agents.find(
      (agent) => agent.id === agentId
    );

    try {
      setError("");
      setNotice("");
      setDeletingId(agentId);

      await api.delete(`/agents/${agentId}/`);

      setAgents((previous) =>
        previous.filter((agent) => agent.id !== agentId)
      );

      if (agentToDelete) {
        setDeletedAgents((previous) => [
          {
            ...agentToDelete,
            is_deleted: true,
            deleted_at: new Date().toISOString(),
          },
          ...previous.filter((agent) => agent.id !== agentId),
        ]);
      }

      setExpandedWidgetId(null);
      setNotice("Agent moved to Deleted Agents successfully.");
    } catch (err) {
      console.error("Agent Delete Error:", err);
      setError(getReadableError(err, "delete"));
    } finally {
      setDeletingId(null);
    }
  };

  // Restore deleted agent
  const handleRestore = async (agentId) => {
    try {
      setError("");
      setNotice("");
      setRestoringId(agentId);

      const response = await api.post(
        `/agents/${agentId}/restore/`
      );

      const restoredAgent = response.data;

      setDeletedAgents((previous) =>
        previous.filter((agent) => agent.id !== agentId)
      );

      setAgents((previous) => [
        restoredAgent,
        ...previous.filter((agent) => agent.id !== agentId),
      ]);

      setNotice("Agent restored successfully.");
      setShowDeleted(false);
    } catch (err) {
      console.error("Agent Restore Error:", err);
      setError(getReadableError(err, "restore"));
    } finally {
      setRestoringId(null);
    }
  };

  const handleCopy = async (value, label) => {
    try {
      await navigator.clipboard.writeText(value);
      setNotice(`${label} copied successfully.`);
    } catch {
      setNotice("Copy failed. Please select the text and copy it manually.");
    }
  };

  const getStatusStyle = (status) => {
    const normalized = String(status || "").toLowerCase();

    if (normalized === "active") {
      return {
        backgroundColor: "rgba(0,214,160,0.12)",
        color: "#00D6A0",
      };
    }

    if (["inactive", "disabled"].includes(normalized)) {
      return {
        backgroundColor: "#303035",
        color: "#C5C5CC",
      };
    }

    return {
      backgroundColor: "rgba(245,181,70,0.12)",
      color: "#F5B546",
    };
  };

  const inputStyle = {
    backgroundColor: "#101012",
    color: "#FFFFFF",
    border: "1px solid #3A3A40",
    borderRadius: "8px",
    fontSize: "13px",
  };

  return (
    <div className="fp-dashboard container-fluid py-4">
      <div className="w-100">

        {/* Page heading */}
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
              <i className="bi bi-robot fs-2" aria-hidden="true"></i>
            </div>

            <div>
              <h1 className="fw-bold text-white mb-1">AI Agents</h1>
              <p className="fp-muted mb-0" style={{ fontSize: "14px" }}>
                Manage your AI agents, conversations and knowledge bases.
              </p>
            </div>
          </div>

          <div className="d-flex flex-wrap justify-content-md-end align-items-center gap-2 ms-md-auto">
            <button
              type="button"
              className="btn"
              style={secondaryButtonStyle}
              onClick={() => navigate("/dashboard")}
            >
              <i className="bi bi-arrow-left me-2" aria-hidden="true"></i>
              Back to Dashboard
            </button>

            {canCreateAgent && (
              <button
                type="button"
                className="btn"
                style={primaryButtonStyle}
                onClick={() => navigate("/agents/create")}
              >
                <i className="bi bi-plus-lg me-2" aria-hidden="true"></i>
                Create Agent
              </button>
            )}
          </div>
        </div>

        {/* Workspace summary */}
        <div className="fp-panel rounded-3 p-4 mb-4 d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-3 w-100">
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
              <i className="bi bi-stars fs-4" aria-hidden="true"></i>
            </div>

            <div>
              <div className="fw-semibold text-white mb-1">
                Your AI workspace
              </div>
              <div className="fp-muted small">
                Build, manage and publish your AI assistants.
              </div>
            </div>
          </div>

          <div className="d-flex flex-wrap gap-2">
            <span
              className="rounded-3 px-3 py-2"
              style={{
                backgroundColor: "#101012",
                border: "1px solid #303035",
                color: "#00D6A0",
                fontWeight: 600,
              }}
            >
              <i className="bi bi-robot me-2" aria-hidden="true"></i>
              {agents.length} {agents.length === 1 ? "Agent" : "Agents"}
            </span>

            <span
              className="rounded-3 px-3 py-2"
              style={{
                backgroundColor: "#101012",
                border: "1px solid #303035",
                color: "#F5B546",
                fontWeight: 600,
              }}
            >
              <i className="bi bi-trash me-2" aria-hidden="true"></i>
              {deletedAgents.length} Deleted
            </span>
          </div>
        </div>

        {notice && (
          <div
            className="alert alert-dark d-flex justify-content-between align-items-center gap-2"
            role="status"
          >
            <span>{notice}</span>
            <button
              className="btn-close btn-close-white"
              type="button"
              aria-label="Close"
              onClick={() => setNotice("")}
            ></button>
          </div>
        )}

        {error && (
          <div
            className="alert alert-danger d-flex justify-content-between align-items-start gap-2"
            role="alert"
          >
            <span>{error}</span>
            <button
              className="btn-close"
              type="button"
              aria-label="Close"
              onClick={() => setError("")}
            ></button>
          </div>
        )}

        {loading && (
          <div className="fp-panel rounded-3 p-5 text-center">
            <div
              className="spinner-border mb-3"
              style={{ color: "#00D6A0" }}
              role="status"
            >
              <span className="visually-hidden">Loading...</span>
            </div>
            <h2 className="h5 text-white">Loading agents...</h2>
            <p className="fp-muted mb-0">
              Please wait while we retrieve your AI agents.
            </p>
          </div>
        )}

        {!loading && (
          <>
            {/* Active agents empty state */}
            {agents.length === 0 && (
              <div className="fp-panel rounded-3 p-5 text-center mb-4">
                <i
                  className="bi bi-robot mb-3 d-block"
                  style={{ fontSize: "48px", color: "#00D6A0" }}
                  aria-hidden="true"
                ></i>

                <h2 className="h4 text-white">No AI agents found</h2>

                <p className="fp-muted mb-4">
                  {canCreateAgent
                    ? "Create your first AI agent to get started with FlowPilot AI."
                    : "No AI agents are available in your organizations yet."}
                </p>

                {canCreateAgent && (
                  <button
                    className="btn"
                    type="button"
                    style={primaryButtonStyle}
                    onClick={() => navigate("/agents/create")}
                  >
                    <i className="bi bi-plus-lg me-2" aria-hidden="true"></i>
                    Create Agent
                  </button>
                )}
              </div>
            )}

            {/* Active agents */}
            {agents.length > 0 && (
              <>
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <h2 className="h5 fw-bold text-white mb-0">
                    Your agents
                  </h2>
                  <span className="fp-muted small">
                    {agents.length} total
                  </span>
                </div>

                <div className="row g-4">
                  {agents.map((agent) => {
                    const widgetUrl = getWidgetUrl(agent);
                    const embedCode = getEmbedCode(agent);
                    const expanded = expandedWidgetId === agent.id;
                    const canManage = canManageAgent(agent);

                    return (
                      <div className="col-12 col-xl-6" key={agent.id}>
                        <div className="fp-panel h-100 rounded-3">
                          <div className="p-3 p-md-4 d-flex flex-column h-100">

                            {/* Agent identity */}
                            <div className="d-flex align-items-start gap-3 mb-3">
                              <div
                                className="rounded-4 d-flex align-items-center justify-content-center flex-shrink-0"
                                style={{
                                  width: "52px",
                                  height: "52px",
                                  backgroundColor: "rgba(0,214,160,0.12)",
                                  color: "#00D6A0",
                                }}
                              >
                                <i className="bi bi-robot fs-3" aria-hidden="true"></i>
                              </div>

                              <div className="flex-grow-1 min-w-0">
                                <h3 className="h5 fw-bold text-white text-break mb-1">
                                  {agent.name || "Unnamed Agent"}
                                </h3>
                                <div className="fp-muted small">
                                  Agent ID: {agent.id}
                                </div>
                              </div>

                              <span
                                className="badge rounded-pill px-3 py-2"
                                style={{
                                  ...getStatusStyle(agent.status),
                                  textTransform: "capitalize",
                                }}
                              >
                                {agent.status || "Not specified"}
                              </span>
                            </div>

                            <p
                              className="fp-muted mb-4 text-break"
                              style={{ fontSize: "14px", lineHeight: 1.7 }}
                            >
                              {agent.description || "No description provided."}
                            </p>

                            {/* Model information */}
                            <div
                              className="rounded-3 p-3 mb-4"
                              style={{
                                backgroundColor: "#101012",
                                border: "1px solid #303035",
                              }}
                            >
                              <div className="fp-muted small mb-1">
                                AI Model
                              </div>
                              <div className="text-white fw-semibold text-break">
                                {agent.ai_model || "Not specified"}
                              </div>
                            </div>

                            {/* Agent actions */}
                            <div className="d-flex flex-wrap gap-2 mt-auto">
                              <button
                                className="btn btn-sm"
                                type="button"
                                style={primaryButtonStyle}
                                onClick={() =>
                                  navigate(`/agents/${agent.id}/chat`)
                                }
                              >
                                <i className="bi bi-chat-dots me-1" aria-hidden="true"></i>
                                Open Chat
                              </button>

                              {canManage && (
                                <button
                                  className="btn btn-sm"
                                  type="button"
                                  style={secondaryButtonStyle}
                                  onClick={() =>
                                    navigate(`/agents/${agent.id}/edit`)
                                  }
                                >
                                  <i className="bi bi-pencil me-1" aria-hidden="true"></i>
                                  Edit
                                </button>
                              )}

                              <button
                                className="btn btn-sm"
                                type="button"
                                style={secondaryButtonStyle}
                                onClick={() =>
                                  navigate(`/agents/${agent.id}/knowledge`)
                                }
                              >
                                <i className="bi bi-journal-text me-1" aria-hidden="true"></i>
                                Knowledge Base
                              </button>

                              {canManage && (
                                <button
                                  className="btn btn-sm"
                                  type="button"
                                  disabled={deletingId === agent.id}
                                  style={{
                                    backgroundColor: "rgba(255,99,99,0.1)",
                                    color: "#FF8585",
                                    border: "1px solid rgba(255,99,99,0.25)",
                                    borderRadius: "8px",
                                    padding: "9px 16px",
                                    whiteSpace: "nowrap",
                                  }}
                                  onClick={() => handleDelete(agent.id)}
                                >
                                  {deletingId === agent.id ? (
                                    <>
                                      <span
                                        className="spinner-border spinner-border-sm me-1"
                                        role="status"
                                        aria-hidden="true"
                                      ></span>
                                      Deleting...
                                    </>
                                  ) : (
                                    <>
                                      <i className="bi bi-trash me-1" aria-hidden="true"></i>
                                      Delete
                                    </>
                                  )}
                                </button>
                              )}

                              <button
                                className="btn btn-sm"
                                type="button"
                                style={secondaryButtonStyle}
                                onClick={() => {
                                  setExpandedWidgetId(
                                    expanded ? null : agent.id
                                  );
                                  setNotice("");
                                }}
                              >
                                <i className="bi bi-code-slash me-1" aria-hidden="true"></i>
                                {expanded
                                  ? "Hide Widget Details"
                                  : "Embed / Share"}
                              </button>
                            </div>

                            {/* Public widget details */}
                            {expanded && (
                              <div
                                className="mt-4 p-3 rounded-3"
                                style={{
                                  backgroundColor: "#101012",
                                  border: "1px solid #303035",
                                }}
                              >
                                <h4 className="h6 fw-semibold text-white mb-3">
                                  <i className="bi bi-globe2 me-2" aria-hidden="true"></i>
                                  Public Widget
                                </h4>

                                {!agent.widget_key ? (
                                  <div className="alert alert-warning mb-0">
                                    Widget key is missing from the agent API response.
                                    The backend serializer must return{" "}
                                    <code>widget_key</code>.
                                  </div>
                                ) : (
                                  <>
                                    <label
                                      className="form-label text-white small"
                                      htmlFor={`widget-${agent.id}`}
                                    >
                                      Public Widget Link
                                    </label>

                                    <input
                                      id={`widget-${agent.id}`}
                                      className="form-control mb-2"
                                      style={inputStyle}
                                      value={widgetUrl}
                                      readOnly
                                      onFocus={(event) =>
                                        event.target.select()
                                      }
                                    />

                                    <div className="d-flex flex-wrap gap-2 mb-3">
                                      <button
                                        className="btn btn-sm"
                                        type="button"
                                        style={primaryButtonStyle}
                                        onClick={() =>
                                          handleCopy(widgetUrl, "Widget link")
                                        }
                                      >
                                        <i className="bi bi-copy me-1" aria-hidden="true"></i>
                                        Copy Link
                                      </button>

                                      <a
                                        className="btn btn-sm"
                                        href={widgetUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        style={secondaryButtonStyle}
                                      >
                                        <i className="bi bi-box-arrow-up-right me-1" aria-hidden="true"></i>
                                        Open Widget
                                      </a>
                                    </div>

                                    <label
                                      className="form-label text-white small"
                                      htmlFor={`embed-${agent.id}`}
                                    >
                                      Website Embed Code
                                    </label>

                                    <textarea
                                      id={`embed-${agent.id}`}
                                      className="form-control mb-2"
                                      style={{
                                        ...inputStyle,
                                        fontFamily: "monospace",
                                      }}
                                      rows="4"
                                      value={embedCode}
                                      readOnly
                                      onFocus={(event) =>
                                        event.target.select()
                                      }
                                    />

                                    <button
                                      className="btn btn-sm"
                                      type="button"
                                      style={primaryButtonStyle}
                                      onClick={() =>
                                        handleCopy(embedCode, "Embed code")
                                      }
                                    >
                                      <i className="bi bi-clipboard-check me-1" aria-hidden="true"></i>
                                      Copy Embed Code
                                    </button>

                                    <p className="fp-muted small mt-3 mb-0">
                                      Paste this script code into your website's HTML.
                                      It displays a floating chat icon. Visitors can
                                      click the icon to open or close your AI assistant.
                                      The backend must be publicly accessible for
                                      website visitors.
                                    </p>
                                  </>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}

            {/* Deleted agents section */}
            <div className="fp-panel rounded-3 p-3 p-md-4 mt-5">
              <div className="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-3">
                <div className="d-flex align-items-center gap-3">
                  <div
                    className="rounded-3 d-flex align-items-center justify-content-center flex-shrink-0"
                    style={{
                      width: "46px",
                      height: "46px",
                      backgroundColor: "rgba(245,181,70,0.12)",
                      color: "#F5B546",
                    }}
                  >
                    <i className="bi bi-trash3 fs-4" aria-hidden="true"></i>
                  </div>

                  <div>
                    <h2 className="h5 fw-bold text-white mb-1">
                      Deleted Agents
                    </h2>
                    <p className="fp-muted small mb-0">
                      Restore deleted agents while keeping their history.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  className="btn"
                  style={secondaryButtonStyle}
                  onClick={() => setShowDeleted((previous) => !previous)}
                >
                  <i
                    className={`bi ${
                      showDeleted ? "bi-chevron-up" : "bi-chevron-down"
                    } me-2`}
                    aria-hidden="true"
                  ></i>
                  {showDeleted ? "Hide Deleted Agents" : "View Deleted Agents"}
                  {" "}({deletedAgents.length})
                </button>
              </div>

              {showDeleted && (
                <div className="mt-4">
                  {deletedAgents.length === 0 ? (
                    <div
                      className="rounded-3 p-4 text-center"
                      style={{
                        backgroundColor: "#101012",
                        border: "1px solid #303035",
                      }}
                    >
                      <i
                        className="bi bi-check-circle mb-2 d-block"
                        style={{
                          fontSize: "32px",
                          color: "#00D6A0",
                        }}
                        aria-hidden="true"
                      ></i>

                      <h3 className="h6 text-white">
                        No deleted agents
                      </h3>

                      <p className="fp-muted small mb-0">
                        Your deleted agents will appear here.
                      </p>
                    </div>
                  ) : (
                    <div className="d-flex flex-column gap-3">
                      {deletedAgents.map((agent) => {
                        const canManage = canManageAgent(agent);

                        return (
                          <div
                            key={agent.id}
                            className="rounded-3 p-3 d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3"
                            style={{
                              backgroundColor: "#101012",
                              border: "1px solid #38383F",
                            }}
                          >
                            <div className="d-flex align-items-center gap-3">
                              <div
                                className="rounded-3 d-flex align-items-center justify-content-center flex-shrink-0"
                                style={{
                                  width: "44px",
                                  height: "44px",
                                  backgroundColor: "rgba(245,181,70,0.12)",
                                  color: "#F5B546",
                                }}
                              >
                                <i className="bi bi-robot fs-4" aria-hidden="true"></i>
                              </div>

                              <div className="min-w-0">
                                <h3 className="h6 text-white fw-semibold mb-1 text-break">
                                  {agent.name || "Unnamed Agent"}
                                </h3>

                                <div className="fp-muted small">
                                  Agent ID: {agent.id}
                                </div>

                                {agent.deleted_at && (
                                  <div className="fp-muted small mt-1">
                                    Deleted:{" "}
                                    {new Date(agent.deleted_at).toLocaleString()}
                                  </div>
                                )}
                              </div>
                            </div>

                            {canManage && (
                              <button
                                type="button"
                                className="btn btn-sm align-self-start align-self-md-center"
                                style={primaryButtonStyle}
                                disabled={restoringId === agent.id}
                                onClick={() => handleRestore(agent.id)}
                              >
                                {restoringId === agent.id ? (
                                  <>
                                    <span
                                      className="spinner-border spinner-border-sm me-2"
                                      role="status"
                                      aria-hidden="true"
                                    ></span>
                                    Restoring...
                                  </>
                                ) : (
                                  <>
                                    <i className="bi bi-arrow-counterclockwise me-2" aria-hidden="true"></i>
                                    Restore Agent
                                  </>
                                )}
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default Agents;
