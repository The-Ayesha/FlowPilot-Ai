function AlertMessage({ type = "error", message, onClose }) {
  if (!message) return null;

  const isSuccess = type === "success";

  return (
    <div
      className={`fp-alert ${
        isSuccess ? "fp-alert-success" : "fp-alert-error"
      } d-flex align-items-start gap-2`}
      role={isSuccess ? "status" : "alert"}
    >
      <i
        className={`bi ${
          isSuccess ? "bi-check-circle-fill" : "bi-exclamation-circle-fill"
        }`}
        style={{ marginTop: "2px" }}
      />

      <div className="flex-grow-1">{message}</div>

      {onClose && (
        <button
          type="button"
          className="btn-close"
          aria-label="Close"
          onClick={onClose}
        />
      )}
    </div>
  );
}

export default AlertMessage;