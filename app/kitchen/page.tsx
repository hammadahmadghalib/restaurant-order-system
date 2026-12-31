"use client";
import { useCallback, useEffect, useRef, useState } from "react";

type Order = { id: string; number: number; table: string; customer: string; total: number;
  status: string; note?: string; createdAt: number; items: { name: string; qty: number }[] };
const NEXT: Record<string, { status: string; label: string; green?: boolean }> = {
  received: { status: "preparing", label: "Banana Shuru Karein" },
  preparing: { status: "ready", label: "Tayyar Hai — Waiter Ko Dein", green: true },
  ready: { status: "served", label: "Serve Ho Gaya" },
};
const LABEL: Record<string, string> = { received: "Naya Order", preparing: "Ban Raha Hai", ready: "Tayyar", served: "Serve Ho Gaya" };

export default function KitchenPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [authed, setAuthed] = useState<boolean | null>(null);
  const seen = useRef<Set<string>>(new Set());
  const first = useRef(true);

  const load = useCallback(async () => {
    const res = await fetch("/api/orders");
    if (res.status === 401) { setAuthed(false); return; }
    const d = await res.json();
    const active = (d.orders as Order[]).filter((o) => o.status !== "served");
    const fresh = active.filter((o) => o.status === "received" && !seen.current.has(o.id));
    if (!first.current && fresh.length) {
      try {
        const ctx = new AudioContext();
        const osc = ctx.createOscillator(); const gain = ctx.createGain();
        osc.frequency.value = 880; gain.gain.value = 0.12;
        osc.connect(gain); gain.connect(ctx.destination);
        osc.start(); osc.stop(ctx.currentTime + 0.35);
      } catch { /* awaz optional hai */ }
    }
    active.forEach((o) => seen.current.add(o.id));
    first.current = false;
    setAuthed(true); setOrders(active);
  }, []);
  useEffect(() => { load(); const t = setInterval(load, 3000); return () => clearInterval(t); }, [load]);

  async function advance(o: Order) {
    await fetch(`/api/orders/${o.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: NEXT[o.status].status }) });
    load();
  }
  const mins = (t: number) => Math.max(0, Math.floor((Date.now() - t) / 60000));

  if (authed === false) return (
    <main className="wrap"><div className="empty" style={{ marginTop: 80 }}>
      <h2 style={{ color: "var(--text)", marginBottom: 10 }}>Kitchen screen ke liye login lazmi hai</h2>
      <p>Demo login: admin / admin123</p>
      <p style={{ marginTop: 18 }}><a className="btn" href="/login?next=/kitchen">Login Karein</a></p>
    </div></main>
  );
  return (
    <main className="wrap">
      <header className="topbar">
        <div className="logo"><div className="logo-badge">Z</div>
          <div><h1>Kitchen Screen</h1><p>Naye orders khud nazar aate hain — har 3 second refresh</p></div></div>
        <nav className="nav"><a href="/">Menu</a><a href="/admin">Admin</a></nav>
      </header>
      <div className="stats">
        {["received", "preparing", "ready"].map((s) => (
          <div className="stat" key={s}><p>{LABEL[s]}</p>
            <h3>{orders.filter((o) => o.status === s).length}</h3></div>))}
      </div>
      {orders.length === 0 && <div className="empty">Abhi koi active order nahi. Naya order aate hi yahan awaz ke saath nazar aayega.</div>}
      <div className="kgrid">
        {orders.map((o) => (
          <article key={o.id} className={`kcard ${o.status === "received" ? "fresh" : ""}`}>
            <div className="khead"><b>#{o.number} · Table {o.table}</b>
              <span className={`pill p-${o.status}`}>{LABEL[o.status]}</span></div>
            <p style={{ color: "var(--muted)", fontSize: 13.5 }}>{o.customer} · {mins(o.createdAt)} minute pehle</p>
            <div className="kitems">{o.items.map((i, k) => (
              <div key={k}><b>{i.qty} ×</b> {i.name}</div>))}</div>
            {o.note && <div className="ok" style={{ margin: "8px 0" }}>Note: {o.note}</div>}
            {NEXT[o.status] && (
              <button className={`kbtn ${NEXT[o.status].green ? "green" : ""}`} onClick={() => advance(o)}>
                {NEXT[o.status].label}</button>)}
          </article>))}
      </div>
    </main>
  );
}
