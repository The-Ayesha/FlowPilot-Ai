
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import api from "../api/axios";

const getList = (data, keys = []) => {
  if (Array.isArray(data)) return data;

  for (const key of keys) {
    if (Array.isArray(data?.[key])) return data[key];
  }

  if (Array.isArray(data?.results)) return data.results;

  return null;
};

function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [dashboardData, setDashboardData] = useState({
    organizations: null,
    agents: null,
    conversations: null,
    usage: null,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;

    const loadDashboard = async () => {
      setLoading(true);
      setError("");

      const requests = await Promise.allSettled([
        api.get("/organizations/"),
        api.get("/agents/"),
        api.get("/conversations/"),
        api.get("/usage/"),
      ]);

      if (!mounted) return;

      const [orgResult, agentResult, conversationResult, usageResult] =
        requests;

      const organizations =
        orgResult.status === "fulfilled"
          ? getList(orgResult.value.data, ["organizations"])
          : null;

      const agents =
        agentResult.status === "fulfilled"
          ? getList(agentResult.value.data, ["agents"])
          : null;

      const conversations =
        conversationResult.status === "fulfilled"
          ? getList(conversationResult.value.data, ["conversations"])
          : null;

      const usage =
        usageResult.status === "fulfilled"
          ? getList(usageResult.value.data, ["usage", "records"])
          : null;

      setDashboardData({
        organizations,
        agents,
        conversations,
        usage,
      });

      if (requests.every((result) => result.status === "rejected")) {
        setError(
          "Dashboard data could not be loaded. Please check your connection and try again."
        );
      }

      setLoading(false);
    };

    loadDashboard();

    return () => {
      mounted = false;
    };
  }, []);

  const stats = [
    {
      title: "AI Agents",
      count: dashboardData.agents?.length,
      description: "AI assistants in your workspace",
      icon: "bi-robot",
      path: "/agents",
    },
    {
      title: "Organizations",
      count: dashboardData.organizations?.length,
      description: "Your available workspaces",
      icon: "bi-buildings",
      path: "/organizations",
    },
    {
      title: "Conversations",
      count: dashboardData.conversations?.length,
      description: "Recorded agent conversations",
      icon: "bi-chat-square-text",
      path: "/conversations",
    },
    {
      title: "Usage Records",
      count: dashboardData.usage?.length,
      description: "Available usage records",
      icon: "bi-graph-up-arrow",
      path: "/usage",
    },
  ];

  const quickActions = [
    {
      title: "Create an AI Agent",
      description: "Configure an assistant for your use case.",
      icon: "bi-plus-circle",
      path: "/agents/create",
    },
    {
      title: "Manage Knowledge",
      description: "Add text, website URLs, or documents to an agent.",
      icon: "bi-journal-text",
      path: "/agents",
    },
    {
      title: "View Conversations",
      description: "Review conversations saved by your agents.",
      icon: "bi-chat-left-dots",
      path: "/conversations",
    },
    {
      title: "Review Usage",
      description: "Check the usage records available to your account.",
      icon: "bi-bar-chart",
      path: "/usage",
    },
  ];

  const recentAgents = (dashboardData.agents || []).slice(0, 4);

  const accent = "#00D6A0";
  const muted = "#A1A1AA";
  const text = "#F5F5F6";
  const panel = "#19191C";
  const border = "#303035";

  const iconBoxStyle = {
    width: "44px",
    height: "44px",
    backgroundColor: "rgba(0, 214, 160, 0.12)",
    color: accent,
  };

  const actionButtonStyle = {
    backgroundColor: panel,
    borderColor: border,
    color: text,
    transition: "background-color 0.2s ease, border-color 0.2s ease",
  };

  return (
     <div className="fp-dashboard container-fluid py-4">
      {/* Page heading */}
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
        <div>
          <div
            className="small fw-semibold mb-2"
            style={{ color: accent, letterSpacing: "0.08em" }}
          >
            WORKSPACE OVERVIEW
          </div>

          <h1
            className="h3 fw-bold mb-2"
            style={{ color: text, letterSpacing: "-0.02em" }}
          >
            {user?.first_name
              ? `Welcome back, ${user.first_name}`
              : "Welcome to FlowPilot AI"}
          </h1>

          <p className="mb-0" style={{ color: muted, fontSize: "14px" }}>
            Manage your AI agents, knowledge sources, and conversations.
          </p>
        </div>

        <button
          type="button"
          className="btn rounded-3 px-4 py-2 fw-semibold"
          style={{
            backgroundColor: accent,
            color: "#101012",
            border: `1px solid ${accent}`,
          }}
          onClick={() => navigate("/agents/create")}
        >
          <i className="bi bi-plus-lg me-2" />
          Create AI Agent
        </button>
      </div>

      {error && (
        <div className="alert alert-warning rounded-3" role="alert">
          <i className="bi bi-exclamation-circle me-2" />
          {error}
        </div>
      )}

      {/* Statistics */}
      <div className="row g-3 mb-4">
        {stats.map((stat) => (
          <div className="col-12 col-sm-6 col-xl-3" key={stat.title}>
            <button
              type="button"
              onClick={() => navigate(stat.path)}
              className="card h-100 w-100 text-start rounded-4"
              style={{
                backgroundColor: panel,
                border: `1px solid ${border}`,
                color: text,
                transition: "border-color 0.2s ease, transform 0.2s ease",
              }}
              onMouseEnter={(event) => {
                event.currentTarget.style.borderColor = accent;
              }}
              onMouseLeave={(event) => {
                event.currentTarget.style.borderColor = border;
              }}
            >
              <div className="card-body p-4">
                <div className="d-flex align-items-center justify-content-between mb-4">
                  <div
                    className="rounded-3 d-flex align-items-center justify-content-center"
                    style={iconBoxStyle}
                  >
                    <i className={`bi ${stat.icon} fs-4`} />
                  </div>

                  <i
                    className="bi bi-arrow-up-right"
                    style={{ color: muted }}
                  />
                </div>

                <div
                  className="fw-bold mb-2"
                  style={{
                    color: text,
                    fontSize: "30px",
                    lineHeight: 1.2,
                  }}
                >
                  {loading
                    ? "..."
                    : stat.count === undefined
                      ? "—"
                      : stat.count}
                </div>

                <div
                  className="fw-semibold mb-1"
                  style={{ color: text }}
                >
                  {stat.title}
                </div>

                <p className="small mb-0" style={{ color: muted }}>
                  {stat.description}
                </p>
              </div>
            </button>
          </div>
        ))}
      </div>

      <div className="row g-4">
        {/* Quick actions */}
        <div className="col-12 col-xl-7">
          <section
            className="card rounded-4 h-100"
            style={{
              backgroundColor: panel,
              border: `1px solid ${border}`,
              color: text,
            }}
          >
            <div className="card-body p-4">
              <div className="mb-4">
                <h2
                  className="h5 fw-bold mb-2"
                  style={{ color: text }}
                >
                  Workspace Actions
                </h2>

                <p className="small mb-0" style={{ color: muted }}>
                  Access the main tools for building and managing your AI
                  assistants.
                </p>
              </div>

              <div className="row g-3">
                {quickActions.map((action) => (
                  <div className="col-12 col-md-6" key={action.title}>
                    <button
                      type="button"
                      onClick={() => navigate(action.path)}
                      className="btn w-100 text-start rounded-3 p-3 h-100"
                      style={actionButtonStyle}
                      onMouseEnter={(event) => {
                        event.currentTarget.style.backgroundColor = "#222226";
                        event.currentTarget.style.borderColor = accent;
                      }}
                      onMouseLeave={(event) => {
                        event.currentTarget.style.backgroundColor = panel;
                        event.currentTarget.style.borderColor = border;
                      }}
                    >
                      <div className="d-flex gap-3 align-items-start">
                        <div
                          className="rounded-3 d-flex align-items-center justify-content-center flex-shrink-0"
                          style={iconBoxStyle}
                        >
                          <i className={`bi ${action.icon} fs-5`} />
                        </div>

                        <div>
                          <div
                            className="fw-semibold mb-1"
                            style={{ color: text, fontSize: "14px" }}
                          >
                            {action.title}
                          </div>

                          <p
                            className="small mb-0"
                            style={{ color: muted, lineHeight: 1.6 }}
                          >
                            {action.description}
                          </p>
                        </div>
                      </div>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </div>

        {/* Recent agents */}
        <div className="col-12 col-xl-5">
          <section
            className="card rounded-4 h-100"
            style={{
              backgroundColor: panel,
              border: `1px solid ${border}`,
              color: text,
            }}
          >
            <div className="card-body p-4">
              <div className="d-flex align-items-center justify-content-between gap-2 mb-4">
                <div>
                  <h2
                    className="h5 fw-bold mb-1"
                    style={{ color: text }}
                  >
                    Your AI Agents
                  </h2>

                  <p className="small mb-0" style={{ color: muted }}>
                    Recently available agents
                  </p>
                </div>

                <button
                  type="button"
                  className="btn btn-sm rounded-3"
                  style={{
                    color: accent,
                    backgroundColor: "transparent",
                    border: `1px solid ${border}`,
                  }}
                  onClick={() => navigate("/agents")}
                >
                  View all
                </button>
              </div>

              {loading ? (
                <div className="text-center py-4">
                  <div
                    className="spinner-border spinner-border-sm"
                    style={{ color: accent }}
                    role="status"
                    aria-label="Loading"
                  />
                  <p className="small mt-2 mb-0" style={{ color: muted }}>
                    Loading agents...
                  </p>
                </div>
              ) : dashboardData.agents === null ? (
                <p className="small mb-0" style={{ color: muted }}>
                  Agent information is currently unavailable.
                </p>
              ) : recentAgents.length === 0 ? (
                <div className="text-center py-4">
                  <i
                    className="bi bi-robot"
                    style={{ fontSize: "36px", color: accent }}
                  />

                  <p className="fw-semibold mt-3 mb-1" style={{ color: text }}>
                    No agents yet
                  </p>

                  <p className="small mb-3" style={{ color: muted }}>
                    Create your first AI agent to get started.
                  </p>

                  <button
                    type="button"
                    className="btn btn-sm rounded-3 fw-semibold"
                    style={{
                      backgroundColor: accent,
                      color: "#101012",
                      borderColor: accent,
                    }}
                    onClick={() => navigate("/agents/create")}
                  >
                    Create Agent
                  </button>
                </div>
              ) : (
                <div className="d-flex flex-column gap-2">
                  {recentAgents.map((agent) => (
                    <div
                      key={agent.id}
                      className="d-flex align-items-center gap-3 rounded-3 p-3"
                      style={{
                        backgroundColor: "#141416",
                        border: `1px solid ${border}`,
                      }}
                    >
                      <div
                        className="rounded-3 d-flex align-items-center justify-content-center flex-shrink-0"
                        style={iconBoxStyle}
                      >
                        <i className="bi bi-robot fs-5" />
                      </div>

                      <div className="flex-grow-1 min-w-0">
                        <div
                          className="fw-semibold text-truncate"
                          style={{ color: text, fontSize: "13px" }}
                        >
                          {agent.name || `Agent ${agent.id}`}
                        </div>

                        <div
                          className="small text-truncate"
                          style={{ color: muted }}
                        >
                          {agent.ai_model || "AI assistant"}
                        </div>
                      </div>

                      <button
                        type="button"
                        className="btn btn-sm rounded-3 flex-shrink-0"
                        style={{
                          color: accent,
                          backgroundColor: "transparent",
                          border: `1px solid ${accent}`,
                        }}
                        onClick={() => navigate(`/agents/${agent.id}/chat`)}
                      >
                        Open
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>
      </div>

      {/* Helpful tip */}
      <div
        className="d-flex align-items-start gap-3 rounded-4 p-3 p-md-4 mt-4"
        style={{
          backgroundColor: "rgba(0, 214, 160, 0.08)",
          border: "1px solid rgba(0, 214, 160, 0.25)",
        }}
      >
        <i
          className="bi bi-lightbulb fs-4 flex-shrink-0"
          style={{ color: accent }}
        />

        <div>
          <div className="fw-semibold mb-1" style={{ color: text }}>
            Build a more useful AI assistant
          </div>

          <p
            className="small mb-0"
            style={{ color: muted, lineHeight: 1.7 }}
          >
            Create an agent, add relevant knowledge, and test its responses
            using the chat interface.
          </p>
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
