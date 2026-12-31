"use client";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type Stats = { todaySale: number; todayOrders: number; totalOrders: number; activeOrders: number;
  topDishes: { name: string; count: number }[]; days: { label: string; sale: number; count: number }[] };
type MenuItem = { id: string; name: string; description?: string; price: number; category: string;
  available: boolean; image?: string; gradient?: string };
type Order = { id: string; number: number; table: string; customer: string; total: number;
  status: string; createdAt: number; items: { name: string; qty: number }[] };
const rs = (n: number) => "Rs. " + n.toLocaleString("en-PK");
const LABEL: Record<string, string> = { received: "Naya", preparing: "Ban Raha", ready: "Tayyar", served: "Serve" };

/* Asal SVG icons (emoji nahi) */
const I = {
  grid: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/></svg>,
  chart: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M3 3v18h18"/><path d="M7 15v3M12 10v8M17 6v12"/></svg>,
  trophy: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>,
  menu: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 6h16M4 12h16M4 18h10"/></svg>,
  receipt: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/><path d="M8 7h8M8 11h8M8 15h5"/></svg>,
  wallet: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12V7H5a2 2 0 0 1 0-4h14v4"/><path d="M3 5v14a2 2 0 0 0 2 2h16v-5"/><path d="M18 12a2 2 0 0 0 0 4h4v-4Z"/></svg>,
  flame: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/></svg>,
  chef: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 13.87A4 4 0 0 1 7.41 6a5.11 5.11 0 0 1 1.05-1.54 5 5 0 0 1 7.08 0A5.11 5.11 0 0 1 16.59 6 4 4 0 0 1 18 13.87V21H6Z"/><path d="M6 17h12"/></svg>,
  logout: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5M21 12H9"/></svg>,
  plus: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><path d="M12 5v14M5 12h14"/></svg>,
  trash: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m3 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/></svg>,
  eye: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>,
  eyeOff: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/><path d="M10.73 5.08A10.4 10.4 0 0 1 12 5c6.5 0 10 7 10 7a13.2 13.2 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.5 13.5 0 0 0 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.39-1.61"/><path d="m2 2 20 20"/></svg>,
};

