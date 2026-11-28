import { FormEvent, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

import { resetPassword } from "../api/client";
import "../styles/Login.css";

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState(token ? "" : "This password reset link is invalid or has expired.");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage("");
    setError("");

    if (!token) {
      setError("This password reset link is invalid or has expired.");
      return;
    }
    if (password !== confirmPassword) {
      setError("The passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      const result = await resetPassword(token, password);
      setMessage(result.message);
    } catch {
      setError("Could not update the password. The link may have expired; request a new one and try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="login">
      <section className="panel">
        <div className="brand">
          <span className="input-icon">🎓</span>
          <span>Degree Progress Tracker</span>
        </div>

        <h1>Choose a new password</h1>
        <p className="subtitle">Your reset link is valid for 30 minutes.</p>

        <form className="form" onSubmit={handleSubmit}>
          {message && (
            <p className="success" role="status">
              {message} <Link to="/login">Sign in</Link>
            </p>
          )}
          {error && <p className="error" role="alert">{error}</p>}

          <label htmlFor="password">New password</label>
          <div className="input-shell">
            <span className="input-icon">🔒</span>
            <input
              id="password"
              type="password"
              autoComplete="new-password"
              minLength={8}
              maxLength={128}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </div>

          <label htmlFor="confirm-password">Confirm new password</label>
          <div className="input-shell">
            <span className="input-icon">🔒</span>
            <input
              id="confirm-password"
              type="password"
              autoComplete="new-password"
              minLength={8}
              maxLength={128}
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              required
            />
          </div>

          <button type="submit" disabled={submitting || !token || Boolean(message)}>
            {submitting ? "Updating..." : "Update password"}
          </button>
          <Link className="form-link" to="/login">
            Back to sign in
          </Link>
        </form>
      </section>
    </main>
  );
}
