
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import api from "../api/axios";
import BrandLogo from "../components/BrandLogo";

function VerifyEmail() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const autoVerifyStarted = useRef(false);

  const [code, setCode] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const verifyEmail = async (verificationData) => {
    setMessage("");
    setError("");
    setLoading(true);

    try {
      const response = await api.post(
        "/auth/verify-email/",
        verificationData
      );

      setMessage(
        response.data?.detail || "Email verified successfully."
      );

      setTimeout(() => {
        navigate("/login");
      }, 1500);
    } catch (err) {
      const data = err.response?.data;
      const detail = data?.detail;

      setError(
        (Array.isArray(detail) ? detail.join(" ") : detail) ||
          data?.code?.[0] ||
          data?.token?.[0] ||
          "Email verification failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const emailToken = searchParams.get("token");

    if (emailToken && !autoVerifyStarted.current) {
      autoVerifyStarted.current = true;
      verifyEmail({ token: emailToken });
    }
  }, [searchParams]);

  const handleVerify = async (e) => {
    e.preventDefault();
    await verifyEmail({ code: code.trim() });
  };

  const hasToken = Boolean(searchParams.get("token"));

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

          <h1 className="fp-auth-title">Verify your email</h1>

          <p className="fp-auth-subtitle">
            {hasToken
              ? "Please wait while we verify your email address."
              : "Enter the 4-digit verification code sent to your email to activate your account."}
          </p>
        </header>

        {!hasToken && (
          <form onSubmit={handleVerify}>
            <div className="mb-4">
              <label htmlFor="verificationCode" className="form-label">
                4-digit verification code
              </label>

              <input
                id="verificationCode"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]{4}"
                maxLength={4}
                className="form-control fp-auth-input text-center"
                style={{ letterSpacing: "10px", fontSize: "22px" }}
                placeholder="0000"
                value={code}
                onChange={(e) =>
                  setCode(e.target.value.replace(/\D/g, "").slice(0, 4))
                }
                required
                disabled={loading}
                aria-describedby="verificationHelp"
              />

              <div id="verificationHelp" className="fp-auth-hint mt-2">
                Enter all four digits from your verification email.
              </div>
            </div>

            <button
              type="submit"
              className="btn fp-auth-submit w-100"
              disabled={loading || !/^\d{4}$/.test(code)}
            >
              {loading ? (
                <>
                  <span
                    className="spinner-border spinner-border-sm me-2"
                    role="status"
                    aria-hidden="true"
                  ></span>
                  Verifying...
                </>
              ) : (
                "Verify email"
              )}
            </button>
          </form>
        )}

        {hasToken && loading && (
          <div className="fp-auth-status text-center py-3" role="status">
            <span
              className="spinner-border spinner-border-sm me-2"
              aria-hidden="true"
            ></span>
            Verifying your email...
          </div>
        )}

        {message && (
          <div className="alert alert-success mt-4" role="status">
            <i className="bi bi-check-circle-fill me-2"></i>
            {message}
          </div>
        )}

        {error && (
          <div className="alert alert-danger mt-4" role="alert">
            <i className="bi bi-exclamation-circle-fill me-2"></i>
            {error}
          </div>
        )}

        {!hasToken && (
          <p className="fp-auth-hint text-center mt-4 mb-0">
            Didn't receive the email? Check your spam or junk folder.
          </p>
        )}

        <Link
          to="/login"
          className="btn fp-auth-secondary w-100 mt-4"
        >
          <i className="bi bi-arrow-left me-2" aria-hidden="true"></i>
          Back to login
        </Link>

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

        .fp-auth-icon {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 56px;
          height: 56px;
          border: 1px solid #414141;
          border-radius: 16px;
          background: #222;
          color: #fff;
          font-size: 25px;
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
          font-size: 13px;
          line-height: 1.7;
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

        .fp-auth-secondary {
          min-height: 50px;
          padding: 12px;
          border: 1px solid #505050;
          border-radius: 12px;
          background: #252525;
          color: #eee;
          font-weight: 500;
          text-decoration: none;
        }

        .fp-auth-secondary:hover {
          border-color: #777;
          background: #303030;
          color: #fff;
        }

        .fp-auth-status {
          color: #c5c5c5;
          font-size: 14px;
        }

        .fp-auth-status .spinner-border {
          color: #fff;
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

export default VerifyEmail;
