import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";

function ChangePassword() {
  const navigate = useNavigate();

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");
    setError("");

    if (newPassword !== confirmPassword) {
      setError("New password and confirm password do not match.");
      return;
    }

    setLoading(true);

    try {
      const response = await api.post("/auth/change-password/", {
        current_password: currentPassword,
        new_password: newPassword,
      });

      setMessage(
        response.data?.detail || "Password changed successfully."
      );

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      const data = err.response?.data;
      const detail = data?.detail;

      setError(
        Array.isArray(detail)
          ? detail.join(" ")
          : typeof detail === "string"
            ? detail
            : "Unable to change password. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const inputStyle = {
    backgroundColor: "#101012",
    color: "#FFFFFF",
    border: "1px solid #303035",
    borderRadius: "8px",
    padding: "11px 12px",
  };

  return (
    <div className="fp-dashboard container-fluid py-4">
      {/* Page Header */}
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <div>
          <div
            className="small fw-semibold text-uppercase mb-2"
            style={{
              color: "#00D6A0",
              letterSpacing: "1.5px",
            }}
          >
            ACCOUNT SECURITY
          </div>

          <h1 className="h2 fw-bold text-white mb-2">
            Change Password
          </h1>

          <p className="fp-muted mb-0">
            Update your password to help keep your account secure.
          </p>
        </div>

        <button
          type="button"
          className="btn d-inline-flex align-items-center justify-content-center gap-2"
          onClick={() => navigate("/profile")}
          style={{
            height: "68px",
            padding: "0 20px",
            backgroundColor: "#19191c",
            color: "#FFFFFF",
            border: "1px solid #303035",
            borderRadius: "10px",
          }}
        >
          <i className="bi bi-arrow-left" />
          Back to Profile
        </button>
      </div>

      {/* Containers: Same Width */}
      <div className="row justify-content-center">
        <div className="col-12 col-xl-8">
          {/* First Container */}
          <div
            className="fp-panel rounded-4 p-4 p-lg-5 mb-4"
            style={{
              width: "100%",
              boxSizing: "border-box",
              background:
                "linear-gradient(120deg, #19191c 0%, #17221f 100%)",
              border: "1px solid #303035",
            }}
          >
            <div className="d-flex align-items-center gap-3">
              <div
                className="d-flex align-items-center justify-content-center rounded-3 flex-shrink-0"
                style={{
                  width: "58px",
                  height: "58px",
                  backgroundColor: "rgba(0, 214, 160, 0.12)",
                  color: "#00D6A0",
                  border: "1px solid rgba(0, 214, 160, 0.25)",
                }}
              >
                <i className="bi bi-shield-lock fs-3" />
              </div>

              <div>
                <h2 className="h4 fw-bold text-white mb-2">
                  Password &amp; Security
                </h2>
                <p className="fp-muted mb-0">
                  Enter your current password and choose a new password.
                </p>
              </div>
            </div>
          </div>

          {/* Second Container */}
          <div
            className="fp-panel rounded-4"
            style={{
              width: "100%",
              boxSizing: "border-box",
              backgroundColor: "#19191c",
              border: "1px solid #303035",
            }}
          >
            <div className="p-4 p-lg-5">
              <div className="d-flex align-items-center gap-3 mb-4">
                <div
                  className="d-flex align-items-center justify-content-center rounded-3 flex-shrink-0"
                  style={{
                    width: "46px",
                    height: "46px",
                    backgroundColor: "rgba(0, 214, 160, 0.12)",
                    color: "#00D6A0",
                  }}
                >
                  <i className="bi bi-key fs-4" />
                </div>

                <div>
                  <h2 className="h5 fw-bold text-white mb-1">
                    Update Your Password
                  </h2>
                  <p className="fp-muted small mb-0">
                    Complete all fields to change your password.
                  </p>
                </div>
              </div>

              {message && (
                <div
                  className="alert alert-success rounded-3 d-flex align-items-start gap-2"
                  role="status"
                >
                  <i className="bi bi-check-circle-fill mt-1" />
                  <div className="flex-grow-1">{message}</div>
                  <button
                    type="button"
                    className="btn-close"
                    aria-label="Close"
                    onClick={() => setMessage("")}
                  />
                </div>
              )}

              {error && (
                <div
                  className="alert alert-danger rounded-3 d-flex align-items-start gap-2"
                  role="alert"
                >
                  <i className="bi bi-exclamation-circle-fill mt-1" />
                  <div className="flex-grow-1">{error}</div>
                  <button
                    type="button"
                    className="btn-close"
                    aria-label="Close"
                    onClick={() => setError("")}
                  />
                </div>
              )}

              <form onSubmit={handleSubmit}>
                <div className="mb-4">
                  <label
                    htmlFor="currentPassword"
                    className="form-label fw-semibold text-white"
                  >
                    Current Password
                  </label>

                  <input
                    id="currentPassword"
                    type="password"
                    className="form-control"
                    style={inputStyle}
                    value={currentPassword}
                    onChange={(e) =>
                      setCurrentPassword(e.target.value)
                    }
                    autoComplete="current-password"
                    placeholder="Enter current password"
                    required
                    disabled={loading}
                  />
                </div>

                <div className="mb-4">
                  <label
                    htmlFor="newPassword"
                    className="form-label fw-semibold text-white"
                  >
                    New Password
                  </label>

                  <input
                    id="newPassword"
                    type="password"
                    className="form-control"
                    style={inputStyle}
                    value={newPassword}
                    onChange={(e) =>
                      setNewPassword(e.target.value)
                    }
                    autoComplete="new-password"
                    placeholder="Enter new password"
                    required
                    disabled={loading}
                  />
                </div>

                <div className="mb-4">
                  <label
                    htmlFor="confirmPassword"
                    className="form-label fw-semibold text-white"
                  >
                    Confirm New Password
                  </label>

                  <input
                    id="confirmPassword"
                    type="password"
                    className="form-control"
                    style={inputStyle}
                    value={confirmPassword}
                    onChange={(e) =>
                      setConfirmPassword(e.target.value)
                    }
                    autoComplete="new-password"
                    placeholder="Confirm new password"
                    required
                    disabled={loading}
                  />
                </div>

                <div
                  className="rounded-3 p-3 mb-4"
                  style={{
                    backgroundColor: "#101012",
                    border: "1px solid #303035",
                  }}
                >
                  <div className="d-flex align-items-start gap-2">
                    <i
                      className="bi bi-info-circle mt-1"
                      style={{ color: "#00D6A0" }}
                    />
                    <p className="fp-muted small mb-0">
                      Make sure your new password meets your account's
                      password requirements.
                    </p>
                  </div>
                </div>

                <button
                  type="submit"
                  className="btn w-100 fw-semibold"
                  disabled={loading}
                  style={{
                    minHeight: "46px",
                    backgroundColor: "#00D6A0",
                    color: "#101012",
                    border: "1px solid #00D6A0",
                    borderRadius: "8px",
                  }}
                >
                  {loading ? (
                    <>
                      <span
                        className="spinner-border spinner-border-sm me-2"
                        role="status"
                        aria-hidden="true"
                      />
                      Changing Password...
                    </>
                  ) : (
                    <>
                      <i className="bi bi-shield-check me-2" />
                      Change Password
                    </>
                  )}
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ChangePassword;
