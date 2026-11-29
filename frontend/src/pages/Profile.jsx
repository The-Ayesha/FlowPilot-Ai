import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";

function Profile() {
  const navigate = useNavigate();

  const [profile, setProfile] = useState({
    id: "",
    name: "",
    email: "",
    profile_information: "",
    date_joined: "",
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const getReadableError = (err) => {
    const data = err.response?.data;

    if (!data) {
      if (err.request) {
        return "Unable to connect to the server. Please try again.";
      }

      return "Something went wrong. Please try again.";
    }

    if (typeof data === "string") {
      return data;
    }

    if (data.detail) {
      return data.detail;
    }

    if (data.non_field_errors?.length) {
      return data.non_field_errors[0];
    }

    if (data.name?.length) {
      return data.name[0];
    }

    if (data.email?.length) {
      return data.email[0];
    }

    if (data.profile_information?.length) {
      return data.profile_information[0];
    }

    return "Unable to update profile. Please check your information.";
  };

  const formatDate = (value) => {
    if (!value) return "Not available";

    const date = new Date(value);

    return Number.isNaN(date.getTime())
      ? "Not available"
      : date.toLocaleString();
  };

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        setError("");

        const response = await api.get("/users/me/");

        setProfile({
          id: response.data.id || "",
          name: response.data.name || "",
          email: response.data.email || "",
          profile_information:
            response.data.profile_information || "",
          date_joined: response.data.date_joined || "",
        });
      } catch (err) {
        console.error("Profile Error:", err);
        setError(getReadableError(err));
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setProfile((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");
    setSaving(true);

    try {
      const response = await api.patch("/users/me/", {
        name: profile.name,
        email: profile.email,
        profile_information: profile.profile_information,
      });

      setProfile((previous) => ({
        ...previous,
        id: response.data.id ?? previous.id,
        name: response.data.name ?? "",
        email: response.data.email ?? "",
        profile_information:
          response.data.profile_information ?? "",
        date_joined:
          response.data.date_joined ?? previous.date_joined,
      }));

      localStorage.setItem(
        "user",
        JSON.stringify(response.data)
      );

      setSuccess("Profile updated successfully.");
    } catch (err) {
      console.error("Profile Update Error:", err);
      setError(getReadableError(err));
    } finally {
      setSaving(false);
    }
  };

  const inputStyle = {
    backgroundColor: "#101012",
    color: "#FFFFFF",
    border: "1px solid #303035",
    borderRadius: "8px",
    padding: "11px 12px",
  };

  const panelStyle = {
    backgroundColor: "#19191c",
    border: "1px solid #303035",
    borderRadius: "14px",
  };

  if (loading) {
    return (
      <div className="fp-dashboard container-fluid py-4">
        <div
          className="fp-panel text-center p-5"
          style={panelStyle}
        >
          <div
            className="spinner-border mb-3"
            role="status"
            aria-label="Loading profile"
            style={{ color: "#00D6A0" }}
          />
          <p className="fp-muted mb-0">Loading profile...</p>
        </div>
      </div>
    );
  }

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
            ACCOUNT SETTINGS
          </div>

          <h1 className="h2 fw-bold mb-2 text-white">
            My Profile
          </h1>

          <p className="fp-muted mb-0">
            Manage your FlowPilot AI account information.
          </p>
        </div>

        <button
          type="button"
          className="btn d-inline-flex align-items-center justify-content-center gap-2"
          onClick={() => navigate("/dashboard")}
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
          Back to Dashboard
        </button>
      </div>

      {/* Introduction Banner */}
      <div
        className="fp-panel p-4 p-lg-5 mb-4"
        style={{
          ...panelStyle,
          background:
            "linear-gradient(120deg, #19191c 0%, #17221f 100%)",
        }}
      >
        <div className="d-flex flex-wrap align-items-center gap-3">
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
            <i className="bi bi-person-gear fs-3" />
          </div>

          <div className="flex-grow-1">
            <h2 className="h4 fw-bold text-white mb-2">
              Account Information
            </h2>
            <p className="fp-muted mb-0">
              Keep your personal details accurate and up to date.
            </p>
          </div>
        </div>
      </div>

      {/* Error Message */}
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

      {/* Success Message */}
      {success && (
        <div
          className="alert alert-success rounded-3 d-flex align-items-start gap-2"
          role="status"
        >
          <i className="bi bi-check-circle-fill mt-1" />
          <div className="flex-grow-1">{success}</div>
          <button
            type="button"
            className="btn-close"
            aria-label="Close"
            onClick={() => setSuccess("")}
          />
        </div>
      )}

      <div className="row g-4">
        {/* Account Information */}
        <div className="col-12 col-lg-5">
          <div
            className="fp-panel h-100"
            style={panelStyle}
          >
            <div className="p-4">
              <div className="d-flex align-items-center gap-3 mb-4">
                <div
                  className="d-flex align-items-center justify-content-center rounded-3 flex-shrink-0"
                  style={{
                    width: "48px",
                    height: "48px",
                    backgroundColor: "rgba(0, 214, 160, 0.12)",
                    color: "#00D6A0",
                  }}
                >
                  <i className="bi bi-person-vcard fs-4" />
                </div>

                <div>
                  <h2 className="h5 fw-bold text-white mb-1">
                    Account Information
                  </h2>
                  <p className="fp-muted small mb-0">
                    Your account details
                  </p>
                </div>
              </div>

              <div
                className="pt-3"
                style={{ borderTop: "1px solid #303035" }}
              >
                <div className="mb-4">
                  <div
                    className="small fw-semibold mb-2"
                    style={{
                      color: "#9CA3AF",
                      letterSpacing: "0.8px",
                    }}
                  >
                    USER ID
                  </div>

                  <div className="text-white fw-semibold text-break">
                    {profile.id || "Not available"}
                  </div>
                </div>

                <div className="mb-4">
                  <div
                    className="small fw-semibold mb-2"
                    style={{
                      color: "#9CA3AF",
                      letterSpacing: "0.8px",
                    }}
                  >
                    REGISTRATION DATE
                  </div>

                  <div className="text-white">
                    {formatDate(profile.date_joined)}
                  </div>
                </div>

                <div className="mb-4">
                  <div
                    className="small fw-semibold mb-2"
                    style={{
                      color: "#9CA3AF",
                      letterSpacing: "0.8px",
                    }}
                  >
                    EMAIL ADDRESS
                  </div>

                  <div className="text-white text-break">
                    {profile.email || "Not available"}
                  </div>
                </div>
              </div>

              <div
                className="rounded-3 p-3 mt-2"
                style={{
                  backgroundColor: "#101012",
                  border: "1px solid #303035",
                }}
              >
                <div className="d-flex align-items-center gap-2 mb-1">
                  <i
                    className="bi bi-shield-check"
                    style={{ color: "#00D6A0" }}
                  />
                  <span className="text-white fw-semibold small">
                    Account Details
                  </span>
                </div>

                <p className="fp-muted small mb-0">
                  Your account information is managed through your FlowPilot AI profile.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Edit Profile */}
        <div className="col-12 col-lg-7">
          <div
            className="fp-panel h-100"
            style={panelStyle}
          >
            <div className="p-4 p-lg-4">
              <div className="d-flex align-items-center gap-3 mb-4">
                <div
                  className="d-flex align-items-center justify-content-center rounded-3 flex-shrink-0"
                  style={{
                    width: "48px",
                    height: "48px",
                    backgroundColor: "rgba(0, 214, 160, 0.12)",
                    color: "#00D6A0",
                  }}
                >
                  <i className="bi bi-pencil-square fs-4" />
                </div>

                <div>
                  <h2 className="h5 fw-bold text-white mb-1">
                    Edit Profile
                  </h2>
                  <p className="fp-muted small mb-0">
                    Update your personal information
                  </p>
                </div>
              </div>

              <form onSubmit={handleSubmit}>
                <div className="mb-3">
                  <label
                    htmlFor="profileName"
                    className="form-label fw-semibold text-white"
                  >
                    Name
                  </label>

                  <input
                    id="profileName"
                    type="text"
                    name="name"
                    value={profile.name}
                    onChange={handleChange}
                    className="form-control"
                    style={inputStyle}
                    placeholder="Enter your name"
                    autoComplete="name"
                    required
                  />
                </div>

                <div className="mb-3">
                  <label
                    htmlFor="profileEmail"
                    className="form-label fw-semibold text-white"
                  >
                    Email address
                  </label>

                  <input
                    id="profileEmail"
                    type="email"
                    name="email"
                    value={profile.email}
                    onChange={handleChange}
                    className="form-control"
                    style={inputStyle}
                    placeholder="Enter your email"
                    autoComplete="email"
                    required
                  />
                </div>

                <div className="mb-4">
                  <label
                    htmlFor="profileInformation"
                    className="form-label fw-semibold text-white"
                  >
                    Profile Information
                  </label>

                  <textarea
                    id="profileInformation"
                    name="profile_information"
                    value={profile.profile_information}
                    onChange={handleChange}
                    className="form-control"
                    style={{
                      ...inputStyle,
                      resize: "vertical",
                    }}
                    rows={5}
                    placeholder="Enter profile information..."
                  />
                </div>

                <button
                  type="submit"
                  className="btn w-100 fw-semibold"
                  disabled={saving}
                  style={{
                    minHeight: "46px",
                    backgroundColor: "#00D6A0",
                    color: "#101012",
                    border: "1px solid #00D6A0",
                    borderRadius: "8px",
                  }}
                >
                  {saving ? (
                    <>
                      <span
                        className="spinner-border spinner-border-sm me-2"
                        role="status"
                        aria-hidden="true"
                      />
                      Updating...
                    </>
                  ) : (
                    <>
                      <i className="bi bi-check2-circle me-2" />
                      Update Profile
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

export default Profile;