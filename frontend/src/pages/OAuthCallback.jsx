
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";

function OAuthCallback() {
  const navigate = useNavigate();
  const { setAccessToken } = useAuth();
  const started = useRef(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    const exchangeCode = async () => {
      const params = new URLSearchParams(window.location.search);
      const code = params.get("code");

      // Remove the temporary code from the browser address bar.
      window.history.replaceState({}, document.title, "/oauth/callback");

      if (!code) {
        setError("Google login code is missing. Please try again.");
        return;
      }

      try {
        const response = await api.post("/auth/oauth/exchange/", {
          code,
        });

        const { access, refresh } = response.data;

        if (!access || !refresh) {
          throw new Error("Authentication tokens were not returned.");
        }

        localStorage.setItem("accessToken", access);
        localStorage.setItem("refreshToken", refresh);
        setAccessToken(access);

        navigate("/dashboard", { replace: true });
      } catch (err) {
        console.error("Google OAuth exchange failed:", err);
        setError(
          err.response?.data?.detail ||
            "Google login failed. Please try again."
        );
      }
    };

    exchangeCode();
  }, [api, navigate, setAccessToken]);

  return (
    <div className="container min-vh-100 d-flex align-items-center justify-content-center">
      <div className="card shadow-sm p-4 text-center" style={{ maxWidth: "440px", width: "100%" }}>
        {error ? (
          <>
            <h4 className="text-danger mb-3">Google Login Failed</h4>
            <p className="text-muted">{error}</p>
            <button
              className="btn btn-primary"
              onClick={() => navigate("/login", { replace: true })}
            >
              Back to Login
            </button>
          </>
        ) : (
          <>
            <div className="spinner-border text-primary mx-auto mb-3" role="status">
              <span className="visually-hidden">Loading...</span>
            </div>
            <h5>Signing you in...</h5>
            <p className="text-muted mb-0">Please wait while we complete Google login.</p>
          </>
        )}
      </div>
    </div>
  );
}

export default OAuthCallback;
