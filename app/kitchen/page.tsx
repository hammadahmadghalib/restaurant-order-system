"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

type Order = { id: string; number: number; table: string; customer: string; total: number;
  status: string; note?: string; createdAt: number; items: { name: string; qty: number }[] };
const NEXT: Record<string, { status: string; label: string; green?: boolean }> = {
  received: { status: "preparing", label: "Banana Shuru Karein" },
  preparing: { status: "ready", label: "Tayyar Hai — Waiter Ko Dein", green: true },
  ready: { status: "served", label: "Serve Ho Gaya" },
};
const LABEL: Record<string, string> = { received: "Naya Order", preparing: "Ban Raha Hai", ready: "Tayyar", served: "Serve Ho Gaya" };
const STEPS = ["received", "preparing", "ready"];

/* Asal SVG icons (emoji nahi) */
const I = {
  bell: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>,
  flame: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/></svg>,
  check: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5"/></svg>,
  clock: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>,
  receipt: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/><path d="M8 7h8M8 11h8M8 15h5"/></svg>,
  logout: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5M21 12H9"/></svg>,
  note: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>,
  chef: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 13.87A4 4 0 0 1 7.41 6a5.11 5.11 0 0 1 1.05-1.54 5 5 0 0 1 7.08 0A5.11 5.11 0 0 1 16.59 6 4 4 0 0 1 18 13.87V21H6Z"/><path d="M6 17h12"/></svg>,
  arrow: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M12 5l7 7-7 7"/></svg>,
};
const COUNTERS = [
  { key: "received", label: "Naye Orders", icon: I.bell, cls: "k-c-amber" },
  { key: "preparing", label: "Ban Rahe Hain", icon: I.flame, cls: "k-c-blue" },
  { key: "ready", label: "Tayyar Hain", icon: I.check, cls: "k-c-green" },
  { key: "all", label: "Kul Active", icon: I.receipt, cls: "k-c-rose" },
];

