import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";

function Conversations() {
  const navigate = useNavigate();

  const [conversations, setConversations] = useState([]);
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

      return "Unable to load conversations. Please try again.";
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

  const getAgentName = (agent) => {
    if (!agent) return "Not assigned";

    if (typeof agent === "object") {
      return agent.name || agent.id || "Not assigned";
    }

    return agent;
  };

  useEffect(() => {
    const fetchConversations = async () => {
      try {
        const response = await api.get("/conversations/");

        const data = Array.isArray(response.data)
          ? response.data
          : response.data?.results || [];

        setConversations(data);
      } catch (err) {
        console.error("Conversations Error:", err);
        setError(getReadableError(err));
      } finally {
        setLoading(false);
      }
    };

    fetchConversations();
  }, []);

  const panelStyle = {
    backgroundColor: "#19191c",
    border: "1px solid #303035",
    borderRadius: "12px",
  };

  const secondaryButtonStyle = {
    backgroundColor: "#303035",
    color: "#FFFFFF",
    border: "1px solid #48484F",
    borderRadius: "8px",
    padding: "0 16px",
    fontWeight: 500,
    whiteSpace: "nowrap",
    height: "68px",
    boxSizing: "border-box",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
  };

  const primaryButtonStyle = {
    backgroundColor: "#00D6A0",
    color: "#101012",
    border: "1px solid #00D6A0",
    borderRadius: "8px",
    padding: "10px 16px",
    fontWeight: 600,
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

          <h1 className="h2 fw-bold mb-2 text-white">
            Conversations
          </h1>

          <p className="fp-muted mb-0">
            View conversation history from your AI agents.
          </p>
        </div>

        <div className="d-flex flex-wrap align-items-center gap-2">
          {/* Total Conversations */}
          <div
            className="d-flex align-items-center gap-3 px-3"
            style={{
              ...panelStyle,
              height: "68px",
              minHeight: "68px",
              boxSizing: "border-box",
            }}
          >
            <div
              className="d-flex align-items-center justify-content-center rounded-3 flex-shrink-0"
              style={{
                width: "44px",
                height: "44px",
                backgroundColor: "rgba(0,214,160,0.12)",
                color: "#00D6A0",
              }}
            >
              <i className="bi bi-chat-square-text fs-4" />
            </div>

            <div>
              <div className="small fp-muted">
                Total Conversations
              </div>

              <div className="fs-4 fw-bold text-white">
                {loading ? "—" : conversations.length}
              </div>
            </div>
          </div>

          {/* Back to Dashboard */}
          <button
            type="button"
            className="btn"
            onClick={() => navigate("/dashboard")}
            style={secondaryButtonStyle}
          >
            <i className="bi bi-arrow-left me-2" />
            Back to Dashboard
          </button>
        </div>
      </div>

      {/* Introduction Banner */}
      <div
        className="rounded-3 p-3 p-md-4 mb-4"
        style={{
          background:
            "linear-gradient(120deg, rgba(0,214,160,0.10), #19191c 75%)",
          border: "1px solid #303035",
        }}
      >
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-3">
          <div>
            <span
              className="badge rounded-pill mb-3 px-3 py-2"
              style={{
                backgroundColor: "rgba(0,214,160,0.12)",
                color: "#00D6A0",
                border: "1px solid rgba(0,214,160,0.25)",
              }}
            >
              <i className="bi bi-clock-history me-2" />
              Conversation History
            </span>

            <h2 className="h4 fw-bold mb-2 text-white">
              Keep track of your AI interactions
            </h2>

            <p className="fp-muted mb-0">
              Open a conversation to review its details and messages.
              Your available conversation records will appear below.
            </p>
          </div>

          <div
            className="d-none d-md-flex align-items-center justify-content-center rounded-3 flex-shrink-0"
            style={{
              width: "76px",
              height: "76px",
              backgroundColor: "rgba(0,214,160,0.08)",
              color: "#00D6A0",
            }}
          >
            <i className="bi bi-chat-dots" style={{ fontSize: "42px" }} />
          </div>
        </div>
      </div>

      {/* Loading */}
      {loading && (
        <div className="fp-panel rounded-3 p-5 text-center">
          <div
            className="spinner-border mb-3"
            role="status"
            aria-label="Loading conversations"
            style={{ color: "#00D6A0" }}
          />

          <p className="fp-muted mb-0">
            Loading conversations...
          </p>
        </div>
      )}

      {/* Error */}
      {!loading && error && (
        <div
          className="alert alert-danger rounded-3 d-flex align-items-start gap-2 mb-4"
          role="alert"
        >
          <i className="bi bi-exclamation-circle-fill fs-5" />
          <div>{error}</div>
        </div>
      )}

      {/* Empty State */}
      {!loading && !error && conversations.length === 0 && (
        <div className="fp-panel rounded-3 p-4 p-md-5 text-center">
          <div
            className="d-flex align-items-center justify-content-center rounded-circle mx-auto mb-3"
            style={{
              width: "76px",
              height: "76px",
              backgroundColor: "rgba(0,214,160,0.10)",
              color: "#00D6A0",
            }}
          >
            <i className="bi bi-chat-square-text fs-1" />
          </div>

          <h2 className="h5 fw-bold mb-2 text-white">
            No conversations found
          </h2>

          <p className="fp-muted mb-0 mx-auto">
            Your conversations will appear here when records are available.
          </p>
        </div>
      )}

      {/* Conversation List */}
      {!loading && !error && conversations.length > 0 && (
        <>
          <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
            <h2 className="h5 fw-bold mb-0 text-white">
              All Conversations
            </h2>

            <span className="small fp-muted">
              {conversations.length} record
              {conversations.length !== 1 ? "s" : ""}
            </span>
          </div>

          <div className="row g-3">
            {conversations.map((conversation) => (
              <div
                className="col-12 col-md-6 col-xl-4"
                key={conversation.id}
              >
                <div
                  className="fp-panel h-100 d-flex flex-column p-3 p-md-4"
                  style={{
                    transition: "border-color 0.2s ease",
                  }}
                >
                  <div className="d-flex align-items-start justify-content-between gap-2 mb-4">
                    <div className="d-flex align-items-center gap-3">
                      <div
                        className="d-flex align-items-center justify-content-center rounded-3 flex-shrink-0"
                        style={{
                          width: "46px",
                          height: "46px",
                          backgroundColor: "rgba(0,214,160,0.10)",
                          color: "#00D6A0",
                        }}
                      >
                        <i className="bi bi-chat-square-text fs-4" />
                      </div>

                      <div>
                        <h3 className="h6 fw-bold mb-1 text-white">
                          Conversation #{conversation.id}
                        </h3>

                        <span className="small fp-muted">
                          ID: {conversation.id}
                        </span>
                      </div>
                    </div>

                    <span
                      className="badge rounded-pill px-2 py-2"
                      style={{
                        backgroundColor: "rgba(0,214,160,0.10)",
                        color: "#00D6A0",
                        border: "1px solid rgba(0,214,160,0.22)",
                      }}
                    >
                      <i className="bi bi-chat-dots me-1" />
                      Chat
                    </span>
                  </div>

                  <div
                    className="rounded-3 p-3 mb-3"
                    style={{
                      backgroundColor: "#101012",
                      border: "1px solid #303035",
                    }}
                  >
                    <div className="small fp-muted mb-1">
                      <i className="bi bi-robot me-2" />
                      AI Agent
                    </div>

                    <div className="fw-semibold text-white text-break">
                      {getAgentName(conversation.agent)}
                    </div>
                  </div>

                  <div className="mb-3">
                    <div className="small fp-muted mb-1">
                      <i className="bi bi-calendar3 me-2" />
                      Created
                    </div>

                    <div className="small text-white text-break">
                      {formatDate(conversation.created_at)}
                    </div>
                  </div>

                  <div className="mb-4">
                    <div className="small fp-muted mb-1">
                      <i className="bi bi-arrow-repeat me-2" />
                      Last Updated
                    </div>

                    <div className="small text-white text-break">
                      {formatDate(conversation.updated_at)}
                    </div>
                  </div>

                  <div className="mt-auto">
                    <button
                      className="btn w-100"
                      type="button"
                      onClick={() =>
                        navigate(`/conversations/${conversation.id}`)
                      }
                      style={primaryButtonStyle}
                    >
                      View Conversation
                      <i className="bi bi-arrow-right ms-2" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export default Conversations;