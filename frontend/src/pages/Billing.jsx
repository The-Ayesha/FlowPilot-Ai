
import { useCallback, useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import api from "../api/axios";

function Billing() {
  const navigate = useNavigate();
  const location = useLocation();

  const [plans, setPlans] = useState([]);
  const [organizations, setOrganizations] = useState([]);
  const [subscriptions, setSubscriptions] = useState([]);
  const [history, setHistory] = useState([]);

  const [organizationId, setOrganizationId] = useState("");
  const [selectedPlan, setSelectedPlan] = useState(null);

  const [loading, setLoading] = useState(true);
  const [requesting, setRequesting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const getErrorMessage = (err) => {
    const data = err.response?.data;

    if (!data) {
      return err.request
        ? "Unable to connect to the server. Please try again."
        : "Something went wrong. Please try again.";
    }

    if (typeof data === "string") return data;
    if (data.detail) return data.detail;

    if (data.non_field_errors?.length) {
      return data.non_field_errors[0];
    }

    const firstField = Object.values(data).flat()[0];

    return typeof firstField === "string"
      ? firstField
      : "Unable to complete your request. Please try again.";
  };

  const getList = (data) => {
    if (Array.isArray(data)) return data;
    if (Array.isArray(data?.results)) return data.results;
    return [];
  };

  const getPlanLimits = (plan) => {
    const name = String(plan.name || "").trim().toLowerCase();

    if (name === "free") return { agents: 1, requests: 10 };
    if (name === "pro") return { agents: 2, requests: 20 };
    if (name === "business") return { agents: 0, requests: 0 };

    return {
      agents: Number(plan.max_agents ?? 0),
      requests: Number(plan.max_monthly_requests ?? 0),
    };
  };

  // Supports either a numeric organization ID or a nested organization object.
  const getOrganizationId = (record) => {
    const organization =
      record?.organization_id ?? record?.organization;

    if (organization && typeof organization === "object") {
      return organization.id;
    }

    return organization;
  };

  const getSelectedOrganizationSubscriptions = () =>
    subscriptions.filter(
      (subscription) =>
        String(getOrganizationId(subscription)) === String(organizationId)
    );

  const getPlanState = (plan) => {
    const organizationSubscriptions =
      getSelectedOrganizationSubscriptions();

    const planName = String(plan.name || "").trim().toLowerCase();

    const matchingSubscriptions = organizationSubscriptions.filter(
      (subscription) =>
        String(subscription.plan_name || "").trim().toLowerCase() ===
        planName
    );

    const active = matchingSubscriptions.find(
      (subscription) => subscription.status?.toLowerCase() === "active"
    );

    const pending = matchingSubscriptions.find(
      (subscription) => subscription.status?.toLowerCase() === "pending"
    );

    const cancelledOrFailed = matchingSubscriptions.find((subscription) =>
      ["cancelled", "failed", "expired"].includes(
        subscription.status?.toLowerCase()
      )
    );

    return {
      active,
      pending,
      cancelledOrFailed,
    };
  };

  const loadBillingData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const results = await Promise.allSettled([
        api.get("/billing/plans/"),
        api.get("/organizations/"),
        api.get("/billing/subscriptions/"),
        api.get("/billing/history/"),
      ]);

      const [plansResult, orgsResult, subscriptionsResult, historyResult] =
        results;

      if (plansResult.status === "fulfilled") {
        setPlans(getList(plansResult.value.data));
      } else {
        throw plansResult.reason;
      }

      if (orgsResult.status === "fulfilled") {
        const orgs = getList(orgsResult.value.data);
        setOrganizations(orgs);

        setOrganizationId((currentId) => {
          if (orgs.some((org) => String(org.id) === String(currentId))) {
            return currentId;
          }

          return orgs.length ? String(orgs[0].id) : "";
        });
      } else {
        setOrganizations([]);
      }

      if (subscriptionsResult.status === "fulfilled") {
        setSubscriptions(getList(subscriptionsResult.value.data));
      } else {
        setSubscriptions([]);
      }

      if (historyResult.status === "fulfilled") {
        setHistory(getList(historyResult.value.data));
      } else {
        setHistory([]);
      }
    } catch (err) {
      console.error("Billing Load Error:", err);
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBillingData();
  }, [loadBillingData]);

  // Handle Stripe Checkout return.
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const paymentStatus = params.get("payment");

    if (!paymentStatus) return;

    setError("");

    if (paymentStatus === "success") {
      setSuccess(
        "Checkout completed. Your subscription will appear once Stripe confirms the payment."
      );
    } else if (paymentStatus === "cancelled") {
      setSuccess(
        "Checkout was cancelled. Your pending payment can be resumed whenever you are ready."
      );
    }

    navigate("/billing", { replace: true });
    loadBillingData();
  }, [location.search, navigate, loadBillingData]);

  const handleRequestPlan = async (plan) => {
    if (!organizationId) {
      setError("Please create or select an organization first.");
      setSuccess("");
      return;
    }

    const isFreePlan = Number(plan.price) === 0;
    const planState = getPlanState(plan);

    // Free plan does not require payment, so never show payment actions for it.
    const actionLabel =
      !isFreePlan && planState.pending
        ? "resume the pending checkout"
        : !isFreePlan && planState.cancelledOrFailed
          ? "retry payment"
          : isFreePlan
            ? "activate the Free plan"
            : "continue to Stripe Checkout";

    const confirmed = window.confirm(
      `Do you want to ${actionLabel} for the ${plan.name} plan?`
    );

    if (!confirmed) return;

    setRequesting(true);
    setSelectedPlan(plan.id);
    setError("");
    setSuccess("");

    try {
      const response = await api.post(
        "/billing/subscriptions/request/",
        {
          organization: Number(organizationId),
          plan: plan.id,
        }
      );

      const responseData = response.data;

      if (responseData?.checkout_url) {
        window.location.assign(responseData.checkout_url);
        return;
      }

      if (
        isFreePlan ||
        responseData?.status === "active" ||
        responseData?.subscription?.status === "active"
      ) {
        setSuccess(
          `The ${plan.name} plan has been activated successfully for your organization.`
        );
      } else {
        setSuccess(
          responseData?.message ||
            `Your ${plan.name} subscription request has been submitted.`
        );
      }

      await loadBillingData();
    } catch (err) {
      console.error("Subscription Request Error:", err);
      setError(getErrorMessage(err));
    } finally {
      setRequesting(false);
      setSelectedPlan(null);
    }
  };

  const getButtonLabel = (plan) => {
    const state = getPlanState(plan);
    const isFreePlan = Number(plan.price) === 0;

    if (state.active) return "Current Plan";

    // Only paid plans can have a pending or failed payment.
    if (!isFreePlan && state.pending) return "Resume Payment";
    if (!isFreePlan && state.cancelledOrFailed) return "Retry Payment";

    return isFreePlan
      ? "Activate Free Plan"
      : "Continue to Checkout";
  };

  const formatPrice = (price) => {
    const amount = Number(price);

    return Number.isFinite(amount)
      ? `$${amount.toLocaleString("en-US", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })}`
      : "$0.00";
  };

  const formatDate = (date) => {
    if (!date) return "Not available";

    const parsedDate = new Date(date);

    return Number.isNaN(parsedDate.getTime())
      ? "Not available"
      : parsedDate.toLocaleDateString();
  };

  const formatLimit = (value) => {
    const limit = Number(value);

    return limit === 0 || !Number.isFinite(limit)
      ? "Unlimited"
      : limit.toLocaleString("en-US");
  };

  const statusClass = (status) => {
    const classes = {
      active: {
        background: "rgba(0, 214, 160, 0.12)",
        color: "#00D6A0",
        border: "1px solid rgba(0, 214, 160, 0.25)",
      },
      pending: {
        background: "rgba(255, 193, 7, 0.12)",
        color: "#FFD166",
        border: "1px solid rgba(255, 193, 7, 0.25)",
      },
      expired: {
        background: "#303035",
        color: "#C4C4CC",
        border: "1px solid #48484F",
      },
      cancelled: {
        background: "rgba(220, 53, 69, 0.12)",
        color: "#FF858E",
        border: "1px solid rgba(220, 53, 69, 0.25)",
      },
      paid: {
        background: "rgba(0, 214, 160, 0.12)",
        color: "#00D6A0",
        border: "1px solid rgba(0, 214, 160, 0.25)",
      },
      failed: {
        background: "rgba(220, 53, 69, 0.12)",
        color: "#FF858E",
        border: "1px solid rgba(220, 53, 69, 0.25)",
      },
      refunded: {
        background: "rgba(91, 156, 255, 0.12)",
        color: "#79B8FF",
        border: "1px solid rgba(91, 156, 255, 0.25)",
      },
    };

    return (
      classes[status?.toLowerCase()] || {
        background: "#303035",
        color: "#C4C4CC",
        border: "1px solid #48484F",
      }
    );
  };

  const panelStyle = {
    background: "#19191c",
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
    background: "#00D6A0",
    border: "1px solid #00D6A0",
    color: "#101012",
    borderRadius: "8px",
    fontWeight: 600,
  };

  const secondaryButtonStyle = {
    background: "#303035",
    border: "1px solid #48484F",
    color: "#FFFFFF",
    borderRadius: "8px",
  };

  const tableHeaderStyle = {
    background: "#202023",
    color: "#C4C4CC",
    borderBottom: "1px solid #303035",
    whiteSpace: "nowrap",
  };

  const tableCellStyle = {
    background: "#19191c",
    color: "#E5E7EB",
    borderBottom: "1px solid #303035",
    verticalAlign: "middle",
  };

  return (
    <div className="fp-dashboard container-fluid py-4">
      {/* Page Header */}
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <div>
          <div
            className="small fw-semibold text-uppercase mb-2"
            style={{ color: "#00D6A0", letterSpacing: "1.5px" }}
          >
            AI WORKSPACE
          </div>

          <h1 className="h2 fw-bold text-white mb-2">Billing</h1>

          <p className="fp-muted mb-0">
            Manage subscription plans and view billing activity.
          </p>
        </div>

        <div className="d-flex flex-wrap align-items-center gap-2">
          <button
            type="button"
            className="btn d-flex align-items-center justify-content-center gap-2 px-3"
            onClick={() => navigate("/dashboard")}
            style={{ ...secondaryButtonStyle, height: "48px" }}
          >
            <i className="bi bi-arrow-left" />
            Back to Dashboard
          </button>

          <button
            type="button"
            className="btn d-flex align-items-center justify-content-center gap-2 px-3"
            onClick={loadBillingData}
            disabled={loading || requesting}
            style={{
              ...primaryButtonStyle,
              height: "48px",
              opacity: loading || requesting ? 0.65 : 1,
            }}
          >
            <i className="bi bi-arrow-clockwise" />
            Refresh
          </button>
        </div>
      </div>

      {/* Notifications */}
      {error && (
        <div
          className="d-flex align-items-start gap-2 p-3 mb-3"
          role="alert"
          style={{
            background: "rgba(220, 53, 69, 0.10)",
            border: "1px solid rgba(220, 53, 69, 0.3)",
            borderRadius: "10px",
            color: "#FF858E",
          }}
        >
          <i className="bi bi-exclamation-circle-fill mt-1" />
          <div className="flex-grow-1">{error}</div>
          <button
            type="button"
            className="btn-close btn-close-white"
            aria-label="Close"
            onClick={() => setError("")}
          />
        </div>
      )}

      {success && (
        <div
          className="d-flex align-items-start gap-2 p-3 mb-3"
          role="status"
          style={{
            background: "rgba(0, 214, 160, 0.08)",
            border: "1px solid rgba(0, 214, 160, 0.25)",
            borderRadius: "10px",
            color: "#00D6A0",
          }}
        >
          <i className="bi bi-check-circle-fill mt-1" />
          <div className="flex-grow-1">{success}</div>
          <button
            type="button"
            className="btn-close btn-close-white"
            aria-label="Close"
            onClick={() => setSuccess("")}
          />
        </div>
      )}

      {/* Loading State */}
      {loading ? (
        <div className="p-5 text-center" style={panelStyle}>
          <div
            className="spinner-border mb-3"
            role="status"
            aria-label="Loading billing information"
            style={{ color: "#00D6A0" }}
          />
          <h2 className="h5 fw-semibold text-white">
            Loading billing information...
          </h2>
          <p className="fp-muted mb-0">
            Please wait while your plans and billing records load.
          </p>
        </div>
      ) : (
        <>
          {/* Organization Selector */}
          <div className="p-4 mb-4" style={panelStyle}>
            <div className="d-flex align-items-center gap-3 mb-3">
              <div
                className="d-flex align-items-center justify-content-center rounded-3 flex-shrink-0"
                style={{
                  width: "44px",
                  height: "44px",
                  background: "rgba(0, 214, 160, 0.10)",
                  color: "#00D6A0",
                }}
              >
                <i className="bi bi-building fs-5" />
              </div>

              <div>
                <h2 className="h5 fw-bold text-white mb-1">
                  Select Organization
                </h2>
                <p className="small fp-muted mb-0">
                  Choose which organization will use the selected plan.
                </p>
              </div>
            </div>

            <label
              htmlFor="billing-organization"
              className="form-label fw-semibold text-white"
            >
              Organization
            </label>

            <select
              id="billing-organization"
              className="form-select"
              style={inputStyle}
              value={organizationId}
              onChange={(event) => {
                setOrganizationId(event.target.value);
                setError("");
                setSuccess("");
              }}
              disabled={organizations.length === 0 || requesting}
            >
              <option value="">Choose an organization</option>
              {organizations.map((organization) => (
                <option key={organization.id} value={organization.id}>
                  {organization.name} (ID: {organization.id})
                </option>
              ))}
            </select>

            {organizations.length === 0 && (
              <div className="mt-3">
                <p className="fp-muted mb-3">
                  Create an organization before requesting a subscription.
                </p>
                <button
                  type="button"
                  className="btn px-3 py-2"
                  onClick={() => navigate("/organizations/create")}
                  style={primaryButtonStyle}
                >
                  <i className="bi bi-plus-lg me-2" />
                  Create Organization
                </button>
              </div>
            )}
          </div>

          {/* Selected Organization Subscription */}
          {organizationId && (
            <div className="mb-4">
              {getSelectedOrganizationSubscriptions()
                .filter((subscription) =>
                  ["active", "pending"].includes(
                    subscription.status?.toLowerCase()
                  )
                )
                .map((subscription) => (
                  <div
                    key={subscription.id}
                    className="d-flex flex-wrap align-items-center justify-content-between gap-2 p-3 mb-2"
                    style={panelStyle}
                  >
                    <div>
                      <div className="text-white fw-semibold">
                        {subscription.plan_name || "Subscription"} Plan
                      </div>
                      <div className="small fp-muted">
                        Subscription #{subscription.id}
                      </div>
                    </div>

                    <span
                      className="badge rounded-pill px-3 py-2"
                      style={statusClass(subscription.status)}
                    >
                      {subscription.status}
                    </span>
                  </div>
                ))}
            </div>
          )}

          {/* Available Plans */}
          <section className="mb-5">
            <div className="mb-3">
              <h2 className="h4 fw-bold text-white mb-1">Available Plans</h2>
              <p className="fp-muted mb-0">
                Choose a plan for your selected organization.
              </p>
            </div>

            {plans.length === 0 ? (
              <div
                className="p-4"
                style={{ ...panelStyle, color: "#C4C4CC" }}
              >
                <i className="bi bi-info-circle me-2" />
                No active subscription plans are currently available.
              </div>
            ) : (
              <div className="row g-3">
                {plans.map((plan) => {
                  const isFreePlan = Number(plan.price) === 0;
                  const limits = getPlanLimits(plan);
                  const planState = getPlanState(plan);

                  const isCurrentPlan = Boolean(planState.active);
                  const isPending = Boolean(planState.pending);

                  const buttonLabel = getButtonLabel(plan);

                  return (
                    <div className="col-12 col-md-6 col-xl-4" key={plan.id}>
                      <div
                        className="h-100 d-flex flex-column p-4"
                        style={{
                          ...panelStyle,
                          borderColor: isCurrentPlan
                            ? "#00D6A0"
                            : "#3B4542",
                        }}
                      >
                        <div className="mb-3">
                          <span
                            className="badge rounded-pill mb-3 px-3 py-2"
                            style={{
                              background: "rgba(0, 214, 160, 0.10)",
                              color: "#00D6A0",
                              border: "1px solid rgba(0, 214, 160, 0.2)",
                            }}
                          >
                            <i className="bi bi-stars me-2" />
                            Subscription Plan
                          </span>

                          <h3 className="h4 fw-bold text-white mb-2">
                            {plan.name}
                          </h3>

                          <div className="d-flex align-items-baseline gap-2">
                            <span className="display-6 fw-bold text-white text-break">
                              {formatPrice(plan.price)}
                            </span>
                          </div>

                          <p className="small fp-muted mb-0">
                            per {plan.duration_days} days
                          </p>
                        </div>

                        <p className="fp-muted">
                          {plan.description || "Subscription plan details."}
                        </p>

                        <hr
                          style={{ borderColor: "#303035", opacity: 1 }}
                        />

                        <ul className="list-unstyled mb-4">
                          <li className="d-flex align-items-start gap-2 mb-3">
                            <i
                              className="bi bi-robot mt-1"
                              style={{ color: "#00D6A0" }}
                            />
                            <span className="text-white">
                              <strong>{formatLimit(limits.agents)}</strong>{" "}
                              chatbot{limits.agents === 1 ? "" : "s"}
                            </span>
                          </li>

                          <li className="d-flex align-items-start gap-2 mb-3">
                            <i
                              className="bi bi-chat-dots mt-1"
                              style={{ color: "#00D6A0" }}
                            />
                            <span className="text-white">
                              <strong>{formatLimit(limits.requests)}</strong>{" "}
                              monthly requests
                            </span>
                          </li>

                          <li className="d-flex align-items-start gap-2">
                            <i
                              className="bi bi-calendar-check mt-1"
                              style={{ color: "#00D6A0" }}
                            />
                            <span className="text-white">
                              {plan.duration_days} days duration
                            </span>
                          </li>
                        </ul>

                        <div className="mt-auto">
                          {isPending && (
                            <p className="small mb-2" style={{ color: "#FFD166" }}>
                              <i className="bi bi-clock-history me-1" />
                              Payment is pending. You can resume checkout.
                            </p>
                          )}

                          {!isFreePlan &&
                            planState.cancelledOrFailed &&
                            !isPending && (
                              <p className="small mb-2" style={{ color: "#FF858E" }}>
                                Previous payment was not completed.
                              </p>
                            )}

                          <button
                            type="button"
                            className="btn w-100 py-2"
                            style={{
                              ...(isCurrentPlan
                                ? secondaryButtonStyle
                                : primaryButtonStyle),
                              opacity:
                                requesting ||
                                !organizationId ||
                                organizations.length === 0 ||
                                isCurrentPlan
                                  ? 0.65
                                  : 1,
                            }}
                            disabled={
                              requesting ||
                              !organizationId ||
                              organizations.length === 0 ||
                              isCurrentPlan
                            }
                            onClick={() => handleRequestPlan(plan)}
                          >
                            {requesting && selectedPlan === plan.id ? (
                              <>
                                <span
                                  className="spinner-border spinner-border-sm me-2"
                                  role="status"
                                  aria-label="Processing request"
                                />
                                Processing...
                              </>
                            ) : (
                              <>
                                <i
                                  className={`bi ${
                                    isCurrentPlan
                                      ? "bi-check-circle"
                                      : isPending
                                        ? "bi-arrow-repeat"
                                        : !isFreePlan && planState.cancelledOrFailed
                                          ? "bi-arrow-clockwise"
                                          : isFreePlan
                                            ? "bi-check-circle"
                                            : "bi-credit-card"
                                  } me-2`}
                                />
                                {buttonLabel}
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Subscriptions */}
          <section className="mb-5">
            <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
              <h2 className="h4 fw-bold text-white mb-0">Subscriptions</h2>
              <span className="small fp-muted">
                {subscriptions.length} record
                {subscriptions.length !== 1 ? "s" : ""}
              </span>
            </div>

            {subscriptions.length === 0 ? (
              <div className="p-4 text-center" style={panelStyle}>
                <i
                  className="bi bi-receipt fs-2"
                  style={{ color: "#00D6A0" }}
                />
                <p className="fp-muted mt-2 mb-0">
                  No subscriptions found.
                </p>
              </div>
            ) : (
              <div style={{ ...panelStyle, overflow: "hidden" }}>
                <div className="table-responsive">
                  <table className="table table-hover align-middle mb-0">
                    <thead>
                      <tr>
                        <th className="px-3 py-3" style={tableHeaderStyle}>
                          Plan
                        </th>
                        <th className="py-3" style={tableHeaderStyle}>
                          Organization
                        </th>
                        <th className="py-3" style={tableHeaderStyle}>
                          Status
                        </th>
                        <th className="py-3" style={tableHeaderStyle}>
                          Start Date
                        </th>
                        <th className="py-3" style={tableHeaderStyle}>
                          End Date
                        </th>
                      </tr>
                    </thead>

                    <tbody>
                      {subscriptions.map((subscription) => (
                        <tr key={subscription.id}>
                          <td
                            className="px-3 fw-semibold"
                            style={tableCellStyle}
                          >
                            {subscription.plan_name || "Plan"}
                          </td>

                          <td style={tableCellStyle}>
                            {subscription.organization_name || "Organization"}
                          </td>

                          <td style={tableCellStyle}>
                            <span
                              className="badge rounded-pill px-3 py-2"
                              style={statusClass(subscription.status)}
                            >
                              {subscription.status || "Unknown"}
                            </span>
                          </td>

                          <td className="text-nowrap" style={tableCellStyle}>
                            {formatDate(subscription.start_date)}
                          </td>

                          <td className="text-nowrap" style={tableCellStyle}>
                            {formatDate(subscription.end_date)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </section>

          {/* Billing History */}
          <section className="mb-4">
            <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
              <h2 className="h4 fw-bold text-white mb-0">Billing History</h2>
              <span className="small fp-muted">
                {history.length} record{history.length !== 1 ? "s" : ""}
              </span>
            </div>

            {history.length === 0 ? (
              <div className="p-4 text-center" style={panelStyle}>
                <i
                  className="bi bi-clock-history fs-2"
                  style={{ color: "#00D6A0" }}
                />
                <p className="fp-muted mt-2 mb-0">
                  No billing records found.
                </p>
              </div>
            ) : (
              <div style={{ ...panelStyle, overflow: "hidden" }}>
                <div className="table-responsive">
                  <table className="table table-hover align-middle mb-0">
                    <thead>
                      <tr>
                        <th className="px-3 py-3" style={tableHeaderStyle}>
                          Date
                        </th>
                        <th className="py-3" style={tableHeaderStyle}>
                          Organization
                        </th>
                        <th className="py-3" style={tableHeaderStyle}>
                          Description
                        </th>
                        <th className="py-3" style={tableHeaderStyle}>
                          Amount
                        </th>
                        <th className="py-3" style={tableHeaderStyle}>
                          Status
                        </th>
                      </tr>
                    </thead>

                    <tbody>
                      {history.map((record) => (
                        <tr key={record.id}>
                          <td
                            className="px-3 text-nowrap"
                            style={tableCellStyle}
                          >
                            {formatDate(record.created_at)}
                          </td>

                          <td style={tableCellStyle}>
                            {record.organization_name || "Organization"}
                          </td>

                          <td style={tableCellStyle}>
                            {record.description ||
                              record.subscription_plan ||
                              "Billing record"}
                          </td>

                          <td
                            className="fw-semibold text-nowrap"
                            style={tableCellStyle}
                          >
                            {formatPrice(record.amount)}{" "}
                            {record.currency || "USD"}
                          </td>

                          <td style={tableCellStyle}>
                            <span
                              className="badge rounded-pill px-3 py-2"
                              style={statusClass(record.status)}
                            >
                              {record.status || "Unknown"}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}

export default Billing;
