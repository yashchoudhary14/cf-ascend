import { useRef, useState } from "react";
import { AccountSettings } from "../components/Account";
import { CoachSettings } from "../components/Coach";
import { Icon } from "../components/Icon";
import { Toggle, ago } from "../components/ui";
import { useAccount } from "../lib/account";
import { GENERAL_RESOURCES } from "../lib/resources";
import { exportProgress, importProgress, useStore } from "../lib/store";

function CodeChefSettings() {
  const st = useStore();
  const [handle, setHandle] = useState(st.codechef);
  const [busy, setBusy] = useState(false);
  const cc = st.ccData;
  return (
    <section className="sec">
      <div className="sec-head">
        <h2>CodeChef account</h2>
        {cc && <span className="small faint">Last read {ago(cc.at)}</span>}
      </div>
      <form
        className="field"
        onSubmit={async (e) => {
          e.preventDefault();
          const h = handle.trim();
          if (!h) return;
          setBusy(true);
          if (await st.syncCodeChef(h)) st.toast("CodeChef connected");
          setBusy(false);
        }}
      >
        <label htmlFor="s-cc">CodeChef handle</label>
        <div className="row-flex" style={{ flexWrap: "nowrap" }}>
          <input id="s-cc" className="input" style={{ flex: 1 }} value={handle} onChange={(e) => setHandle(e.target.value)} placeholder="Your CodeChef handle" spellCheck={false} autoComplete="off" />
          <button className="btn primary" disabled={busy}>
            {busy ? "Reading…" : "Save"}
          </button>
        </div>
        {st.ccError ? (
          <span className="error">{st.ccError}</span>
        ) : (
          <span className="help">
            {cc ? `Rating ${cc.rating ?? "none yet"}, ${cc.contests.length} rated contests. ` : ""}Rated contests tick themselves on the plan. Your handle is looked up through codechef-api.vercel.app, a free community service, because CodeChef has no public API.
          </span>
        )}
      </form>
      {st.codechef && (
        <button
          className="btn sm ghost"
          style={{ marginTop: 12 }}
          onClick={() => {
            st.set({ codechef: "", ccData: null });
            setHandle("");
          }}
        >
          Disconnect
        </button>
      )}
    </section>
  );
}

