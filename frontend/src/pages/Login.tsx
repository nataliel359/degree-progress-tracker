import { FormEvent, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import { useAuth } from "../auth/AuthContext";
import "../styles/Login.css";

export default function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      await login(email, password);
      navigate("/dashboard");
    } catch {
      setError("Invalid email or password");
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

        <h1>Sign In</h1>
        <p className="subtitle">Use your student credentials to continue.</p>

        <form className="form" onSubmit={handleSubmit}>
          {error && <p className="error">{error}</p>}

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

          <label htmlFor="password">Password</label>
          <div className="input-shell">
            <span className="input-icon">🔒</span>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </div>

          <button type="submit" disabled={submitting}>
            {submitting ? "Signing in..." : "Sign In"}
          </button>
          <Link className="form-link" to="/forgot-password">
            Forgot your password?
          </Link>
        </form>
      </section>
    </main>
  );
}
