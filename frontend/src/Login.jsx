import { useState } from "react";

const LOGIN_API = "https://studentmanagementsystem-v5m8.onrender.com/api/Auth/login";
export default function Login({ onLogin }) {
  const [username, setUsername] = useState("");
  const [enteredPassword, setEnteredPassword] = useState("");

  const [showForgot, setShowForgot] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleLogin(e) {
    e.preventDefault();

    setError("");
    setSuccess("");
    setLoading(true);

    try {
      const response = await fetch(LOGIN_API, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          username,
          password: enteredPassword
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Invalid username or password!"
        );
      }

      // SAVE JWT TOKEN
      if (rememberMe) {
        localStorage.setItem("sms_admin_token", data.token);
        localStorage.setItem("sms_admin_username", data.username);

        sessionStorage.removeItem("sms_admin_token");
        sessionStorage.removeItem("sms_admin_username");
      } else {
        sessionStorage.setItem("sms_admin_token", data.token);
        sessionStorage.setItem("sms_admin_username", data.username);

        localStorage.removeItem("sms_admin_token");
        localStorage.removeItem("sms_admin_username");
      }

      // LOGIN SUCCESS
      onLogin();

    } catch (error) {
      setError(
        error.message || "Unable to connect to login server."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-page">
      <div className="login-card">

        <h1>SMS</h1>

        <h2>{showForgot ? "Forgot Password" : "Admin Login"}</h2>

        <p>Student Management System</p>

        {showForgot ? (

          <div>
            <p>
              Password reset is currently handled by the administrator.
              Please contact the administrator to reset your password.
            </p>

            <button
              type="button"
              className="back-btn"
              onClick={() => {
                setShowForgot(false);
                setError("");
                setSuccess("");
              }}
            >
              Back to Login
            </button>
          </div>

        ) : (

          <form onSubmit={handleLogin}>

            <label>Username</label>

            <input
              type="text"
              value={username}
              onChange={e => setUsername(e.target.value)}
              placeholder="Enter username"
              required
            />

            <label>Password</label>

            <input
              type="password"
              value={enteredPassword}
              onChange={e => setEnteredPassword(e.target.value)}
              placeholder="Enter password"
              required
            />

            <label className="remember-label">

              <input
                type="checkbox"
                checked={rememberMe}
                onChange={e => setRememberMe(e.target.checked)}
              />

              Remember Me

            </label>

            {error && (
              <div className="login-error">
                {error}
              </div>
            )}

            {success && (
              <div className="login-success">
                {success}
              </div>
            )}

            <button type="submit" disabled={loading}>
              {loading ? "Logging in..." : "Login"}
            </button>

            <div className="forgot-link">

              <button
                type="button"
                onClick={() => {
                  setShowForgot(true);
                  setError("");
                  setSuccess("");
                }}
              >
                Forgot Password?
              </button>

            </div>

          </form>

        )}

      </div>
    </div>
  );
}