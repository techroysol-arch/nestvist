import { useState } from "react";
import { enter } from "./cloud";

export default function CloudLogin({ signup }) {
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  async function start(email) {
    setBusy(true);
    setNotice("");
    try {
      await enter(email, signup);
      if (email)
        setNotice("Open the sign-in link in your email on this device.");
    } catch (e) {
      setNotice(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        start(e.currentTarget.email.value.trim());
      }}
    >
      <button
        className="auth-google"
        type="button"
        disabled={busy}
        onClick={() => start()}
      >
        <img src="/google.com.png" width="24" height="24" alt="" /> Continue
        with Google
      </button>
      <div className="auth-divider">or</div>
      <label>
        Email address
        <input
          type="email"
          name="email"
          autoComplete="email"
          placeholder="you@example.com"
          required
        />
      </label>
      <button className="primary" disabled={busy}>
        {busy
          ? "Connecting…"
          : signup
            ? "Email me a sign-up link"
            : "Email me a sign-in link"}
      </button>
      {notice && <p role="status">{notice}</p>}
    </form>
  );
}
