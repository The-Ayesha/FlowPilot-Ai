
import { useState } from "react";

import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";

import { useAuth } from "../context/AuthContext";

import BrandLogo from "../components/BrandLogo";

import "../dashboard-theme.css";

function MainLayout() {
  const { user, logout } = useAuth();

  const navigate = useNavigate();

  const location = useLocation();

  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navigationItems = [
    { label: "Home", path: "/dashboard", icon: "bi-house-door" },

    { label: "Organizations", path: "/organizations", icon: "bi-building" },

    { label: "AI Agents", path: "/agents", icon: "bi-robot" },

    {
      label: "Conversations",
      path: "/conversations",
      icon: "bi-chat-left-text",
    },

    { label: "Usage", path: "/usage", icon: "bi-bar-chart" },

    { label: "Billing", path: "/billing", icon: "bi-credit-card" },

    { label: "Integrations", path: "/integrations", icon: "bi-plug" },

    { label: "Appearance", path: "/appearance", icon: "bi-palette" },
  ];

  const currentPage =
    navigationItems.find(
      (item) =>
        location.pathname === item.path ||
        location.pathname.startsWith(`${item.path}/`)
    )?.label ||
    (location.pathname.startsWith("/profile")
      ? "My Profile"
      : location.pathname.startsWith("/change-password")
        ? "Change Password"
        : location.pathname.startsWith("/agents/")
          ? "Agent Studio"
          : "Workspace");

  const closeMenus = () => {
    setProfileMenuOpen(false);
    setMobileMenuOpen(false);
  };

  const handleLogout = async () => {
    closeMenus();

    try {
      await logout();
    } finally {
      navigate("/login");
    }
  };

  const renderAccountMenu = () => (
    <div
      className="fp-profile-menu position-absolute rounded-3 p-2"
      style={{
        bottom: "calc(100% + 8px)",
        left: 0,
        right: 0,
        zIndex: 1080,
        background: "#19191c",
        border: "1px solid #48484F",
        boxShadow: "0 12px 30px rgba(0, 0, 0, 0.45)",
      }}
    >
      <button
        type="button"
        className="fp-account-menu-item"
        onClick={() => {
          closeMenus();
          navigate("/profile");
        }}
      >
        <i className="bi bi-person me-2" aria-hidden="true" />
        My Profile
      </button>

      <button
        type="button"
        className="fp-account-menu-item"
        onClick={() => {
          closeMenus();
          navigate("/change-password");
        }}
      >
        <i className="bi bi-shield-lock me-2" aria-hidden="true" />
        Change Password
      </button>

      <div
        className="my-2"
        style={{ borderTop: "1px solid #303035" }}
      />

      <button
        type="button"
        className="fp-account-menu-item fp-account-logout"
        onClick={handleLogout}
      >
        <i className="bi bi-box-arrow-right me-2" aria-hidden="true" />
        Logout
      </button>
    </div>
  );

  const renderSidebar = () => (
    <div className="fp-sidebar-inner d-flex flex-column h-100">
      <div className="px-3 py-3 border-bottom fp-brand-area">
        <div className="d-flex align-items-center gap-2">
          <div className="fp-sidebar-logo flex-shrink-0">
            <BrandLogo size={36} />
          </div>

          <div className="fp-brand-copy min-w-0">
            <h5 className="fp-brand fw-bold mb-0">FlowPilot AI</h5>
            <small className="fp-brand-subtitle">AI Agent Studio</small>
          </div>
        </div>
      </div>

      <div className="px-3 pt-4">
        <small className="fp-section-label text-uppercase fw-semibold px-2">
          Workspace
        </small>

        <nav className="nav flex-column gap-1 mt-3">
          {navigationItems.map((item) => {
            const itemIsActive =
              location.pathname === item.path ||
              location.pathname.startsWith(`${item.path}/`);

            return (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={closeMenus}
                className={`nav-link fp-nav-link ${
                  itemIsActive ? "active" : ""
                }`}
              >
                <i className={`bi ${item.icon} fs-5`} aria-hidden="true" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="mt-auto p-3">
        <div className="fp-workspace-card rounded-3 p-3 mb-3">
          <div className="d-flex align-items-center gap-2 mb-2">
            <i className="bi bi-stars fp-accent" aria-hidden="true" />
            <span className="fw-semibold small">AI Workspace</span>
          </div>

          <p className="fp-muted small mb-0">
            Manage your AI agents, knowledge bases, and workspace activity.
          </p>
        </div>

        <div className="position-relative">
          {profileMenuOpen && (
            <>
              <button
                type="button"
                className="fp-menu-backdrop"
                aria-label="Close account menu"
                onClick={() => setProfileMenuOpen(false)}
              />

              {renderAccountMenu()}
            </>
          )}

          <button
            type="button"
            className="btn fp-account-button w-100 text-start p-2 rounded-3"
            onClick={() => setProfileMenuOpen((open) => !open)}
            aria-expanded={profileMenuOpen}
            aria-label="Open account menu"
          >
            <div className="d-flex align-items-center gap-2">
              <div className="fp-avatar rounded-circle d-flex align-items-center justify-content-center fw-bold">
                {(user?.first_name || user?.email || "U")
                  .charAt(0)
                  .toUpperCase()}
              </div>

              <div className="flex-grow-1 overflow-hidden">
                <div className="fp-account-name fw-semibold small text-truncate">
                  {user?.first_name || user?.username || "My Account"}
                </div>

                <div className="fp-muted text-truncate fp-email">
                  {user?.email || ""}
                </div>
              </div>

              <i
                className={`bi ${
                  profileMenuOpen ? "bi-chevron-up" : "bi-chevron-down"
                } fp-muted`}
                aria-hidden="true"
              />
            </div>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="fp-dashboard min-vh-100">
      <style>{`
        .fp-account-menu-item {
          display: flex;
          align-items: center;
          width: 100%;
          padding: 11px 12px;
          border: 0;
          border-radius: 7px;
          background: transparent;
          color: #F3F4F6 !important;
          text-align: left;
          font-size: 14px;
          font-weight: 500;
          text-decoration: none;
          cursor: pointer;
        }

        .fp-account-menu-item i {
          color: #00D6A0;
          font-size: 16px;
        }

        .fp-account-menu-item:hover,
        .fp-account-menu-item:focus-visible {
          background: rgba(0, 214, 160, 0.12) !important;
          color: #00D6A0 !important;
          outline: none;
        }

        .fp-account-menu-item:hover i,
        .fp-account-menu-item:focus-visible i {
          color: #00D6A0;
        }

        .fp-account-menu-item.fp-account-logout,
        .fp-account-menu-item.fp-account-logout i {
          color: #FF858E !important;
        }

        .fp-account-menu-item.fp-account-logout:hover {
          background: rgba(220, 53, 69, 0.12) !important;
        }
      `}</style>

      <div className="d-flex min-vh-100">
        {/* Desktop Sidebar */}
        <aside className="d-none d-lg-flex flex-column fp-sidebar border-end">
          {renderSidebar()}
        </aside>

        {/* Mobile Sidebar */}
        {mobileMenuOpen && (
          <>
            <button
              type="button"
              className="fp-mobile-backdrop d-lg-none"
              onClick={closeMenus}
              aria-label="Close navigation"
            />

            <aside className="fp-mobile-sidebar fp-sidebar d-flex flex-column d-lg-none">
              {renderSidebar()}
            </aside>
          </>
        )}

        {/* Main Workspace */}
        <div className="fp-main flex-grow-1 d-flex flex-column min-vh-100">
          <header className="fp-header sticky-top border-bottom">
            <div className="d-flex align-items-center justify-content-between px-3 px-md-4 py-3">
              <div className="d-flex align-items-center gap-3">
                <button
                  type="button"
                  className="btn fp-icon-button d-lg-none"
                  onClick={() => setMobileMenuOpen((open) => !open)}
                  aria-label="Toggle navigation"
                  aria-expanded={mobileMenuOpen}
                >
                  <i className="bi bi-list fs-5" aria-hidden="true" />
                </button>

                <div>
                  <h5 className="fp-page-title fw-bold mb-0">
                    {currentPage}
                  </h5>

                  <small className="fp-header-subtitle d-none d-sm-block">
                    Manage your FlowPilot AI workspace
                  </small>
                </div>
              </div>

              {/* Header Right Side: Workspace Badge Only */}
              <div className="d-flex align-items-center">
                <span className="fp-workspace-badge rounded-pill px-3 py-2 d-inline-flex align-items-center gap-2">
                  <i className="bi bi-stars" aria-hidden="true" />
                  AI Workspace
                </span>
              </div>
            </div>
          </header>

          <main
            className="fp-content flex-grow-1 p-3 p-md-4"
            onClick={() => {
              if (profileMenuOpen) {
                setProfileMenuOpen(false);
              }
            }}
          >
            <Outlet />
          </main>

          {/* Single Centered Footer */}
          <footer
            className="fp-footer border-top text-center px-3 py-3"
            style={{ width: "100%" }}
          >
            <small>&copy; 2026 FlowPilot AI. All rights reserved.</small>
          </footer>
        </div>
      </div>
    </div>
  );
}

export default MainLayout;
