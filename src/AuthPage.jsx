import { authTitles } from "./authRoutes";
import { ArrowLeft } from "lucide-react";
import "./AuthPage.css";

export default function AuthPage({ mode, children }) {
  const signup = mode === "signup";
  return (
    <main className="auth-page">
      <div className="auth-art" aria-hidden="true">
        <div>
          Every journey
          <br />
          starts with{" "}
          <em>
            one
            <br />
            application.
          </em>
        </div>
      </div>
      <div className="auth-content">
        <div className="auth-top">
          <a href="#welcome">
            <img src="/nesvist.svg" alt="NESVIST" width="146" />
          </a>
          <a href="#welcome">
            <ArrowLeft size={16} /> Back home
          </a>
        </div>
        <div className="auth-body" key={mode}>
          <h1>{authTitles[mode]}</h1>
          <p>
            {signup
              ? "Find opportunities that fit your skills and goals."
              : mode === "signin"
                ? "Welcome back. Pick up where you left off."
                : mode === "forgot"
                  ? "Enter your email to request a reset code."
                  : "Enter the code sent to your email and choose a password."}
          </p>
          {children}
          <p className="auth-switch">
            {signup
              ? "Already have an account? "
              : mode === "signin"
                ? "New to NESVIST? "
                : ""}
            <a href={mode === "signin" ? "#signup" : "#signin"}>
              {mode === "signin" ? "Create account" : "Sign In"}
            </a>
          </p>
        </div>
        <div className="auth-legal">
          <a href="/terms.html">Terms and Conditions</a> ·{" "}
          <a href="/privacy.html">Privacy Policy</a>
        </div>
      </div>
    </main>
  );
}
