
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../api/axios";

function KnowledgeBase() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [knowledge, setKnowledge] = useState([]);
  const [sources, setSources] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [canManageKnowledge, setCanManageKnowledge] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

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

  const primaryButtonStyle = {
    backgroundColor: "#00D6A0",
    color: "#101012",
    border: "1px solid #00D6A0",
    borderRadius: "8px",
    padding: "9px 16px",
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

  const accentIconStyle = {
    width: 44,
    height: 44,
    borderRadius: "10px",
    backgroundColor: "rgba(0, 214, 160, 0.12)",
    color: "#00D6A0",
    fontSize: 20,
    flexShrink: 0,
  };

  const sectionTitleStyle = {
    color: "#FFFFFF",
    fontSize: "1.15rem",
    fontWeight: 700,
  };

  const mutedTextStyle = {
    color: "#A1A1AA",
  };

  useEffect(() => {
    const fetchKnowledge = async () => {
      try {
        setError("");

        // Check current user's organization role for this agent.
        // If role cannot be verified, management buttons stay hidden.
        try {
          const [agentResponse, organizationsResponse] = await Promise.all([
            api.get(`/agents/${id}/`),
            api.get("/organizations/"),
          ]);

          const agent = agentResponse.data;
          const organizationId =
            typeof agent.organization === "object"
              ? agent.organization?.id
              : agent.organization;

          const organizations = Array.isArray(organizationsResponse.data)
            ? organizationsResponse.data
            : organizationsResponse.data?.results || [];

          const organization = organizations.find(
            (item) => Number(item.id) === Number(organizationId)
          );

          const role = String(organization?.user_role || "").toLowerCase();

          setCanManageKnowledge(
            role === "owner" || role === "admin"
          );
        } catch (permissionError) {
          console.error("Knowledge Base Permission Error:", permissionError);
          setCanManageKnowledge(false);
        }

        const knowledgeResponse = await api.get(
          `/agents/${id}/knowledge/`
        );

        const knowledgeData = Array.isArray(knowledgeResponse.data)
          ? knowledgeResponse.data
          : knowledgeResponse.data?.results || [];

        setKnowledge(knowledgeData);

        const knowledgeBaseIds = knowledgeData.map((item) => item.id);

        const sourcesResponse = await api.get("/knowledge/sources/");

        const allSources = Array.isArray(sourcesResponse.data)
          ? sourcesResponse.data
          : sourcesResponse.data?.results || [];

        const agentSources = allSources.filter((source) =>
          knowledgeBaseIds.includes(source.knowledge_base)
        );

        setSources(agentSources);

        const documentsResponse = await api.get("/documents/");

        const allDocuments = Array.isArray(documentsResponse.data)
          ? documentsResponse.data
          : documentsResponse.data?.results || [];

        const agentDocuments = allDocuments.filter((document) =>
          knowledgeBaseIds.includes(document.knowledge_base)
        );

        setDocuments(agentDocuments);
      } catch (err) {
        console.error("Knowledge Base Error:", err);

        setError(
          err.response?.data?.detail ||
            err.response?.data?.message ||
            (err.response
              ? `Unable to load knowledge base. Error ${err.response.status}.`
              : "Unable to connect to the server. Please try again.")
        );
      } finally {
        setLoading(false);
      }
    };

    fetchKnowledge();
  }, [id]);

  const badgeStyle = (status) => {
    const value = String(status || "").toLowerCase();

    if (
      ["completed", "processed", "ready", "active", "success"].includes(
        value
      )
    ) {
      return {
        backgroundColor: "rgba(0, 214, 160, 0.12)",
        color: "#00D6A0",
        border: "1px solid rgba(0, 214, 160, 0.25)",
      };
    }

    if (["failed", "error", "rejected"].includes(value)) {
      return {
        backgroundColor: "rgba(248, 113, 113, 0.12)",
        color: "#F87171",
        border: "1px solid rgba(248, 113, 113, 0.25)",
      };
    }

    if (
      ["processing", "pending", "queued", "uploaded"].includes(value)
    ) {
      return {
        backgroundColor: "rgba(251, 191, 36, 0.12)",
        color: "#FBBF24",
        border: "1px solid rgba(251, 191, 36, 0.25)",
      };
    }

    return {
      backgroundColor: "#303035",
      color: "#D4D4D8",
      border: "1px solid #48484F",
    };
  };

  const SectionHeader = ({ icon, title, count }) => (
    <div className="d-flex align-items-center justify-content-between flex-wrap gap-3 mb-3">
      <div className="d-flex align-items-center gap-3">
        <div
          className="d-flex align-items-center justify-content-center"
          style={accentIconStyle}
        >
          <i className={`bi ${icon}`} />
        </div>

        <div>
          <h2 className="mb-1" style={sectionTitleStyle}>
            {title}
          </h2>
          <p className="small mb-0" style={mutedTextStyle}>
            Manage and review your agent's data
          </p>
        </div>
      </div>

      <span
        className="badge rounded-pill px-3 py-2"
        style={{
          backgroundColor: "rgba(0, 214, 160, 0.12)",
          color: "#00D6A0",
          border: "1px solid rgba(0, 214, 160, 0.25)",
          fontSize: 12,
        }}
      >
        {count} {count === 1 ? "item" : "items"}
      </span>
    </div>
  );

  const EmptyState = ({
    icon,
    title,
    description,
    children,
  }) => (
    <div className="text-center p-4 p-md-5" style={panelStyle}>
      <div
        className="d-flex align-items-center justify-content-center mx-auto mb-3"
        style={{
          ...accentIconStyle,
          width: 60,
          height: 60,
          fontSize: 26,
        }}
      >
        <i className={`bi ${icon}`} />
      </div>

      <h5 className="fw-bold mb-2" style={{ color: "#FFFFFF" }}>
        {title}
      </h5>

      <p className="small mb-3" style={mutedTextStyle}>
        {description}
      </p>

      {children}
    </div>
  );

  return (
    <div className="fp-dashboard container-fluid py-4">
      {/* Page Header */}
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <div className="d-flex align-items-center gap-3">
          <div
            className="d-flex align-items-center justify-content-center"
            style={{
              ...accentIconStyle,
              width: 54,
              height: 54,
              borderRadius: "12px",
              fontSize: 25,
            }}
          >
            <i className="bi bi-database-fill-gear" />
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
              style={{ color: "#FFFFFF", fontSize: "1.8rem" }}
            >
              Knowledge Base
            </h1>

            <p className="small mb-0" style={mutedTextStyle}>
              Organize the information your AI agent uses to answer questions.
            </p>
          </div>
        </div>

        <div className="d-flex flex-wrap gap-2">
          <button
            className="btn"
            style={secondaryButtonStyle}
            type="button"
            onClick={() => navigate("/agents")}
          >
            <i className="bi bi-arrow-left me-2" />
            Back to Agents
          </button>

          {canManageKnowledge && (
            <button
              className="btn"
              style={primaryButtonStyle}
              type="button"
              onClick={() => navigate(`/agents/${id}/knowledge/create`)}
            >
              <i className="bi bi-plus-circle me-2" />
              Create Knowledge Base
            </button>
          )}
        </div>
      </div>

      {/* Summary Banner */}
      <div className="p-3 p-md-4 mb-4" style={panelStyle}>
        <div className="row align-items-center g-3">
          <div className="col-12 col-xl">
            <div className="d-flex align-items-start gap-3">
              <div
                className="d-flex align-items-center justify-content-center flex-shrink-0"
                style={{
                  ...accentIconStyle,
                  width: 46,
                  height: 46,
                }}
              >
                <i className="bi bi-stars" />
              </div>

              <div>
                <h5 className="fw-bold mb-2" style={{ color: "#FFFFFF" }}>
                  Your agent's knowledge center
                </h5>

                <p
                  className="small mb-0"
                  style={{ ...mutedTextStyle, lineHeight: 1.7 }}
                >
                  Add text, website URLs, and documents to organize the
                  information available to your AI agent.
                </p>
              </div>
            </div>
          </div>

          {canManageKnowledge && (
            <div className="col-12 col-xl-auto">
              <div className="d-flex flex-wrap gap-2">
                <button
                  className="btn"
                  style={primaryButtonStyle}
                  type="button"
                  onClick={() => navigate(`/agents/${id}/knowledge/text`)}
                >
                  <i className="bi bi-file-text me-2" />
                  Add Text
                </button>

                <button
                  className="btn"
                  style={secondaryButtonStyle}
                  type="button"
                  onClick={() => navigate(`/agents/${id}/knowledge/url`)}
                >
                  <i className="bi bi-link-45deg me-2" />
                  Add URL
                </button>

                <button
                  className="btn"
                  style={secondaryButtonStyle}
                  type="button"
                  onClick={() =>
                    navigate(`/agents/${id}/knowledge/document`)
                  }
                >
                  <i className="bi bi-file-earmark-arrow-up me-2" />
                  Add Document
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Summary Statistics */}
        <div className="row g-3 mt-2">
          {[
            {
              label: "Knowledge Bases",
              count: knowledge.length,
              icon: "bi-database",
            },
            {
              label: "Knowledge Sources",
              count: sources.length,
              icon: "bi-link-45deg",
            },
            {
              label: "Documents",
              count: documents.length,
              icon: "bi-file-earmark-text",
            },
          ].map((item) => (
            <div className="col-12 col-sm-4" key={item.label}>
              <div
                className="d-flex align-items-center gap-3 p-3 h-100"
                style={{
                  backgroundColor: "#101012",
                  border: "1px solid #303035",
                  borderRadius: "10px",
                }}
              >
                <i
                  className={`bi ${item.icon}`}
                  style={{ color: "#00D6A0", fontSize: 22 }}
                />

                <div>
                  <div
                    className="fw-bold"
                    style={{ color: "#FFFFFF", fontSize: 21 }}
                  >
                    {item.count}
                  </div>
                  <div className="small" style={mutedTextStyle}>
                    {item.label}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Loading State */}
      {loading && (
        <div className="text-center py-5" style={panelStyle}>
          <div
            className="spinner-border"
            style={{ color: "#00D6A0" }}
            role="status"
          >
            <span className="visually-hidden">Loading...</span>
          </div>

          <p className="mt-3 mb-0" style={mutedTextStyle}>
            Loading knowledge base...
          </p>
        </div>
      )}

      {/* Error State */}
      {!loading && error && (
        <div
          className="d-flex align-items-start gap-3 p-3"
          role="alert"
          style={{
            backgroundColor: "rgba(248, 113, 113, 0.08)",
            border: "1px solid rgba(248, 113, 113, 0.3)",
            borderRadius: "10px",
            color: "#FCA5A5",
          }}
        >
          <i className="bi bi-exclamation-triangle-fill mt-1" />

          <div>
            <div className="fw-semibold">
              Unable to load knowledge base
            </div>
            <div className="small mt-1">{error}</div>
          </div>
        </div>
      )}

      {!loading && !error && (
        <>
          {/* Knowledge Bases */}
          <section className="mb-5">
            <SectionHeader
              icon="bi-database"
              title="Knowledge Bases"
              count={knowledge.length}
            />

            {knowledge.length === 0 ? (
              <EmptyState
                icon="bi-database-add"
                title="No knowledge bases yet"
                description="Create a knowledge base to organize your agent's information."
              >
                {canManageKnowledge && (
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
                )}
              </EmptyState>
            ) : (
              <div className="row g-3">
                {knowledge.map((item) => (
                  <div className="col-12 col-md-6 col-xl-4" key={item.id}>
                    <div className="h-100" style={panelStyle}>
                      <div className="p-3 p-md-4">
                        <div className="d-flex align-items-start justify-content-between gap-2 mb-3">
                          <div
                            className="d-flex align-items-center justify-content-center"
                            style={accentIconStyle}
                          >
                            <i className="bi bi-database-fill" />
                          </div>

                          <span
                            className="badge rounded-pill"
                            style={badgeStyle(item.status)}
                          >
                            {item.status || "Knowledge Base"}
                          </span>
                        </div>

                        <h5
                          className="fw-bold text-break mb-2"
                          style={{ color: "#FFFFFF" }}
                        >
                          {item.name || "Untitled Knowledge Base"}
                        </h5>

                        <p
                          className="small mb-3"
                          style={{
                            ...mutedTextStyle,
                            minHeight: 40,
                            lineHeight: 1.6,
                          }}
                        >
                          {item.description || "No description provided."}
                        </p>

                        <div
                          className="d-flex justify-content-between align-items-center pt-3"
                          style={{ borderTop: "1px solid #303035" }}
                        >
                          <span className="small" style={mutedTextStyle}>
                            Knowledge Base ID
                          </span>

                          <span
                            className="fw-semibold small"
                            style={{ color: "#FFFFFF" }}
                          >
                            #{item.id}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Knowledge Sources */}
          <section className="mb-5">
            <SectionHeader
              icon="bi-diagram-3"
              title="Knowledge Sources"
              count={sources.length}
            />

            {sources.length === 0 ? (
              <EmptyState
                icon="bi-link-45deg"
                title="No knowledge sources found"
                description="Add text or a website URL to provide information to your agent."
              >
                {canManageKnowledge && (
                  <div className="d-flex justify-content-center flex-wrap gap-2">
                    <button
                      className="btn"
                      style={primaryButtonStyle}
                      type="button"
                      onClick={() =>
                        navigate(`/agents/${id}/knowledge/text`)
                      }
                    >
                      <i className="bi bi-file-text me-2" />
                      Add Text
                    </button>

                    <button
                      className="btn"
                      style={secondaryButtonStyle}
                      type="button"
                      onClick={() =>
                        navigate(`/agents/${id}/knowledge/url`)
                      }
                    >
                      <i className="bi bi-link-45deg me-2" />
                      Add URL
                    </button>
                  </div>
                )}
              </EmptyState>
            ) : (
              <div className="row g-3">
                {sources.map((source) => (
                  <div className="col-12 col-md-6 col-xl-4" key={source.id}>
                    <div className="h-100" style={panelStyle}>
                      <div className="p-3 p-md-4">
                        <div className="d-flex align-items-start justify-content-between gap-2 mb-3">
                          <div
                            className="d-flex align-items-center justify-content-center"
                            style={accentIconStyle}
                          >
                            <i
                              className={`bi ${
                                source.source_type === "url"
                                  ? "bi-globe2"
                                  : "bi-file-text"
                              }`}
                            />
                          </div>

                          <span
                            className="badge rounded-pill"
                            style={badgeStyle(source.status)}
                          >
                            {source.status || "Unknown"}
                          </span>
                        </div>

                        <h5
                          className="fw-bold mb-3"
                          style={{ color: "#FFFFFF" }}
                        >
                          Knowledge Source {source.id}
                        </h5>

                        <div className="mb-3">
                          <div className="small mb-1" style={mutedTextStyle}>
                            Source Type
                          </div>

                          <span
                            className="fw-semibold text-capitalize"
                            style={{ color: "#E5E7EB" }}
                          >
                            {source.source_type || "N/A"}
                          </span>
                        </div>

                        {source.source_type === "url" && source.url && (
                          <div className="mb-3">
                            <div className="small mb-1" style={mutedTextStyle}>
                              Website URL
                            </div>

                            <a
                              href={source.url}
                              target="_blank"
                              rel="noreferrer"
                              className="small text-break text-decoration-none"
                              style={{
                                color: "#00D6A0",
                                overflowWrap: "anywhere",
                              }}
                            >
                              {source.url}
                              <i className="bi bi-box-arrow-up-right ms-1" />
                            </a>
                          </div>
                        )}

                        {source.source_type === "text" && source.text && (
                          <div className="mb-3">
                            <div className="small mb-1" style={mutedTextStyle}>
                              Source Text
                            </div>

                            <p
                              className="small text-break mb-0"
                              style={{
                                color: "#D4D4D8",
                                whiteSpace: "pre-wrap",
                                overflowWrap: "anywhere",
                              }}
                            >
                              {source.text}
                            </p>
                          </div>
                        )}

                        {source.error_message && (
                          <div
                            className="small mt-3 p-3"
                            role="alert"
                            style={{
                              backgroundColor: "rgba(248, 113, 113, 0.08)",
                              border: "1px solid rgba(248, 113, 113, 0.25)",
                              borderRadius: "8px",
                              color: "#FCA5A5",
                              overflowWrap: "anywhere",
                            }}
                          >
                            <i className="bi bi-exclamation-circle me-2" />
                            <strong>Error:</strong> {source.error_message}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Uploaded Documents */}
          <section className="mb-4">
            <SectionHeader
              icon="bi-file-earmark-pdf"
              title="Documents"
              count={documents.length}
            />

            {documents.length === 0 ? (
              <EmptyState
                icon="bi-file-earmark-arrow-up"
                title="No documents uploaded"
                description="Upload a supported document to add it to your agent's knowledge."
              >
                {canManageKnowledge && (
                  <button
                    className="btn"
                    style={primaryButtonStyle}
                    type="button"
                    onClick={() =>
                      navigate(`/agents/${id}/knowledge/document`)
                    }
                  >
                    <i className="bi bi-upload me-2" />
                    Upload Document
                  </button>
                )}
              </EmptyState>
            ) : (
              <div className="row g-3">
                {documents.map((document) => (
                  <div
                    className="col-12 col-md-6 col-xl-4"
                    key={document.id}
                  >
                    <div className="h-100" style={panelStyle}>
                      <div className="p-3 p-md-4">
                        <div className="d-flex align-items-start gap-3 mb-3">
                          <div
                            className="d-flex align-items-center justify-content-center flex-shrink-0"
                            style={{
                              ...accentIconStyle,
                              width: 48,
                              height: 48,
                            }}
                          >
                            <i className="bi bi-file-earmark-pdf-fill" />
                          </div>

                          <div className="flex-grow-1" style={{ minWidth: 0 }}>
                            <h5
                              className="fw-bold text-break mb-2"
                              style={{ color: "#FFFFFF", fontSize: 15 }}
                            >
                              {document.original_filename ||
                                `Document ${document.id}`}
                            </h5>

                            <span
                              className="badge rounded-pill"
                              style={badgeStyle(document.status)}
                            >
                              {document.status || "Unknown"}
                            </span>
                          </div>
                        </div>

                        <div
                          className="small mb-3"
                          style={{
                            color: "#D4D4D8",
                            lineHeight: 2,
                          }}
                        >
                          <div>
                            <span style={mutedTextStyle}>Document ID:</span>{" "}
                            <strong>{document.id}</strong>
                          </div>

                          <div>
                            <span style={mutedTextStyle}>Knowledge Base:</span>{" "}
                            <strong>{document.knowledge_base}</strong>
                          </div>
                        </div>

                        {document.file && (
                          <p
                            className="small text-break mb-3"
                            style={{
                              color: "#D4D4D8",
                              overflowWrap: "anywhere",
                            }}
                          >
                            <span style={mutedTextStyle}>File:</span>{" "}
                            {document.file}
                          </p>
                        )}

                        <button
                          className="btn w-100"
                          style={secondaryButtonStyle}
                          type="button"
                          onClick={() => navigate(`/documents/${document.id}`)}
                        >
                          <i className="bi bi-eye me-2" />
                          View Details
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}

export default KnowledgeBase;
