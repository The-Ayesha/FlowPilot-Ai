import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../api/axios";

function DocumentDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [document, setDocument] = useState(null);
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

      return "Unable to load document details. Please try again.";
    }

    if (err.request) {
      return "Unable to connect to the server. Please try again.";
    }

    return "Something went wrong. Please try again.";
  };

  useEffect(() => {
    const fetchDocument = async () => {
      try {
        const response = await api.get(`/documents/${id}/`);
        setDocument(response.data);
      } catch (err) {
        console.error("Document Detail Error:", err);
        setError(getReadableError(err));
      } finally {
        setLoading(false);
      }
    };

    fetchDocument();
  }, [id]);

  if (loading) {
    return (
      <div className="container py-4">
        <div className="d-flex align-items-center gap-2">
          <div
            className="spinner-border spinner-border-sm text-primary"
            role="status"
            aria-label="Loading"
          />
          <span>Loading document...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="container py-4">
      <button
        className="btn btn-link text-decoration-none mb-3 p-0"
        type="button"
        onClick={() => navigate(-1)}
      >
        ← Back
      </button>

      <h2 className="h3 mb-4">Document Detail</h2>

      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      )}

      {document && !error && (
        <div className="card shadow-sm mx-auto" style={{ maxWidth: "800px" }}>
          <div className="card-body p-4">
            <div className="d-flex align-items-center gap-3 mb-4">
              <i className="bi bi-file-earmark-text fs-1 text-primary" />
              <div>
                <h3 className="h5 mb-1 text-break">
                  {document.original_filename || "Document"}
                </h3>
                <span className="text-muted small">
                  Document ID: {document.id}
                </span>
              </div>
            </div>

            <hr />

            <div className="row g-3">
              <div className="col-12 col-md-6">
                <label className="form-label text-muted small mb-1">
                  Status
                </label>
                <div>
                  <span
                    className={`badge ${
                      document.status === "completed"
                        ? "text-bg-success"
                        : document.status === "failed"
                        ? "text-bg-danger"
                        : "text-bg-secondary"
                    }`}
                  >
                    {document.status || "Unknown"}
                  </span>
                </div>
              </div>

              <div className="col-12 col-md-6">
                <label className="form-label text-muted small mb-1">
                  Knowledge Base
                </label>
                <p className="mb-0">
                  {document.knowledge_base ?? "Not available"}
                </p>
              </div>

              {document.file && (
                <div className="col-12">
                  <label className="form-label text-muted small mb-1">
                    File
                  </label>
                  <p className="mb-0 text-break">
                    {document.file}
                  </p>
                </div>
              )}

              {document.error_message && (
                <div className="col-12">
                  <div className="alert alert-danger mb-0">
                    <strong>Processing Error:</strong>
                    <p className="mb-0 mt-1 text-break">
                      {document.error_message}
                    </p>
                  </div>
                </div>
              )}

              {document.created_at && (
                <div className="col-12 col-md-6">
                  <label className="form-label text-muted small mb-1">
                    Created
                  </label>
                  <p className="mb-0 text-break">
                    {document.created_at}
                  </p>
                </div>
              )}

              {document.updated_at && (
                <div className="col-12 col-md-6">
                  <label className="form-label text-muted small mb-1">
                    Updated
                  </label>
                  <p className="mb-0 text-break">
                    {document.updated_at}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default DocumentDetail;