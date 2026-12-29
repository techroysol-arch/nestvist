import { useState } from "react";
import { enter } from "./cloud";

export default function CloudLogin({ signup }) {
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  async function start(email) {
    setBusy(true);
    setNotice("");
    try {
      await enter(email);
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
      <h2>{signup ? "Create account" : "Sign In"}</h2>
      <button
        className="primary"
        type="button"
        disabled={busy}
        onClick={() => start()}
      >
        Continue with Google
      </button>
      <p>Or sign in with an email link</p>
      <input type="email" name="email" placeholder="Email" required />
      <button disabled={busy}>Email me a link</button>
      {notice && <p role="status">{notice}</p>}
    </form>
  );
}
