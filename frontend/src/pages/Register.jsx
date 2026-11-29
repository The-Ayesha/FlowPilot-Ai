
import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import api from "../api/axios";
import BrandLogo from "../components/BrandLogo";

function Register() {
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  const getReadableError = (err) => {
    const data = err.response?.data;

    if (!err.response) {
      return err.request
        ? "Unable to connect to the server. Please try again."
        : "Something went wrong. Please try again.";
    }

    if (typeof data === "string") return data;
    if (typeof data?.detail === "string") return data.detail;
    if (data?.non_field_errors?.length) return data.non_field_errors[0];
    if (data?.email?.length) return data.email[0];
    if (data?.name?.length) return data.name[0];
    if (data?.password?.length) return data.password[0];

    return "Registration failed. Please check your information and try again.";
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);

    try {
      await api.post("/auth/register/", {
        name: name.trim(),
        email: email.trim(),
        password,
      });

      setSuccess(
        "Registration successful. Please check your email to verify your account."
      );

      setTimeout(() => navigate("/verify-email"), 1500);
    } catch (err) {
      console.error("Registration Error:", err);
      setError(getReadableError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignup = () => {
    setError("");
    setSuccess("");

    window.location.href =
      "http://localhost:8000/api/auth/google/start/";
  };

  const handleGitHubSignup = () => {
    setError("");
    setSuccess("");

    window.location.href =
      "http://localhost:8000/api/auth/github/start/";
  };

  return (
    <main className="fp-auth-page container-fluid min-vh-100 px-3 px-md-5 py-4">
      <div className="fp-auth-content fp-register-content w-100">

        {/* Centered Brand */}
        <Link
          to="/login"
          className="fp-auth-brand"
          aria-label="FlowPilot AI home"
        >
          <BrandLogo size={42} />
        </Link>

        <header className="text-center">
          <h1 className="fp-auth-title">Create an account</h1>
          <p className="fp-auth-subtitle">
            Build your AI agent today
          </p>
        </header>

        {/* Social Signup */}
        <div className="d-grid gap-3 mb-4">
          <button
            type="button"
            className="btn fp-social-button"
            onClick={handleGoogleSignup}
            disabled={loading}
          >
            <i className="bi bi-google me-2" aria-hidden="true"></i>
            Sign up with Google
          </button>

          <button
            type="button"
            className="btn fp-social-button"
            onClick={handleGitHubSignup}
            disabled={loading}
          >
            <i className="bi bi-github me-2" aria-hidden="true"></i>
            Sign up with GitHub
          </button>
        </div>

        <div className="fp-auth-divider d-flex align-items-center gap-3 mb-4">
          <span></span>
          <span>or</span>
          <span></span>
        </div>

        {/* Success Message */}
        {success && (
          <div className="alert alert-success" role="status">
            <i className="bi bi-check-circle-fill me-2"></i>
            {success}
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div className="alert alert-danger" role="alert">
            <div className="d-flex align-items-start justify-content-between gap-2">
              <span>{error}</span>
              <button
                type="button"
                className="btn-close"
                aria-label="Dismiss error"
                onClick={() => setError("")}
              ></button>
            </div>
          </div>
        )}

        {/* Registration Form */}
        <form onSubmit={handleSubmit}>
          <div className="mb-3">
            <label htmlFor="registerName" className="form-label">
              Full name
            </label>

            <input
              id="registerName"
              type="text"
              className="form-control fp-auth-input"
              placeholder="Enter your full name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoComplete="name"
              maxLength={150}
              required
              disabled={loading}
            />
          </div>

          <div className="mb-3">
            <label htmlFor="registerEmail" className="form-label">
              Email
            </label>

            <input
              id="registerEmail"
              type="email"
              className="form-control fp-auth-input"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              required
              disabled={loading}
            />
          </div>

          <div className="mb-4">
            <label htmlFor="registerPassword" className="form-label">
              Password
            </label>

            <input
              id="registerPassword"
              type="password"
              className="form-control fp-auth-input"
              placeholder="Create a password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password"
              minLength={8}
              required
              disabled={loading}
            />

            <div className="fp-auth-hint mt-2">
              Password must be at least 8 characters.
            </div>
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
                Creating account...
              </>
            ) : (
              "Register"
            )}
          </button>
        </form>

        <p className="fp-auth-legal text-center mt-4 mb-0">
          By signing up, you agree to our{" "}
          <a href="#privacy" onClick={(e) => e.preventDefault()}>
            Privacy Policy
          </a>{" "}
          and{" "}
          <a href="#terms" onClick={(e) => e.preventDefault()}>
            Terms and Conditions
          </a>.
        </p>

        <p className="fp-auth-switch text-center mt-4 mb-0">
          Already have an account? <Link to="/login">Log in</Link>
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
          max-width: 525px;
          margin: 0 auto;
          padding-top: 20px;
          padding-bottom: 24px;
        }

        .fp-register-content {
          padding-top: 20px;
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
          font-size: clamp(32px, 5vw, 44px);
          line-height: 1.2;
          font-weight: 700;
          letter-spacing: -1px;
        }

        .fp-auth-subtitle {
          margin-bottom: 42px;
          color: #a7a7a7;
          font-size: 16px;
        }

        .fp-social-button {
          min-height: 50px;
          border: 1px solid #505050;
          border-radius: 12px;
          background: #252525;
          color: #f7f7f7;
          font-size: 16px;
          font-weight: 600;
        }

        .fp-social-button:hover,
        .fp-social-button:focus-visible {
          color: #fff;
          background: #303030;
          border-color: #777;
        }

        .fp-auth-divider {
          color: #929292;
          font-size: 14px;
        }

        .fp-auth-divider span:first-child,
        .fp-auth-divider span:last-child {
          height: 1px;
          flex: 1;
          background: #414141;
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

        .fp-auth-switch a,
        .fp-auth-legal a {
          color: #e0e0e0;
          font-size: 14px;
          text-decoration: underline;
          text-underline-offset: 3px;
        }

        .fp-auth-submit {
          min-height: 56px;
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

        .fp-auth-hint,
        .fp-auth-legal,
        .fp-auth-copyright {
          color: #929292;
          font-size: 13px;
          line-height: 1.7;
        }

        .fp-auth-switch {
          color: #e0e0e0;
          font-size: 14px;
        }

        .fp-auth-copyright {
          font-size: 12px;
        }

        @media (max-width: 575px) {
          .fp-auth-content,
          .fp-register-content {
            padding-top: 20px;
          }

          .fp-auth-brand {
            margin-bottom: 32px;
          }

          .fp-auth-title {
            font-size: 32px;
          }

          .fp-auth-subtitle {
            margin-bottom: 32px;
          }
        }
      `}</style>
    </main>
  );
}

export default Register;