export function Settings() {
  const st = useStore();
  const account = useAccount();
  const [handle, setHandle] = useState(st.handle);
  const [friend, setFriend] = useState("");
  const [goal, setGoal] = useState(st.settings.goal?.toString() ?? "");
  const [daily, setDaily] = useState(String(st.settings.dailyGoal ?? 2));
  const fileRef = useRef<HTMLInputElement>(null);

  const download = () => {
    const blob = new Blob([exportProgress()], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `yc-cp-progress-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <div className="page settings">
      <div className="page-head">
        <h1>Settings</h1>
      </div>

      <AccountSettings />

      <section className="sec">
        <div className="sec-head">
          <h2>Codeforces account</h2>
          {st.sync && <span className="small faint">Last synced {ago(st.sync.at)}</span>}
        </div>
        <form
          className="field"
          onSubmit={(e) => {
            e.preventDefault();
            const h = handle.trim();
            if (!h) return;
            st.set({ handle: h });
            st.runSync(h).then((ok) => ok && st.toast(`Synced ${h}`));
          }}
        >
          <label htmlFor="s-handle">Handle</label>
          <div className="row-flex" style={{ flexWrap: "nowrap" }}>
            <input id="s-handle" className="input" style={{ flex: 1 }} value={handle} onChange={(e) => setHandle(e.target.value)} placeholder="Your Codeforces handle" spellCheck={false} autoComplete="off" />
            <button className="btn primary" disabled={!!st.syncing}>
              {st.syncing ? "Syncing…" : "Save and sync"}
            </button>
          </div>
          {st.syncError ? <span className="error">{st.syncError}</span> : <span className="help">Accepted submissions mark problems solved across every sheet. Syncs on its own when you open the app.</span>}
        </form>
        {st.handle && (
          <button
            className="btn sm ghost"
            style={{ marginTop: 12 }}
            onClick={() => {
              st.set({ handle: "", sync: null });
              setHandle("");
              st.toast("Disconnected. Your manual progress is kept.");
            }}
          >
            Disconnect
          </button>
        )}
      </section>

      <CodeChefSettings />

      <CoachSettings />

      <section className="sec">
        <div className="sec-head">
          <h2>Goals</h2>
        </div>
        <form
          className="field"
          onSubmit={(e) => {
            e.preventDefault();
            const g = parseInt(goal, 10);
            st.setSettings({ goal: Number.isFinite(g) && g > 0 ? g : null });
            st.toast(Number.isFinite(g) && g > 0 ? `Goal set to ${g}` : "Goal cleared, using your next rank");
          }}
        >
          <label htmlFor="goal">Target rating</label>
          <div className="row-flex" style={{ flexWrap: "nowrap" }}>
            <input id="goal" className="input" type="number" step={100} min={800} max={4000} style={{ width: 160 }} value={goal} onChange={(e) => setGoal(e.target.value)} placeholder="e.g. 1600" />
            <button className="btn">Save goal</button>
          </div>
          <span className="help">Leave empty to aim for your next rank. The accent colour follows the rank you're aiming for.</span>
        </form>
        <form
          className="field"
          style={{ marginTop: 18 }}
          onSubmit={(e) => {
            e.preventDefault();
            const d = Math.max(1, Math.min(20, parseInt(daily, 10) || 2));
            setDaily(String(d));
            st.setSettings({ dailyGoal: d });
            st.toast(`Daily goal set to ${d}`);
          }}
        >
          <label htmlFor="daily">Problems per day</label>
          <div className="row-flex" style={{ flexWrap: "nowrap" }}>
            <input id="daily" className="input" type="number" min={1} max={20} style={{ width: 160 }} value={daily} onChange={(e) => setDaily(e.target.value)} />
            <button className="btn">Save daily goal</button>
          </div>
          <span className="help">Two a day is plenty if you give each one a real try. Home shows one mark for each.</span>
        </form>
      </section>

      <section className="sec">
        <div className="sec-head">
          <h2>Friends</h2>
          <span className="small faint">{st.friends.length}/5</span>
        </div>
        <p className="small muted" style={{ marginBottom: 12 }}>
          Add friends' handles to see their initials on problems they've solved.
        </p>
        <form
          className="row-flex"
          style={{ flexWrap: "nowrap" }}
          onSubmit={(e) => {
            e.preventDefault();
            const f = friend.trim();
            if (!f || st.friends.some((x) => x.toLowerCase() === f.toLowerCase()) || st.friends.length >= 5) return;
            st.set({ friends: [...st.friends, f] });
            setFriend("");
            st.toast(`Added ${f}. Sync to load their solves.`);
          }}
        >
          <input className="input" style={{ flex: 1 }} value={friend} onChange={(e) => setFriend(e.target.value)} placeholder="Friend's handle" spellCheck={false} aria-label="Friend's handle" />
          <button className="btn" disabled={st.friends.length >= 5}>
            Add friend
          </button>
        </form>
        {st.friends.length > 0 && (
          <div className="row-flex" style={{ marginTop: 12 }}>
            {st.friends.map((f) => (
              <span key={f} className="friend-chip">
                {f}
                <span className="faint tiny">{st.friendSync[f.toLowerCase()] ? `${st.friendSync[f.toLowerCase()].solved.length} solved` : "not synced"}</span>
                <button className="act" style={{ width: 24, height: 24 }} aria-label={`Remove ${f}`} onClick={() => st.set({ friends: st.friends.filter((x) => x !== f) })}>
                  <Icon name="x" size={13} />
                </button>
              </span>
            ))}
            {st.handle && (
              <button className="btn sm ghost" onClick={() => st.runSync().then((ok) => ok && st.toast("Synced"))}>
                <Icon name="sync" size={14} /> Sync friends
              </button>
            )}
          </div>
        )}
      </section>

      <section className="sec">
        <div className="sec-head">
          <h2>Display</h2>
        </div>
        <div className="switch">
          <div>
            <div className="switch-t">Light theme</div>
            <div className="small muted">Switch between dark and light.</div>
          </div>
          <Toggle on={st.settings.theme === "light"} onChange={(v) => st.setSettings({ theme: v ? "light" : "dark" })} label="Light theme" />
        </div>
        <div className="switch">
          <div>
            <div className="switch-t">Hide topic tags</div>
            <div className="small muted">On by default. Tags give away the approach, so reveal them per problem when you're stuck.</div>
          </div>
          <Toggle on={st.settings.hideTags} onChange={(v) => st.setSettings({ hideTags: v })} label="Hide topic tags" />
        </div>
        <div className="switch">
          <div>
            <div className="switch-t">Hide ratings until solved</div>
            <div className="small muted">Go in without knowing how hard it's supposed to be, like in a real round.</div>
          </div>
          <Toggle on={st.settings.hideRatings} onChange={(v) => st.setSettings({ hideRatings: v })} label="Hide ratings until solved" />
        </div>
      </section>

      <section className="sec">
        <div className="sec-head">
          <h2>Your data</h2>
        </div>
        <p className="small muted" style={{ marginBottom: 14 }}>
          {account.phase === "in" ? "Everything here is also saved to your account. A backup file is an extra copy you keep yourself." : "Progress, notes and saved problems live in this browser. Export a backup to move them to another device."}
        </p>
        <div className="row-flex">
          <button className="btn" onClick={download}>
            <Icon name="download" size={15} /> Export backup
          </button>
          <button className="btn" onClick={() => fileRef.current?.click()}>
            <Icon name="upload" size={15} /> Import backup
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              if (importProgress(await f.text())) {
                st.toast("Backup imported. Reloading…");
                setTimeout(() => window.location.reload(), 700);
              } else st.toast("That file isn't a backup from this site.");
              e.target.value = "";
            }}
          />
          {/* destructive action sits apart from export/import */}
          <button
            className="btn ghost"
            style={{ color: "var(--danger)", marginLeft: "auto" }}
            onClick={() => {
              if (!window.confirm("Delete all progress, notes and saved problems in this browser? This can't be undone.")) return;
              st.set({ manual: {}, learned: {}, starred: {}, revCount: {}, notes: {}, mock: null, mockHistory: [] });
              st.toast("Progress reset");
            }}
          >
            Reset progress
          </button>
        </div>
      </section>

      <section className="sec">
        <div className="sec-head">
          <h2>Free resources</h2>
        </div>
        <div className="unit-res">
          {GENERAL_RESOURCES.map((r) => (
            <a key={r.url} href={r.url} target="_blank" rel="noreferrer" title={r.kind}>
              {r.title}
              <Icon name="external" size={13} />
            </a>
          ))}
        </div>
        <p className="tiny faint" style={{ marginTop: 16 }}>
          Problem data comes from the public Codeforces API, CSES and the NeetCode 150 list. This site isn't affiliated with any of them.
        </p>
      </section>
    </div>
  );
}
