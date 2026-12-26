// Settings section for sharing progress with whoever plans your practice: copy a summary, or keep a
// read-only link up to date.
import { useState } from "react";
import { useAccount } from "../lib/account";
import { coachUrl } from "../lib/cloud";
import { buildReport } from "../lib/report";
import { useStore } from "../lib/store";
import { Icon } from "./Icon";
import { Toggle } from "./ui";

export function CoachSettings() {
  const st = useStore();
  const a = useAccount();
  const [text, setText] = useState<string | null>(null); // shown when the clipboard is blocked
  const copy = async (value: string, done: string) => {
    try {
      await navigator.clipboard.writeText(value);
      st.toast(done);
    } catch {
      setText(value);
    }
  };
  const on = !!st.coachId;
  const signedIn = a.phase === "in";

  return (
    <section className="sec" id="coach">
      <div className="sec-head">
        <h2>Share with your coach</h2>
      </div>
      <p className="small muted" style={{ marginBottom: 14, maxWidth: "62ch" }}>
        A text summary of your plan, the next problems in it, this week's solves and what you're stuck on. It has your Codeforces and CodeChef handles but not your name, email or notes.
      </p>
      <button className="btn" onClick={() => copy(buildReport(st), "Summary copied")}>
        <Icon name="copy" size={15} /> Copy progress summary
      </button>
      {text !== null && <textarea className="input" style={{ width: "100%", marginTop: 12 }} rows={8} readOnly value={text} onFocus={(e) => e.target.select()} aria-label="Text to copy" />}
      {a.enabled && (
        <div className="switch" style={{ marginTop: 14 }}>
          <div>
            <div className="switch-t">Live link</div>
            <div className="small muted">{signedIn ? "Keeps the summary at a private web address, updated as you solve. Anyone you give the address to can read it." : "Sign in first. The link then updates as you solve."}</div>
          </div>
          {signedIn && <Toggle on={on} onChange={a.setCoachLink} label="Live link" />}
        </div>
      )}
      {signedIn && on && (
        <div className="row-flex" style={{ marginTop: 10 }}>
          <button className="btn sm" onClick={() => copy(coachUrl(st.coachId!), "Link copied")} disabled={a.coach !== "live"}>
            <Icon name="copy" size={14} /> Copy link
          </button>
          <span className={a.coach === "error" ? "error" : "small faint"} role="status">
            {a.coach === "live" ? "Up to date" : a.coach === "error" ? "Couldn't update the link. This site's database may not allow shared pages yet." : "Setting up…"}
          </span>
        </div>
      )}
    </section>
  );
}
