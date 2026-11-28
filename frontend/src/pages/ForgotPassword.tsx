import { FormEvent, useState } from "react";
import { Link } from "react-router-dom";

import { requestPasswordReset } from "../api/client";
import "../styles/Login.css";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage("");
    setError("");
    setSubmitting(true);

    try {
      const result = await requestPasswordReset(email);
      setMessage(result.message);
    } catch {
      setError("Could not process the request right now. Please try again later.");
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

        <h1>Reset your password</h1>
        <p className="subtitle">Enter the email address associated with your account.</p>

        <form className="form" onSubmit={handleSubmit}>
          {message && <p className="success" role="status">{message}</p>}
          {error && <p className="error" role="alert">{error}</p>}

          <label htmlFor="email">Email</label>
          <div className="input-shell">
            <span className="input-icon">✉</span>
            <input
              id="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </div>

          <button type="submit" disabled={submitting}>
            {submitting ? "Sending..." : "Send reset link"}
          </button>
          <Link className="form-link" to="/login">
            Back to sign in
          </Link>
        </form>
      </section>
    </main>
  );
}
