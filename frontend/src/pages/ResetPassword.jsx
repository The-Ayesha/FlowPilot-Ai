
import { useState } from "react";
import { Link, useSearchParams, useNavigate } from "react-router-dom";
import api from "../api/axios";
import BrandLogo from "../components/BrandLogo";

function ResetPassword() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const uid = searchParams.get("uid") || "";
  const token = searchParams.get("token") || "";

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");
    setError("");

    if (!uid || !token) {
      setError("The password reset link is invalid or incomplete.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const response = await api.post("/auth/reset-password/", {
        uid,
        token,
        new_password: newPassword,
      });

      setMessage(
        response.data?.detail ||
          "Password reset successfully. You can now log in."
      );

      setNewPassword("");
      setConfirmPassword("");

      setTimeout(() => navigate("/login"), 2000);
    } catch (err) {
      const detail = err.response?.data?.detail;

      setError(
        Array.isArray(detail)
          ? detail.join(" ")
          : typeof detail === "string"
            ? detail
            : "Unable to reset password. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="fp-auth-page container-fluid min-vh-100 px-3 px-md-5 py-4">
      <div className="fp-auth-content w-100">

        {/* Centered Brand */}
        <Link
          to="/login"
          className="fp-auth-brand"
          aria-label="FlowPilot AI home"
        >
          <BrandLogo size={42} />
        </Link>

        <header className="text-center">
          <h1 className="fp-auth-title">Reset password</h1>

          <p className="fp-auth-subtitle">
            Create a new password for your FlowPilot AI account.
          </p>
        </header>

        {message && (
          <div className="alert alert-success" role="status">
            <i className="bi bi-check-circle-fill me-2"></i>
            {message}
          </div>
        )}

        {error && (
          <div className="alert alert-danger" role="alert">
            <i className="bi bi-exclamation-circle-fill me-2"></i>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="mb-3">
            <label htmlFor="newPassword" className="form-label">
              New password
            </label>

            <input
              id="newPassword"
              type="password"
              className="form-control fp-auth-input"
              placeholder="Enter your new password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              autoComplete="new-password"
              minLength={8}
              required
              disabled={loading}
            />

            <div className="fp-auth-hint mt-2">
              Use a password that meets your account's password requirements.
            </div>
          </div>

          <div className="mb-4">
            <label htmlFor="confirmPassword" className="form-label">
              Confirm new password
            </label>

            <input
              id="confirmPassword"
              type="password"
              className="form-control fp-auth-input"
              placeholder="Re-enter your new password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              autoComplete="new-password"
              minLength={8}
              required
              disabled={loading}
            />
          </div>

          <button
            type="submit"
            className="btn fp-auth-submit w-100"
            disabled={loading}
          >
            {loading ? (
              <>
                <span
                  className="spinner-border spinner-border-sm me-2"
                  role="status"
                  aria-hidden="true"
                ></span>
                Resetting password...
              </>
            ) : (
              "Reset password"
            )}
          </button>
        </form>

        <p className="fp-auth-switch text-center mt-4 mb-0">
          <Link to="/login">
            <i className="bi bi-arrow-left me-2" aria-hidden="true"></i>
            Back to login
          </Link>
        </p>

        <p className="fp-auth-copyright text-center mt-4 mb-0">
          © 2026 FlowPilot AI. All rights reserved.
        </p>
      </div>

      <style>{`
        .fp-auth-page {
          position: relative;
          min-height: 100vh;
          background: #080808;
          color: #f7f7f7;
          font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        }

        .fp-auth-content {
          max-width: 480px;
          margin: 0 auto;
          padding-top: 20px;
          padding-bottom: 24px;
        }

        /* Centered Logo and Brand */
        .fp-auth-brand {
          display: flex;
          align-items: center;
          justify-content: center;
          width: fit-content;
          margin: 0 auto 40px;
          color: #fff;
          text-decoration: none;
        }

        .fp-auth-brand:hover {
          color: #fff;
        }

        .fp-auth-title {
          margin: 0 0 12px;
          color: #fff;
          font-size: clamp(30px, 5vw, 42px);
          line-height: 1.2;
          font-weight: 700;
          letter-spacing: -1px;
        }

        .fp-auth-subtitle {
          margin: 0 0 36px;
          color: #a7a7a7;
          font-size: 15px;
          line-height: 1.7;
        }

        .fp-auth-page .form-label {
          display: block;
          color: #f5f5f5;
          font-size: 15px;
          font-weight: 600;
        }

        .fp-auth-input {
          min-height: 51px;
          padding: 12px 16px;
          border: 1px solid #505050;
          border-radius: 12px;
          background: #252525;
          color: #fff;
          font-size: 15px;
          box-shadow: none;
        }

        .fp-auth-input::placeholder {
          color: #929292;
          opacity: 1;
        }

        .fp-auth-input:focus {
          border-color: #aaa;
          background: #2a2a2a;
          color: #fff;
          box-shadow: 0 0 0 3px rgb(255 255 255 / 8%);
        }

        .fp-auth-input:disabled {
          background: #1e1e1e;
        }

        .fp-auth-hint {
          color: #929292;
          font-size: 12px;
          line-height: 1.6;
        }

        .fp-auth-submit {
          min-height: 55px;
          border: 1px solid #ddd;
          border-radius: 12px;
          background: #fff;
          color: #111;
          font-size: 16px;
          font-weight: 600;
        }

        .fp-auth-submit:hover,
        .fp-auth-submit:focus-visible {
          background: #e9e9e9;
          color: #111;
        }

        .fp-auth-submit:disabled {
          background: #d9d9d9;
          color: #555;
        }

        .fp-auth-switch a {
          color: #e0e0e0;
          font-size: 14px;
          text-decoration: underline;
          text-underline-offset: 3px;
        }

        .fp-auth-copyright {
          color: #929292;
          font-size: 12px;
          line-height: 1.7;
        }

        @media (max-width: 575px) {
          .fp-auth-content {
            padding-top: 20px;
          }

          .fp-auth-brand {
            margin-bottom: 32px;
          }

          .fp-auth-title {
            font-size: 31px;
          }
        }
      `}</style>
    </main>
  );
}

export default ResetPassword;