export default function KitchenPage() {
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>([]);
  const [authed, setAuthed] = useState<boolean | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [busyId, setBusyId] = useState("");
  const seen = useRef<Set<string>>(new Set());
  const first = useRef(true);

  const load = useCallback(async () => {
    const res = await fetch("/api/orders");
    if (res.status === 401) { setAuthed(false); return; }
    const d = await res.json();
    /* Kitchen mein purana order pehle (FIFO) — jo pehle aaya, woh pehle bane */
    const active = (d.orders as Order[])
      .filter((o) => o.status !== "served")
      .sort((a, b) => a.createdAt - b.createdAt);
    const fresh = active.filter((o) => o.status === "received" && !seen.current.has(o.id));
    if (!first.current && fresh.length) {
      try {
        const ctx = new AudioContext();
        [880, 1174].forEach((freq, i) => {
          const osc = ctx.createOscillator(); const gain = ctx.createGain();
          osc.frequency.value = freq; gain.gain.value = 0.12;
          osc.connect(gain); gain.connect(ctx.destination);
          osc.start(ctx.currentTime + i * 0.22); osc.stop(ctx.currentTime + i * 0.22 + 0.3);
        });
      } catch { /* awaz optional hai */ }
    }
    active.forEach((o) => seen.current.add(o.id));
    first.current = false;
    setAuthed(true); setOrders(active);
  }, []);
  useEffect(() => { load(); const t = setInterval(load, 3000); return () => clearInterval(t); }, [load]);
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);

  async function advance(o: Order) {
    setBusyId(o.id);
    await fetch(`/api/orders/${o.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: NEXT[o.status].status }) });
    await load(); setBusyId("");
  }
  async function logout() { await fetch("/api/auth/logout", { method: "POST" }); router.push("/login?next=/kitchen"); }

  const mins = (t: number) => Math.max(0, Math.floor((now - t) / 60000));
  const elapsed = (t: number) => {
    const m = mins(t);
    if (m < 1) return "abhi abhi";
    if (m < 60) return `${m} min pehle`;
    return `${Math.floor(m / 60)} ghanta ${m % 60} min pehle`;
  };
  /* Der ka rang: 10 min tak theek, 10–19 peela, 20+ laal */
  const ageCls = (t: number) => (mins(t) >= 20 ? "k-age-late" : mins(t) >= 10 ? "k-age-warn" : "k-age-ok");
  const clock = new Date(now).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
  const dateLine = new Date(now).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });

  if (authed === false) return (
    <main className="wrap"><div className="empty s-loginneeded">
      <div className="s-emptyicon">{I.chef}</div>
      <h2>Kitchen screen ke liye login lazmi hai</h2>
      <p>Demo login: admin / admin123</p>
      <p style={{ marginTop: 18 }}><a className="btn" href="/login?next=/kitchen">Login Karein</a></p>
    </div></main>
  );
  return (
    <div className="s-page">
      <header className="s-topbar">
        <div className="s-topbar-inner">
          <a className="logo" href="/">
            <div className="logo-badge">Z</div>
            <div><h1>Zaika — Kitchen Screen</h1><p>{dateLine}</p></div>
          </a>
          <div className="s-top-actions">
            <span className="s-live"><i /> Live · har 3 second</span>
            <span className="s-clock">{I.clock} {clock}</span>
            <nav className="nav"><a href="/">Menu</a><a href="/admin">Admin</a></nav>
            <button className="s-logout" onClick={logout}>{I.logout} Logout</button>
          </div>
        </div>
      </header>

      <main className="wrap s-main">
        <div className="k-counters">
          {COUNTERS.map((c) => (
            <div className={`k-counter ${c.cls}`} key={c.key}>
              <div className="k-counter-icon">{c.icon}</div>
              <div>
                <h3>{c.key === "all" ? orders.length : orders.filter((o) => o.status === c.key).length}</h3>
                <p>{c.label}</p>
              </div>
            </div>))}
        </div>

        {orders.length === 0 && (
          <div className="empty s-empty">
            <div className="s-emptyicon">{I.chef}</div>
            <h2>Abhi koi active order nahi</h2>
            <p>Naya order aate hi yahan awaz aur highlight ke saath nazar aayega.</p>
          </div>)}

        <div className="kgrid k-grid">
          {orders.map((o) => {
            const stepIdx = STEPS.indexOf(o.status);
            const itemCount = o.items.reduce((s, i) => s + i.qty, 0);
            return (
              <article key={o.id} className={`kcard k-card ${o.status === "received" ? "fresh" : ""} ${mins(o.createdAt) >= 20 ? "k-card-late" : ""}`}>
                <div className="k-card-top">
                  <div>
                    <span className="k-orderno">Order #{o.number}</span>
                    <span className="k-table">Table {o.table}</span>
                  </div>
                  <span className={`pill p-${o.status}`}>{LABEL[o.status]}</span>
                </div>
                <div className="k-meta">
                  <span>{o.customer}</span>
                  <span className={`k-age ${ageCls(o.createdAt)}`}>{I.clock} {elapsed(o.createdAt)}</span>
                  <span>{itemCount} item</span>
                </div>
                <div className="k-progress" aria-hidden="true">
                  {STEPS.map((s, i) => (
                    <span key={s} className={i <= stepIdx ? "on" : ""} />))}
                </div>
                <div className="k-items">
                  {o.items.map((i, k) => (
                    <div className="k-item" key={k}>
                      <b className="k-qty">{i.qty}×</b><span>{i.name}</span>
                    </div>))}
                </div>
                {o.note && <div className="k-note">{I.note}<span><b>Note:</b> {o.note}</span></div>}
                {NEXT[o.status] && (
                  <button className={`kbtn ${NEXT[o.status].green ? "green" : ""}`}
                    disabled={busyId === o.id} onClick={() => advance(o)}>
                    {busyId === o.id ? "Update ho raha hai…" : <>{NEXT[o.status].label} {I.arrow}</>}
                  </button>)}
              </article>);
          })}
        </div>
      </main>
    </div>
  );
}
