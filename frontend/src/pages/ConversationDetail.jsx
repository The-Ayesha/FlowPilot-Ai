import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../api/axios";

function ConversationDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [conversation, setConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const getReadableError = (err) => {
    const data = err.response?.data;

    if (data) {
      if (typeof data === "string") return data;
      if (data.detail) return data.detail;

      const errorMessages = Object.values(data)
        .flat()
        .filter((item) => typeof item === "string");

      if (errorMessages.length > 0) {
        return errorMessages.join(" ");
      }

      return "Unable to load conversation details. Please try again.";
    }

    if (err.request) {
      return "Unable to connect to the server. Please try again.";
    }

    return "Something went wrong. Please try again.";
  };

  useEffect(() => {
    const fetchConversation = async () => {
      try {
        const [conversationResponse, messagesResponse] =
          await Promise.all([
            api.get(`/conversations/${id}/`),
            api.get(`/conversations/${id}/messages/`),
          ]);

        setConversation(conversationResponse.data);

        const data = Array.isArray(messagesResponse.data)
          ? messagesResponse.data
          : messagesResponse.data?.results || [];

        setMessages(data);
      } catch (err) {
        console.error("Conversation Detail Error:", err);
        setError(getReadableError(err));
      } finally {
        setLoading(false);
      }
    };

    fetchConversation();
  }, [id]);

  const formatDate = (value) => {
    if (!value) return "";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return value;
    }

    return date.toLocaleString();
  };

  const getAgentName = (agent) => {
    if (!agent) return null;

    return typeof agent === "object"
      ? agent.name || agent.id
      : agent;
  };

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
    padding: "9px 16px",
    fontWeight: 500,
    whiteSpace: "nowrap",
  };

  if (loading) {
    return (
      <div className="fp-dashboard container-fluid py-4">
        <div
          className="fp-panel rounded-3 p-4 d-flex align-items-center gap-3"
          style={panelStyle}
        >
          <div
            className="spinner-border spinner-border-sm"
            role="status"
            aria-label="Loading conversation"
            style={{ color: "#00D6A0" }}
          />

          <span className="fp-muted">
            Loading conversation...
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="fp-dashboard container-fluid py-4">
      {/* Page Header */}
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
        <div>
          <div
            className="small fw-semibold text-uppercase mb-2"
            style={{ color: "#00D6A0", letterSpacing: "1.5px" }}
          >
            AI WORKSPACE
          </div>

          <h1 className="h2 fw-bold mb-2 text-white">
            Conversation Details
          </h1>

          <p className="fp-muted mb-0">
            Review conversation information and message history.
          </p>
        </div>

        <div className="d-flex flex-wrap align-items-center gap-2">
          <div
            className="d-flex align-items-center gap-3 px-3"
            style={{
              ...panelStyle,
              height: "68px",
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
                Total Messages
              </div>

              <div className="fs-4 fw-bold text-white">
                {messages.length}
              </div>
            </div>
          </div>

          <button
            type="button"
            className="btn"
            onClick={() => navigate("/conversations")}
            style={{
              ...secondaryButtonStyle,
              height: "68px",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <i className="bi bi-arrow-left me-2" />
            Back to Conversations
          </button>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div
          className="alert alert-danger rounded-3 d-flex align-items-start gap-2 mb-4"
          role="alert"
        >
          <i className="bi bi-exclamation-circle-fill mt-1" />
          <div>{error}</div>
        </div>
      )}

      {/* Conversation Overview */}
      {conversation && !error && (
        <section className="fp-panel rounded-3 p-3 p-md-4 mb-4">
          <div className="d-flex align-items-center gap-3 mb-4">
            <div
              className="d-flex align-items-center justify-content-center rounded-3 flex-shrink-0"
              style={{
                width: "50px",
                height: "50px",
                backgroundColor: "rgba(0,214,160,0.10)",
                color: "#00D6A0",
                fontSize: "23px",
              }}
            >
              <i className="bi bi-chat-square-text" />
            </div>

            <div>
              <h2 className="h5 fw-bold mb-1 text-white">
                Conversation {conversation.id}
              </h2>

              <p className="small fp-muted mb-0">
                Conversation overview
              </p>
            </div>
          </div>

          <div className="row g-3">
            <div className="col-12 col-md-6">
              <div
                className="rounded-3 p-3 h-100"
                style={{
                  backgroundColor: "#101012",
                  border: "1px solid #303035",
                }}
              >
                <div className="small fp-muted mb-2">
                  Conversation ID
                </div>

                <div className="fw-semibold text-white text-break">
                  {conversation.id}
                </div>
              </div>
            </div>

            {conversation.agent && (
              <div className="col-12 col-md-6">
                <div
                  className="rounded-3 p-3 h-100"
                  style={{
                    backgroundColor: "#101012",
                    border: "1px solid #303035",
                  }}
                >
                  <div className="small fp-muted mb-2">
                    <i className="bi bi-robot me-2" />
                    AI Agent
                  </div>

                  <div className="fw-semibold text-white text-break">
                    {getAgentName(conversation.agent)}
                  </div>
                </div>
              </div>
            )}

            {conversation.created_at && (
              <div className="col-12 col-md-6">
                <div
                  className="rounded-3 p-3 h-100"
                  style={{
                    backgroundColor: "#101012",
                    border: "1px solid #303035",
                  }}
                >
                  <div className="small fp-muted mb-2">
                    <i className="bi bi-calendar-plus me-2" />
                    Created
                  </div>

                  <div className="fw-medium text-white text-break">
                    {formatDate(conversation.created_at)}
                  </div>
                </div>
              </div>
            )}

            {conversation.updated_at && (
              <div className="col-12 col-md-6">
                <div
                  className="rounded-3 p-3 h-100"
                  style={{
                    backgroundColor: "#101012",
                    border: "1px solid #303035",
                  }}
                >
                  <div className="small fp-muted mb-2">
                    <i className="bi bi-clock-history me-2" />
                    Last Updated
                  </div>

                  <div className="fw-medium text-white text-break">
                    {formatDate(conversation.updated_at)}
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Message History */}
      {!error && (
        <section>
          <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
            <div>
              <h2 className="h5 fw-bold mb-1 text-white">
                Message History
              </h2>

              <p className="small fp-muted mb-0">
                Messages recorded for this conversation.
              </p>
            </div>

            <span
              className="badge rounded-pill px-3 py-2"
              style={{
                backgroundColor: "rgba(0,214,160,0.10)",
                color: "#00D6A0",
                border: "1px solid rgba(0,214,160,0.22)",
              }}
            >
              {messages.length} messages
            </span>
          </div>

          {/* Empty State */}
          {messages.length === 0 ? (
            <div className="fp-panel rounded-3 p-4 p-md-5 text-center">
              <div
                className="d-flex align-items-center justify-content-center rounded-circle mx-auto mb-3"
                style={{
                  width: "76px",
                  height: "76px",
                  backgroundColor: "rgba(0,214,160,0.10)",
                  color: "#00D6A0",
                  fontSize: "30px",
                }}
              >
                <i className="bi bi-chat-dots" />
              </div>

              <h3 className="h5 fw-bold text-white">
                No Messages Found
              </h3>

              <p className="fp-muted mb-0 mx-auto">
                No messages are currently available for this conversation.
              </p>
            </div>
          ) : (
            <div className="d-flex flex-column gap-3">
              {messages.map((message) => (
                <div
                  className="fp-panel rounded-3 p-3 p-md-4"
                  key={message.id}
                >
                  <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-3">
                    <div className="d-flex align-items-center gap-3">
                      <div
                        className="d-flex align-items-center justify-content-center rounded-3 flex-shrink-0"
                        style={{
                          width: "42px",
                          height: "42px",
                          backgroundColor: "rgba(0,214,160,0.10)",
                          color: "#00D6A0",
                          fontSize: "20px",
                        }}
                      >
                        <i className="bi bi-chat-left-text" />
                      </div>

                      <div>
                        <h3 className="h6 fw-bold mb-1 text-white">
                          Message {message.id}
                        </h3>

                        <div className="small fp-muted">
                          ID: {message.id}
                        </div>
                      </div>
                    </div>

                    {message.role && (
                      <span
                        className="badge rounded-pill px-3 py-2"
                        style={{
                          backgroundColor: "rgba(0,214,160,0.10)",
                          color: "#00D6A0",
                          border: "1px solid rgba(0,214,160,0.22)",
                        }}
                      >
                        {message.role}
                      </span>
                    )}
                  </div>

                  {message.content && (
                    <div
                      className="rounded-3 p-3 text-break"
                      style={{
                        backgroundColor: "#101012",
                        border: "1px solid #303035",
                        color: "#E5E7EB",
                        lineHeight: 1.7,
                        whiteSpace: "pre-wrap",
                      }}
                    >
                      {message.content}
                    </div>
                  )}

                  {message.created_at && (
                    <div className="d-flex align-items-center gap-2 fp-muted small mt-3">
                      <i className="bi bi-clock" />
                      {formatDate(message.created_at)}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}

export default ConversationDetail;
