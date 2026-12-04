import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../api/axios";

function Chat() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const getReadableError = (err) => {
    const data = err.response?.data;

    if (data) {
      if (typeof data === "string") return data;
      if (data.detail) return data.detail;

      const errors = Object.values(data)
        .flat()
        .filter((item) => typeof item === "string");

      if (errors.length > 0) {
        return errors.join(" ");
      }

      return "Unable to send your message. Please try again.";
    }

    if (err.request) {
      return "Unable to connect to the server. Please try again.";
    }

    return "Something went wrong. Please try again.";
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const userMessage = message.trim();

    if (!userMessage || loading) {
      return;
    }

    setMessages((previous) => [
      ...previous,
      {
        role: "user",
        content: userMessage,
      },
    ]);

    setMessage("");
    setError("");
    setLoading(true);

    try {
      const response = await api.post(`/agents/${id}/chat/`, {
        message: userMessage,
      });

      setMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          content:
            response.data.message ||
            response.data.answer ||
            response.data.response ||
            "No response received.",
        },
      ]);
    } catch (err) {
      console.error("Chat Error:", err);
      setError(getReadableError(err));
    } finally {
      setLoading(false);
    }
  };

  const panelStyle = {
    backgroundColor: "#19191c",
    border: "1px solid #303035",
    borderRadius: "12px",
  };

  const inputStyle = {
    backgroundColor: "#101012",
    color: "#FFFFFF",
    border: "1px solid #303035",
    borderRadius: "8px",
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

  const primaryButtonStyle = {
    backgroundColor: "#00D6A0",
    color: "#101012",
    border: "1px solid #00D6A0",
    borderRadius: "8px",
    padding: "10px 18px",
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
            Agent Chat
          </h1>

          <p className="fp-muted mb-0">
            Test your AI agent by sending a message.
          </p>
        </div>

        <div className="d-flex flex-wrap align-items-center gap-2">
          {/* Agent ID */}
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
              <i className="bi bi-robot fs-4" />
            </div>

            <div>
              <div className="small fp-muted">
                Agent ID
              </div>

              <div className="fs-5 fw-bold text-white">
                #{id}
              </div>
            </div>
          </div>

          {/* Back to Agents */}
          <button
            className="btn"
            type="button"
            onClick={() => navigate("/agents")}
            style={{
              ...secondaryButtonStyle,
              height: "68px",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <i className="bi bi-arrow-left me-2" />
            Back to Agents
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
        <div className="d-flex align-items-center gap-3">
          <div
            className="d-none d-sm-flex align-items-center justify-content-center rounded-3 flex-shrink-0"
            style={{
              width: "54px",
              height: "54px",
              backgroundColor: "rgba(0,214,160,0.12)",
              color: "#00D6A0",
            }}
          >
            <i className="bi bi-chat-dots fs-3" />
          </div>

          <div>
            <h2 className="h5 fw-bold mb-2 text-white">
              Test your AI assistant
            </h2>

            <p className="fp-muted mb-0">
              Send a question and review the response from your configured
              AI agent. Responses depend on your agent instructions and
              available knowledge.
            </p>
          </div>
        </div>
      </div>

      {/* Chat Window */}
      <div
        className="rounded-3 overflow-hidden mb-3"
        style={panelStyle}
      >
        {/* Chat Header */}
        <div
          className="d-flex align-items-center justify-content-between gap-3 p-3 p-md-4"
          style={{
            backgroundColor: "#19191c",
            borderBottom: "1px solid #303035",
          }}
        >
          <div className="d-flex align-items-center gap-3">
            <div
              className="d-flex align-items-center justify-content-center rounded-circle flex-shrink-0"
              style={{
                width: "46px",
                height: "46px",
                backgroundColor: "rgba(0,214,160,0.12)",
                color: "#00D6A0",
              }}
            >
              <i className="bi bi-robot fs-4" />
            </div>

            <div>
              <h2 className="h6 fw-bold mb-1 text-white">
                AI Agent
              </h2>

              <div className="small fp-muted">
                <span
                  className="d-inline-block rounded-circle me-2"
                  style={{
                    width: "7px",
                    height: "7px",
                    backgroundColor: loading ? "#FBBF24" : "#00D6A0",
                  }}
                />
                {loading ? "Generating response..." : "Ready to chat"}
              </div>
            </div>
          </div>

          <span
            className="badge rounded-pill px-3 py-2"
            style={{
              backgroundColor: "rgba(0,214,160,0.10)",
              color: "#00D6A0",
              border: "1px solid rgba(0,214,160,0.22)",
            }}
          >
            Test Chat
          </span>
        </div>

        {/* Messages */}
        <div
          className="p-3 p-md-4"
          aria-live="polite"
          style={{
            minHeight: "340px",
            maxHeight: "520px",
            overflowY: "auto",
            backgroundColor: "#101012",
          }}
        >
          {messages.length === 0 && !loading && (
            <div className="text-center py-5 px-3">
              <div
                className="d-flex align-items-center justify-content-center rounded-circle mx-auto mb-3"
                style={{
                  width: "82px",
                  height: "82px",
                  backgroundColor: "rgba(0,214,160,0.10)",
                  color: "#00D6A0",
                }}
              >
                <i className="bi bi-chat-square-text fs-1" />
              </div>

              <h3 className="h5 fw-bold mb-2 text-white">
                Start a conversation
              </h3>

              <p className="fp-muted mb-0 mx-auto">
                Type your question below to see how your AI agent responds.
              </p>
            </div>
          )}

          <div className="d-flex flex-column gap-4">
            {messages.map((item, index) => {
              const isUser = item.role === "user";

              return (
                <div
                  key={index}
                  className={`d-flex align-items-end gap-2 ${
                    isUser
                      ? "justify-content-end"
                      : "justify-content-start"
                  }`}
                >
                  {!isUser && (
                    <div
                      className="d-flex align-items-center justify-content-center rounded-circle flex-shrink-0"
                      style={{
                        width: "36px",
                        height: "36px",
                        backgroundColor: "rgba(0,214,160,0.12)",
                        color: "#00D6A0",
                      }}
                    >
                      <i className="bi bi-robot" />
                    </div>
                  )}

                  <div
                    className="p-3 rounded-3"
                    style={{
                      maxWidth: "min(85%, 680px)",
                      whiteSpace: "pre-wrap",
                      overflowWrap: "anywhere",
                      backgroundColor: isUser ? "#00D6A0" : "#19191c",
                      color: isUser ? "#101012" : "#E5E7EB",
                      border: isUser ? "1px solid #00D6A0" : "1px solid #303035",
                      borderBottomRightRadius: isUser ? "6px" : undefined,
                      borderBottomLeftRadius: !isUser ? "6px" : undefined,
                    }}
                  >
                    <div
                      className="small fw-semibold mb-2"
                      style={{
                        color: isUser ? "#101012" : "#00D6A0",
                      }}
                    >
                      {isUser ? "You" : "AI Agent"}
                    </div>

                    <div>{item.content}</div>
                  </div>

                  {isUser && (
                    <div
                      className="d-flex align-items-center justify-content-center rounded-circle flex-shrink-0"
                      style={{
                        width: "36px",
                        height: "36px",
                        backgroundColor: "rgba(0,214,160,0.12)",
                        color: "#00D6A0",
                      }}
                    >
                      <i className="bi bi-person" />
                    </div>
                  )}
                </div>
              );
            })}

            {loading && (
              <div className="d-flex align-items-end gap-2">
                <div
                  className="d-flex align-items-center justify-content-center rounded-circle flex-shrink-0"
                  style={{
                    width: "36px",
                    height: "36px",
                    backgroundColor: "rgba(0,214,160,0.12)",
                    color: "#00D6A0",
                  }}
                >
                  <i className="bi bi-robot" />
                </div>

                <div
                  className="rounded-3 p-3"
                  style={{
                    backgroundColor: "#19191c",
                    border: "1px solid #303035",
                  }}
                >
                  <div className="d-flex align-items-center gap-2">
                    <span
                      className="spinner-border spinner-border-sm"
                      role="status"
                      aria-label="AI is thinking"
                      style={{ color: "#00D6A0" }}
                    />

                    <span className="small fp-muted">
                      AI is thinking...
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div
          className="alert alert-danger rounded-3 d-flex align-items-start gap-2"
          role="alert"
        >
          <i className="bi bi-exclamation-circle-fill fs-5" />
          <div>{error}</div>
        </div>
      )}

      {/* Message Composer */}
      <div className="fp-panel rounded-3">
        <form onSubmit={handleSubmit}>
          <div className="p-3 p-md-4">
            <label
              htmlFor="chatMessage"
              className="form-label fw-semibold mb-2 text-white"
            >
              Your Message
            </label>

            <textarea
              id="chatMessage"
              className="form-control"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={3}
              placeholder="Ask your AI agent a question..."
              disabled={loading}
              required
              style={{
                ...inputStyle,
                resize: "vertical",
                boxShadow: "none",
              }}
            />

            <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mt-3">
              <span className="small fp-muted">
                <i className="bi bi-info-circle me-2" />
                Press Send to submit your message.
              </span>

              <button
                className="btn"
                type="submit"
                disabled={loading || !message.trim()}
                style={{
                  ...primaryButtonStyle,
                  opacity: loading || !message.trim() ? 0.65 : 1,
                  cursor: loading || !message.trim() ? "not-allowed" : "pointer",
                }}
              >
                {loading ? (
                  <>
                    <span
                      className="spinner-border spinner-border-sm me-2"
                      role="status"
                      aria-hidden="true"
                    />
                    Sending...
                  </>
                ) : (
                  <>
                    <i className="bi bi-send me-2" />
                    Send Message
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

export default Chat;
