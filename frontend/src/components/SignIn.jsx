import { useState } from "react";
import { C } from "../theme";

export default function SignIn({ onSignIn, onGuest }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mode, setMode] = useState("signin");

  const submit = (e) => {
    e.preventDefault();
    onSignIn?.({ email, password, mode });
  };

  const inputStyle = {
    width: "100%",
    boxSizing: "border-box",
    padding: "12px 14px",
    borderRadius: 12,
    border: `1px solid ${C.border}`,
    background: C.cream,
    color: C.text,
    fontSize: 14,
    fontFamily: "'DM Sans', sans-serif",
    outline: "none",
    marginBottom: "0.85rem",
  };

  return (
    <div style={{
      minHeight: "100vh",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      background: C.cream,
      fontFamily: "'DM Sans', sans-serif",
      position: "relative",
      overflow: "hidden",
      padding: "2rem 1rem",
    }}>
      <div style={{ position: "fixed", top: -120, right: -120, width: 480, height: 480, background: "radial-gradient(circle, rgba(228,218,247,0.55) 0%, transparent 70%)", pointerEvents: "none", zIndex: 0 }} />
      <div style={{ position: "fixed", bottom: -80, left: -80, width: 400, height: 400, background: "radial-gradient(circle, rgba(212,233,214,0.5) 0%, transparent 70%)", pointerEvents: "none", zIndex: 0 }} />

      <div style={{ position: "relative", zIndex: 1, width: "100%", maxWidth: 420 }}>
        <div style={{ textAlign: "center", marginBottom: "1.75rem" }}>
          <div style={{ fontSize: 46, lineHeight: 1, marginBottom: 8 }}>🌸</div>
          <h1 style={{ fontFamily: "'Lora', serif", fontSize: 30, fontWeight: 600, color: C.text, margin: "0 0 6px" }}>
            MindBloom
          </h1>
          <p style={{ fontSize: 14, color: C.textMuted, margin: 0 }}>
            Your gentle space for mental wellness
          </p>
        </div>

        <div style={{
          background: C.white,
          borderRadius: 20,
          border: `1px solid ${C.border}`,
          boxShadow: `0 4px 24px ${C.shadow}`,
          padding: "1.75rem 1.75rem 1.5rem",
        }}>
          <div style={{ display: "flex", background: C.cream, borderRadius: 12, padding: 4, marginBottom: "1.25rem", border: `1px solid ${C.border}` }}>
            {["signin", "signup"].map((m) => (
              <button
                key={m}
                onClick={() => setMode(m)}
                style={{
                  flex: 1,
                  padding: "8px 12px",
                  borderRadius: 9,
                  border: "none",
                  cursor: "pointer",
                  fontSize: 13,
                  fontWeight: 500,
                  fontFamily: "'DM Sans', sans-serif",
                  background: mode === m ? C.white : "transparent",
                  color: mode === m ? C.text : C.textMuted,
                  boxShadow: mode === m ? `0 1px 4px ${C.shadow}` : "none",
                  transition: "all 0.2s",
                }}
              >
                {m === "signin" ? "Sign in" : "Create account"}
              </button>
            ))}
          </div>

          <form onSubmit={submit}>
            <label style={{ display: "block", fontSize: 12, color: C.textMuted, marginBottom: 6, textAlign: "left" }}>
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              style={inputStyle}
              autoComplete="email"
            />

            <label style={{ display: "block", fontSize: 12, color: C.textMuted, marginBottom: 6, textAlign: "left" }}>
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              style={inputStyle}
              autoComplete={mode === "signin" ? "current-password" : "new-password"}
            />

            {mode === "signin" && (
              <div style={{ textAlign: "right", marginBottom: "1rem" }}>
                <button type="button" style={{ background: "none", border: "none", color: C.lavenderDark, fontSize: 12, cursor: "pointer", fontFamily: "'DM Sans', sans-serif" }}>
                  Forgot password?
                </button>
              </div>
            )}

            <button
              type="submit"
              style={{
                width: "100%",
                padding: "12px 28px",
                borderRadius: 12,
                border: "none",
                fontSize: 14,
                fontWeight: 500,
                cursor: "pointer",
                background: C.lavenderDark,
                color: "#fff",
                fontFamily: "'DM Sans', sans-serif",
                transition: "all 0.2s",
                marginBottom: "0.75rem",
              }}
            >
              {mode === "signin" ? "Sign in" : "Create account"}
            </button>
          </form>

          <div style={{ display: "flex", alignItems: "center", gap: 10, margin: "0.75rem 0" }}>
            <div style={{ flex: 1, height: 1, background: C.border }} />
            <span style={{ fontSize: 11, color: C.textLight, textTransform: "uppercase", letterSpacing: "0.6px" }}>or</span>
            <div style={{ flex: 1, height: 1, background: C.border }} />
          </div>

          <button
            onClick={() => onGuest?.()}
            style={{
              width: "100%",
              padding: "12px 28px",
              borderRadius: 12,
              border: `1px solid ${C.border}`,
              fontSize: 14,
              fontWeight: 500,
              cursor: "pointer",
              background: C.white,
              color: C.text,
              fontFamily: "'DM Sans', sans-serif",
              transition: "all 0.2s",
            }}
          >
            Continue as guest
          </button>

          <p style={{ fontSize: 11, color: C.textLight, textAlign: "center", marginTop: "1rem", lineHeight: 1.5 }}>
            Sign-in is a preview for now — credentials aren&apos;t wired yet. Use &quot;Continue as guest&quot; to explore the app.
          </p>
        </div>
      </div>
    </div>
  );
}
