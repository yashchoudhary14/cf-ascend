import { useEffect, useRef, useState, type FormEvent } from "react";
import { useAccount } from "../lib/account";
import { href } from "../lib/router";
import { Icon } from "./Icon";
import { BrandMark, Dialog, ago } from "./ui";

function Avatar({ name, photo }: { name: string; photo: string | null }) {
  return photo ? <img src={photo} alt="" referrerPolicy="no-referrer" /> : <span className="initial">{name.slice(0, 1).toUpperCase()}</span>;
}

function saveText(save: string, savedAt: number | null) {
  if (save === "saving") return "Saving…";
  if (save === "error") return "Not saved yet";
  return savedAt ? `Saved ${ago(savedAt)}` : "Synced";
}

// Rail footer and phone menu: the sign-in prompt or the signed-in person.
export function AccountChip({ onUse }: { onUse?: () => void }) {
  const a = useAccount();
  if (!a.enabled || a.phase === "loading" || a.phase === "off") return null;
  if (a.phase === "out" || !a.user)
    return (
      <button
        className="foot-row"
        onClick={() => {
          onUse?.();
          a.openSignIn();
        }}
      >
        <span className="grow">
          <span className="who">Sign in</span>
          <span className="when">Save progress to an account</span>
        </span>
      </button>
    );
  return (
    <a className="foot-row" href={href("settings")} title={a.user.email} onClick={onUse}>
      <Avatar name={a.user.name} photo={a.user.photo} />
      <span className="grow">
        <span className="who">{a.user.name}</span>
        <span className={`when ${a.save === "error" ? "warn" : ""}`}>{saveText(a.save, a.savedAt)}</span>
      </span>
    </a>
  );
}

function GoogleG() {
  return (
    <svg width="16" height="16" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2c-2 1.5-4.5 2.4-7.2 2.4-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

export function SignInDialog() {
  const a = useAccount();
  const [mode, setMode] = useState<"in" | "up" | "reset">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ text: string; ok?: boolean } | null>(null);
  const first = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!a.dialog) return;
    setMode("in");
    setMsg(null);
    setBusy(false);
    requestAnimationFrame(() => first.current?.focus());
  }, [a.dialog]); // eslint-disable-line react-hooks/exhaustive-deps

  const go = (m: typeof mode) => {
    setMode(m);
    setMsg(null); // the last attempt's message belongs to the last form
  };
  const run = async (fn: () => Promise<string | null>, okText?: string) => {
    setBusy(true);
    setMsg(null);
    const err = await fn();
    setBusy(false);
    if (err) setMsg({ text: err });
    else if (okText) setMsg({ text: okText, ok: true });
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return setMsg({ text: "Enter your email." });
    if (mode === "reset") return run(() => a.reset(email.trim()), "Check your inbox for a link to set a new password.");
    if (!password) return setMsg({ text: "Enter your password." });
    run(() => a.withEmail(mode, email.trim(), password));
  };

  const title = mode === "up" ? "Create an account" : mode === "reset" ? "Reset your password" : "Sign in";
  return (
    <Dialog open={a.dialog} onClose={a.closeSignIn} label={title} className="signin">
        <div className="signin-head">
          <BrandMark size={36} />
          <button className="act" onClick={a.closeSignIn} aria-label="Close">
            <Icon name="x" size={18} />
          </button>
        </div>
        <div>
          <h2>{title}</h2>
          <p className="muted" style={{ marginTop: 6 }}>
            {mode === "reset" ? "We'll email you a link to choose a new one." : "Your solves, notes, stars and settings follow you to any device."}
          </p>
        </div>
        {mode !== "reset" && (
          <>
            <button ref={first} className="btn wide" onClick={() => run(a.google)} disabled={busy}>
              <GoogleG /> Continue with Google
            </button>
            <div className="or">or with email</div>
          </>
        )}
        <form onSubmit={submit} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div className="field">
            <label htmlFor="signin-email">Email</label>
            <input id="signin-email" className="input" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          {mode !== "reset" && (
            <div className="field">
              <label htmlFor="signin-pass">Password</label>
              <input
                id="signin-pass"
                className="input"
                type="password"
                autoComplete={mode === "up" ? "new-password" : "current-password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              {mode === "up" && <span className="help">At least 6 characters.</span>}
            </div>
          )}
          {msg && (
            <p className={msg.ok ? "small" : "error"} role="status" style={msg.ok ? { color: "var(--ok)" } : undefined}>
              {msg.text}
            </p>
          )}
          <button className="btn primary wide" disabled={busy}>
            {busy ? "One moment…" : mode === "up" ? "Create account" : mode === "reset" ? "Send reset link" : "Sign in"}
          </button>
        </form>
        <div className="row-flex" style={{ justifyContent: "space-between" }}>
          {mode === "in" ? (
            <>
              <button className="textlink" onClick={() => go("up")}>
                Create an account
              </button>
              <button className="textlink" onClick={() => go("reset")}>
                Forgot password?
              </button>
            </>
          ) : (
            <button className="textlink" onClick={() => go("in")}>
              {mode === "up" ? "Have an account? Sign in" : "Back to sign in"}
            </button>
          )}
        </div>
    </Dialog>
  );
}

// Settings section.
export function AccountSettings() {
  const a = useAccount();
  if (!a.enabled)
    return (
      <section className="sec">
        <div className="sec-head">
          <h2>Account</h2>
        </div>
        <p className="small muted" style={{ maxWidth: "62ch" }}>
          Sign-in isn't switched on for this site yet, so progress is saved in this browser only. Use “Your data” below to move it between devices.
        </p>
      </section>
    );
  return (
    <section className="sec" id="account">
      <div className="sec-head">
        <h2>Account</h2>
      </div>
      {a.phase === "in" && a.user ? (
        <div className="row-flex" style={{ justifyContent: "space-between", gap: 16 }}>
          <div className="account">
            <Avatar name={a.user.name} photo={a.user.photo} />
            <span style={{ minWidth: 0 }}>
              <span className="who">{a.user.name}</span>
              <span className="when">{a.user.email}</span>
              <span className="when">{saveText(a.save, a.savedAt)}</span>
            </span>
          </div>
          <button className="btn sm" onClick={a.signOut}>
            Sign out
          </button>
        </div>
      ) : (
        <div className="row-flex" style={{ justifyContent: "space-between", gap: 16 }}>
          <p className="small muted" style={{ maxWidth: "52ch" }}>
            Sign in to save your solves, notes, stars, timings and settings to your account and pick up on any device.
          </p>
          <button className="btn primary" onClick={a.openSignIn} disabled={a.phase === "loading"}>
            Sign in
          </button>
        </div>
      )}
      {a.problem && (
        <p className="error" style={{ marginTop: 10 }}>
          {a.problem}
        </p>
      )}
    </section>
  );
}
