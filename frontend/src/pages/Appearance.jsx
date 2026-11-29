
import { useEffect, useState } from "react";
import api from "../api/axios";

function Appearance() {
  const [agents, setAgents] = useState([]);
  const [selectedAgent, setSelectedAgent] = useState("");

  const [widgetLogo, setWidgetLogo] = useState(null);
  const [logoPreview, setLogoPreview] = useState("");
  const [originalLogo, setOriginalLogo] = useState("");
  const [removeLogo, setRemoveLogo] = useState(false);

  const [avatarColor, setAvatarColor] = useState("#2563EB");
  const [themeColor, setThemeColor] = useState("#2563EB");
  const [chatBackground, setChatBackground] = useState("#000000");

  const [userMessageColor, setUserMessageColor] = useState("#2563EB");
  const [botMessageColor, setBotMessageColor] = useState("#172B48");

  const [agentName, setAgentName] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const inputStyle = {
    backgroundColor: "#101012",
    color: "#FFFFFF",
    border: "1px solid #303035",
    borderRadius: "8px",
  };

  const labelStyle = {
    color: "#E5E7EB",
    fontWeight: 500,
    marginBottom: "8px",
  };

  const getErrorMessage = (err) => {
    const data = err.response?.data;

    if (!data) return "Something went wrong. Please try again.";

    if (typeof data === "string") return data;

    if (data.detail) return data.detail;

    return Object.entries(data)
      .map(([field, messages]) => {
        const message = Array.isArray(messages)
          ? messages.join(" ")
          : String(messages);

        return `${field}: ${message}`;
      })
      .join(" ");
  };

  // Load agents
  useEffect(() => {
    let isMounted = true;

    const fetchAgents = async () => {
      try {
        const response = await api.get("/agents/");

        const data = Array.isArray(response.data)
          ? response.data
          : response.data.results || [];

        if (isMounted) {
          setAgents(data);

          if (data.length > 0) {
            setSelectedAgent(String(data[0].id));
          }
        }
      } catch (err) {
        if (isMounted) {
          setError(getErrorMessage(err));
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchAgents();

    return () => {
      isMounted = false;
    };
  }, []);

  // Load selected agent appearance
  useEffect(() => {
    if (!selectedAgent) return;

    let isMounted = true;

    const fetchAppearance = async () => {
      setLoading(true);
      setError("");
      setSuccess("");

      setWidgetLogo(null);
      setRemoveLogo(false);

      try {
        const response = await api.get(`/agents/${selectedAgent}/`);

        if (!isMounted) return;

        const agent = response.data;

        setAgentName(agent.name || "");
        setOriginalLogo(agent.widget_logo || "");
        setLogoPreview(agent.widget_logo || "");

        setAvatarColor(agent.avatar_color || "#2563EB");
        setThemeColor(agent.theme_color || "#2563EB");
        setChatBackground(agent.chat_background || "#000000");

        setUserMessageColor(
          agent.user_message_color || "#2563EB"
        );

        setBotMessageColor(
          agent.bot_message_color || "#172B48"
        );
      } catch (err) {
        if (isMounted) {
          setError(getErrorMessage(err));
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchAppearance();

    return () => {
      isMounted = false;
    };
  }, [selectedAgent]);

  // Temporary logo preview
  useEffect(() => {
    if (!widgetLogo) return;

    const previewUrl = URL.createObjectURL(widgetLogo);

    setLogoPreview(previewUrl);

    return () => URL.revokeObjectURL(previewUrl);
  }, [widgetLogo]);

  // Select logo
  const handleLogoChange = (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    const allowedTypes = [
      "image/png",
      "image/jpeg",
      "image/webp",
    ];

    if (!allowedTypes.includes(file.type)) {
      setError("Please select a PNG, JPG, or WEBP image.");
      event.target.value = "";
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setError("Logo image size must not exceed 2 MB.");
      event.target.value = "";
      return;
    }

    setError("");
    setSuccess("");
    setWidgetLogo(file);
    setRemoveLogo(false);
  };

  // Remove logo
  const handleRemoveLogo = () => {
    setWidgetLogo(null);
    setLogoPreview("");
    setRemoveLogo(true);

    const fileInput = document.getElementById("appearance-logo");

    if (fileInput) fileInput.value = "";

    setError("");
    setSuccess("");
  };

  // Undo logo removal
  const handleUndoRemove = () => {
    setRemoveLogo(false);
    setLogoPreview(originalLogo);
    setError("");
    setSuccess("");
  };

  // Save appearance
  const handleSave = async () => {
    if (!selectedAgent) return;

    setSaving(true);
    setError("");
    setSuccess("");

    const appearanceData = {
      avatar_color: avatarColor,
      theme_color: themeColor,
      chat_background: chatBackground,
      user_message_color: userMessageColor,
      bot_message_color: botMessageColor,
    };

    try {
      let response;

      if (widgetLogo) {
        const formData = new FormData();

        formData.append("widget_logo", widgetLogo);
        formData.append("avatar_color", avatarColor);
        formData.append("theme_color", themeColor);
        formData.append("chat_background", chatBackground);
        formData.append("user_message_color", userMessageColor);
        formData.append("bot_message_color", botMessageColor);

        response = await api.patch(
          `/agents/${selectedAgent}/`,
          formData
        );
      } else {
        const data = removeLogo
          ? { ...appearanceData, widget_logo: null }
          : appearanceData;

        response = await api.patch(
          `/agents/${selectedAgent}/`,
          data
        );
      }

      const updatedAgent = response.data;
      const updatedLogo = updatedAgent.widget_logo || "";

      setOriginalLogo(updatedLogo);
      setLogoPreview(updatedLogo);
      setWidgetLogo(null);
      setRemoveLogo(false);

      setSuccess("Appearance settings saved successfully.");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleColorChange = (setter) => (event) => {
    setter(event.target.value);
    setSuccess("");
  };

  if (loading && agents.length === 0) {
    return (
      <div className="container-fluid py-4">
        <p className="fp-muted">Loading appearance settings...</p>
      </div>
    );
  }

  return (
    <div className="container-fluid py-4">

      {/* Header */}
      <div className="mb-4">
        <h2 className="fw-bold mb-1">Appearance</h2>

        <p className="fp-muted mb-0">
          Customize the look and feel of your AI agent chatbot.
        </p>
      </div>

      {/* Error */}
      {error && (
        <div className="alert alert-danger">
          {error}
        </div>
      )}

      {/* Success */}
      {success && (
        <div className="alert alert-success">
          {success}
        </div>
      )}

      {agents.length === 0 && !loading ? (
        <div className="fp-panel p-4">
          <h5>No agents found</h5>

          <p className="fp-muted mb-0">
            Create an AI agent first to customize its appearance.
          </p>
        </div>
      ) : (
        <>

          {/* Select AI Agent */}
          <div className="fp-panel p-3 mb-4">
            <label
              htmlFor="appearance-agent"
              className="form-label d-block"
              style={labelStyle}
            >
              Select AI Agent
            </label>

            <select
              id="appearance-agent"
              className="form-select"
              value={selectedAgent}
              onChange={(e) => setSelectedAgent(e.target.value)}
              disabled={loading || saving}
              style={{
                ...inputStyle,
                minHeight: 46,
              }}
            >
              {agents.map((agent) => (
                <option
                  key={agent.id}
                  value={String(agent.id)}
                  style={{
                    backgroundColor: "#101012",
                    color: "#FFFFFF",
                  }}
                >
                  {agent.name}
                </option>
              ))}
            </select>
          </div>

          {loading ? (
            <p className="fp-muted">Loading settings...</p>
          ) : (
            <div className="row g-4">

              {/* Appearance Settings */}
              <div className="col-lg-6">
                <div className="fp-panel p-4 h-100">

                  <h5 className="fw-bold mb-3">
                    Chatbot Customization
                  </h5>

                  {/* Logo */}
                  <div className="mb-4">
                    <label
                      className="form-label fw-semibold"
                      style={{ color: "#FFFFFF" }}
                    >
                      Chatbot Logo
                    </label>

                    <div className="d-flex align-items-center gap-3 flex-wrap">

                      <div
                        className="d-flex align-items-center justify-content-center rounded border"
                        style={{
                          width: 76,
                          height: 76,
                          background: "#111827",
                          overflow: "hidden",
                        }}
                      >
                        {logoPreview ? (
                          <img
                            src={logoPreview}
                            alt="Chatbot logo"
                            style={{
                              width: "100%",
                              height: "100%",
                              objectFit: "contain",
                            }}
                          />
                        ) : (
                          <span
                            className="fw-bold fs-3"
                            style={{ color: avatarColor }}
                          >
                            {agentName.charAt(0).toUpperCase() || "A"}
                          </span>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="appearance-logo"
                          className="btn btn-outline-primary btn-sm mb-2"
                        >
                          {logoPreview ? "Change Logo" : "Upload Logo"}
                        </label>

                        <input
                          id="appearance-logo"
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          className="d-none"
                          onChange={handleLogoChange}
                        />

                        <div className="small fp-muted">
                          PNG, JPG or WEBP. Maximum 2 MB.
                        </div>
                      </div>
                    </div>

                    <div className="mt-3 d-flex gap-2">
                      {logoPreview && (
                        <button
                          type="button"
                          className="btn btn-outline-danger btn-sm"
                          onClick={handleRemoveLogo}
                        >
                          Remove Logo
                        </button>
                      )}

                      {removeLogo && (
                        <button
                          type="button"
                          className="btn btn-outline-secondary btn-sm"
                          onClick={handleUndoRemove}
                        >
                          Undo Remove
                        </button>
                      )}
                    </div>
                  </div>

                  <hr />

                  {/* Avatar Color */}
                  <div className="mb-4">
                    <label
                      htmlFor="avatar-color"
                      className="form-label fw-semibold"
                      style={labelStyle}
                    >
                      Avatar Color
                    </label>

                    <div className="d-flex align-items-center gap-3">
                      <input
                        id="avatar-color"
                        type="color"
                        className="form-control form-control-color"
                        value={avatarColor}
                        onChange={handleColorChange(setAvatarColor)}
                      />

                      <span className="small fp-muted">
                        {avatarColor}
                      </span>
                    </div>
                  </div>

                  {/* Theme Color */}
                  <div className="mb-4">
                    <label
                      htmlFor="theme-color"
                      className="form-label fw-semibold"
                      style={labelStyle}
                    >
                      Theme Color
                    </label>

                    <div className="d-flex align-items-center gap-3">
                      <input
                        id="theme-color"
                        type="color"
                        className="form-control form-control-color"
                        value={themeColor}
                        onChange={handleColorChange(setThemeColor)}
                      />

                      <span className="small fp-muted">
                        {themeColor}
                      </span>
                    </div>
                  </div>

                  {/* Chat Background */}
                  <div className="mb-4">
                    <label
                      htmlFor="chat-background"
                      className="form-label fw-semibold"
                      style={labelStyle}
                    >
                      Chat Background
                    </label>

                    <div className="d-flex align-items-center gap-3">
                      <input
                        id="chat-background"
                        type="color"
                        className="form-control form-control-color"
                        value={chatBackground}
                        onChange={handleColorChange(setChatBackground)}
                      />

                      <span className="small fp-muted">
                        {chatBackground}
                      </span>
                    </div>

                    <button
                      type="button"
                      className="btn btn-outline-secondary btn-sm mt-2"
                      onClick={() => {
                        setChatBackground("#000000");
                        setSuccess("");
                      }}
                    >
                      Set Pure Black
                    </button>
                  </div>

                  <hr />

                  {/* User Message Color */}
                  <div className="mb-4">
                    <label
                      htmlFor="user-message-color"
                      className="form-label fw-semibold"
                      style={labelStyle}
                    >
                      User Message Color
                    </label>

                    <div className="d-flex align-items-center gap-3">
                      <input
                        id="user-message-color"
                        type="color"
                        className="form-control form-control-color"
                        value={userMessageColor}
                        onChange={handleColorChange(setUserMessageColor)}
                      />

                      <span className="small fp-muted">
                        {userMessageColor}
                      </span>
                    </div>

                    <small className="fp-muted">
                      Controls the background color of user messages.
                    </small>
                  </div>

                  {/* Bot Reply Color */}
                  <div className="mb-4">
                    <label
                      htmlFor="bot-message-color"
                      className="form-label fw-semibold"
                      style={labelStyle}
                    >
                      Bot Reply Color
                    </label>

                    <div className="d-flex align-items-center gap-3">
                      <input
                        id="bot-message-color"
                        type="color"
                        className="form-control form-control-color"
                        value={botMessageColor}
                        onChange={handleColorChange(setBotMessageColor)}
                      />

                      <span className="small fp-muted">
                        {botMessageColor}
                      </span>
                    </div>

                    <small className="fp-muted">
                      Controls the background color of AI replies.
                    </small>
                  </div>

                  {/* Save */}
                  <button
                    type="button"
                    className="btn btn-primary w-100"
                    onClick={handleSave}
                    disabled={saving || !selectedAgent}
                  >
                    {saving ? "Saving..." : "Save Changes"}
                  </button>

                </div>
              </div>

              {/* Live Preview */}
              <div className="col-lg-6">
                <div className="fp-panel p-4 h-100">

                  <h5 className="fw-bold mb-3">
                    Live Chatbot Preview
                  </h5>

                  <div
                    className="mx-auto rounded-4 overflow-hidden border"
                    style={{
                      maxWidth: 370,
                      backgroundColor: chatBackground,
                      color: "#FFFFFF",
                      minHeight: 480,
                      boxShadow: "0 10px 35px rgba(0,0,0,0.25)",
                    }}
                  >

                    {/* Chat Header */}
                    <div
                      className="d-flex align-items-center gap-3 p-3"
                      style={{ backgroundColor: themeColor }}
                    >
                      <div
                        className="rounded-circle d-flex align-items-center justify-content-center overflow-hidden"
                        style={{
                          width: 42,
                          height: 42,
                          backgroundColor: avatarColor,
                          flexShrink: 0,
                        }}
                      >
                        {logoPreview ? (
                          <img
                            src={logoPreview}
                            alt="Agent"
                            style={{
                              width: "100%",
                              height: "100%",
                              objectFit: "cover",
                            }}
                          />
                        ) : (
                          <span className="fw-bold text-white">
                            {agentName.charAt(0).toUpperCase() || "A"}
                          </span>
                        )}
                      </div>

                      <div>
                        <div className="fw-semibold text-white">
                          {agentName || "AI Assistant"}
                        </div>

                        <small className="text-white-50">
                          Online
                        </small>
                      </div>
                    </div>

                    {/* Chat Messages */}
                    <div className="p-3 d-flex flex-column gap-3">

                      {/* Bot Message */}
                      <div className="d-flex align-items-start gap-2">
                        <div
                          className="rounded-circle d-flex align-items-center justify-content-center text-white"
                          style={{
                            width: 30,
                            height: 30,
                            minWidth: 30,
                            backgroundColor: avatarColor,
                          }}
                        >
                          <i className="bi bi-robot" />
                        </div>

                        <div
                          className="rounded-3 p-3 small"
                          style={{
                            backgroundColor: botMessageColor,
                            color: "#FFFFFF",
                            maxWidth: "80%",
                          }}
                        >
                          Hello! How can I help you today?
                        </div>
                      </div>

                      {/* User Message */}
                      <div className="d-flex justify-content-end">
                        <div
                          className="rounded-3 p-3 small"
                          style={{
                            backgroundColor: userMessageColor,
                            color: "#FFFFFF",
                            maxWidth: "80%",
                          }}
                        >
                          I need some information.
                        </div>
                      </div>

                      {/* Bot Reply */}
                      <div className="d-flex align-items-start gap-2">
                        <div
                          className="rounded-circle d-flex align-items-center justify-content-center text-white"
                          style={{
                            width: 30,
                            height: 30,
                            minWidth: 30,
                            backgroundColor: avatarColor,
                          }}
                        >
                          <i className="bi bi-robot" />
                        </div>

                        <div
                          className="rounded-3 p-3 small"
                          style={{
                            backgroundColor: botMessageColor,
                            color: "#FFFFFF",
                            maxWidth: "80%",
                          }}
                        >
                          Sure! I'm here to assist you.
                        </div>
                      </div>

                    </div>

                    {/* Message Input Preview */}
                    <div
                      className="p-3 mt-auto"
                      style={{
                        position: "absolute",
                        visibility: "hidden",
                      }}
                    />

                    <div className="p-3 mt-5">
                      <div
                        className="d-flex align-items-center rounded-pill px-3 py-2"
                        style={{
                          backgroundColor: "#1F2937",
                          border: "1px solid #374151",
                        }}
                      >
                        <span className="small text-white-50 flex-grow-1">
                          Type your message...
                        </span>

                        <i
                          className="bi bi-send-fill"
                          style={{ color: themeColor }}
                        />
                      </div>

                      <div className="text-center mt-2">
                        <small className="text-white-50">
                          Powered by FlowPilot AI
                        </small>
                      </div>
                    </div>

                  </div>

                  <p className="fp-muted small mt-3 mb-0">
                    Preview updates automatically as you change the settings.
                  </p>

                </div>
              </div>

            </div>
          )}
        </>
      )}
    </div>
  );
}

export default Appearance;