export default function AdminPage() {
  const router = useRouter();
  const [stats, setStats] = useState<Stats | null>(null);
  const [menu, setMenu] = useState<MenuItem[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [form, setForm] = useState({ name: "", price: "", category: "Fast Food", description: "" });
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const s = await fetch("/api/admin/stats");
    if (s.status === 401) { router.push("/login?next=/admin"); return; }
    setStats(await s.json());
    setMenu((await fetch("/api/menu").then((r) => r.json())).menu);
    setOrders((await fetch("/api/orders").then((r) => r.json())).orders);
  }, [router]);
  useEffect(() => { load(); const t = setInterval(load, 8000); return () => clearInterval(t); }, [load]);

  async function addDish() {
    setBusy(true);
    const res = await fetch("/api/menu", { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, price: Number(form.price) }) });
    const d = await res.json();
    setBusy(false);
    if (!res.ok) { setMsg(d.error); return; }
    setMsg(`"${d.item.name}" menu mein add ho gayi — customer side par foran nazar aayegi.`);
    setForm({ name: "", price: "", category: "Fast Food", description: "" }); load();
  }
  async function patch(id: string, body: object) {
    await fetch("/api/menu", { method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, ...body }) }); load();
  }
  async function remove(id: string, name: string) {
    if (!confirm(`"${name}" menu se delete kar dein?`)) return;
    await fetch(`/api/menu?id=${id}`, { method: "DELETE" }); load();
  }
  async function logout() { await fetch("/api/auth/logout", { method: "POST" }); router.push("/"); }
  const maxSale = Math.max(1, ...(stats?.days.map((d) => d.sale) || [1]));
  const maxDish = Math.max(1, ...(stats?.topDishes.map((d) => d.count) || [1]));
  const todayLine = new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

  const statCards = [
    { label: "Aaj ki sale", value: stats ? rs(stats.todaySale) : "…", sub: "aaj ke saaray orders", icon: I.wallet, cls: "a-c-amber", amber: true },
    { label: "Aaj ke orders", value: stats?.todayOrders ?? "…", sub: stats ? `kul ${stats.totalOrders} orders record mein` : "", icon: I.receipt, cls: "a-c-blue" },
    { label: "Active orders", value: stats?.activeOrders ?? "…", sub: "kitchen mein chal rahe hain", icon: I.flame, cls: "a-c-rose" },
    { label: "Sab se zyada bikne wali", value: stats?.topDishes[0]?.name ?? "…",
      sub: stats?.topDishes[0] ? `${stats.topDishes[0].count} dafa order hui` : "", icon: I.trophy, cls: "a-c-green", small: true },
  ];

  return (
    <div className="a-shell">
      {/* ===== Sidebar (mobile par topbar ban jata hai) ===== */}
      <aside className="a-sidebar">
        <a className="logo" href="/">
          <div className="logo-badge">Z</div>
          <div><h1>Zaika</h1><p>Admin Panel</p></div>
        </a>
        <nav className="a-side-nav">
          <a href="#dashboard" className="on">{I.grid} Dashboard</a>
          <a href="#sale">{I.chart} Sale Graph</a>
          <a href="#top">{I.trophy} Top Dishes</a>
          <a href="#menu">{I.menu} Menu</a>
          <a href="#orders">{I.receipt} Orders</a>
        </nav>
        <div className="a-side-foot">
          <a href="/kitchen">{I.chef} Kitchen Screen</a>
          <a href="/">{I.eye} Customer Menu</a>
          <button onClick={logout}>{I.logout} Logout</button>
        </div>
      </aside>

      <main className="a-main" id="dashboard">
        <header className="a-head">
          <div>
            <h2>Admin Dashboard</h2>
            <p>{todayLine} · Sale, menu aur orders — sab ek jagah</p>
          </div>
          <span className="s-live"><i /> Live · har 8 second refresh</span>
        </header>

        <div className="a-stats">
          {statCards.map((c) => (
            <div className={`a-stat ${c.cls}`} key={c.label}>
              <div className="a-stat-icon">{c.icon}</div>
              <div className="a-stat-body">
                <p>{c.label}</p>
                <h3 className={c.small ? "a-stat-small" : ""}>{c.amber ? <span>{c.value}</span> : c.value}</h3>
                {c.sub && <small>{c.sub}</small>}
              </div>
            </div>))}
        </div>

        <div className="a-two">
          <section className="panel a-panel" id="sale">
            <div className="a-panel-head">{I.chart}<h3>Pichle 7 din ki sale</h3></div>
            <div className="chart a-chart">{stats?.days.map((d, i) => (
              <div className="bar" key={d.label} title={`${d.label}: ${rs(d.sale)} · ${d.count} orders`}>
                <b>{d.sale >= 1000 ? `${(d.sale / 1000).toFixed(1)}k` : d.sale}</b>
                <i className={i === (stats.days.length - 1) ? "a-bar-today" : ""}
                  style={{ height: `${Math.max(4, (d.sale / maxSale) * 128)}px` }} />
                <small>{i === (stats.days.length - 1) ? "Aaj" : d.label}</small>
              </div>))}
            </div>
          </section>

          <section className="panel a-panel" id="top">
            <div className="a-panel-head">{I.trophy}<h3>Top dishes</h3></div>
            <div className="a-top-list">
              {stats?.topDishes.map((d, i) => (
                <div className="a-top-row" key={d.name}>
                  <span className={`a-rank ${i === 0 ? "a-rank-1" : ""}`}>{i + 1}</span>
                  <div className="a-top-body">
                    <div className="a-top-line"><b>{d.name}</b><span>{d.count} orders</span></div>
                    <div className="a-top-track"><i style={{ width: `${(d.count / maxDish) * 100}%` }} /></div>
                  </div>
                </div>))}
              {(!stats || stats.topDishes.length === 0) && <p className="a-muted">Abhi data load ho raha hai…</p>}
            </div>
          </section>
        </div>

        <section className="panel a-panel">
          <div className="a-panel-head">{I.plus}<h3>Nayi dish add karein</h3></div>
          <div className="a-form-grid">
            <div className="field"><label>Dish ka naam</label>
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Masalan: Malai Boti" /></div>
            <div className="field"><label>Price (Rs.)</label>
              <input value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} placeholder="650" inputMode="numeric" /></div>
            <div className="field"><label>Category</label>
              <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                {["Karahi & BBQ", "Burgers", "Rice", "Fast Food", "Drinks", "Dessert"].map((c) => <option key={c}>{c}</option>)}
              </select></div>
            <div className="field"><label>Description</label>
              <input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Choti si tafseel" /></div>
          </div>
          {msg && <div className="ok">{msg}</div>}
          <button className="btn" onClick={addDish} disabled={busy || !form.name || !form.price}>
            {busy ? "Add ho rahi hai…" : "Menu Mein Add Karein"}</button>
        </section>

        <section className="panel a-panel" id="menu">
          <div className="a-panel-head">{I.menu}<h3>Menu ({menu.length} dishes)</h3></div>
          <div className="a-tablewrap"><table className="a-table">
            <thead><tr><th>Dish</th><th>Category</th><th>Price</th><th>Status</th><th style={{ textAlign: "right" }}>Action</th></tr></thead>
            <tbody>{menu.map((m) => (
              <tr key={m.id}>
                <td><div className="a-dish">
                  {m.image
                    ? <img className="a-dish-img" src={m.image} alt={m.name} loading="lazy" />
                    : <span className="a-dish-img a-dish-fallback" style={{ background: m.gradient || "var(--panel2)" }}>{m.name[0]}</span>}
                  <div><b>{m.name}</b>{m.description && <small>{m.description}</small>}</div>
                </div></td>
                <td><span className="a-cat">{m.category}</span></td>
                <td className="a-price">{rs(m.price)}</td>
                <td><span className={`pill ${m.available ? "p-ready" : "p-served"}`}>{m.available ? "Available" : "Band"}</span></td>
                <td style={{ whiteSpace: "nowrap", textAlign: "right" }}>
                  <button className="small-btn a-action" onClick={() => patch(m.id, { available: !m.available })}>
                    {m.available ? <>{I.eyeOff} Band Karein</> : <>{I.eye} Chalu Karein</>}</button>{" "}
                  <button className="small-btn danger a-action" onClick={() => remove(m.id, m.name)}>
                    {I.trash} Delete</button>
                </td></tr>))}
            </tbody></table></div>
        </section>

        <section className="panel a-panel" id="orders">
          <div className="a-panel-head">{I.receipt}<h3>Orders history (latest 15)</h3></div>
          <div className="a-tablewrap"><table className="a-table">
            <thead><tr><th>Order</th><th>Table</th><th>Customer</th><th>Items</th><th>Total</th><th>Status</th><th>Waqt</th></tr></thead>
            <tbody>{orders.slice(0, 15).map((o) => (
              <tr key={o.id}>
                <td><b>#{o.number}</b></td>
                <td><span className="a-tablebadge">{o.table}</span></td>
                <td>{o.customer}</td>
                <td className="a-muted">{o.items.reduce((s, i) => s + i.qty, 0)} item</td>
                <td className="a-price">{rs(o.total)}</td>
                <td><span className={`pill p-${o.status}`}>{LABEL[o.status]}</span></td>
                <td className="a-muted">{new Date(o.createdAt).toLocaleString("en-GB", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}</td>
              </tr>))}
            </tbody></table></div>
        </section>
      </main>
    </div>
  );
}
