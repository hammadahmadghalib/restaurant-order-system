"use client";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type Stats = { todaySale: number; todayOrders: number; totalOrders: number; activeOrders: number;
  topDishes: { name: string; count: number }[]; days: { label: string; sale: number; count: number }[] };
type MenuItem = { id: string; name: string; price: number; category: string; available: boolean };
type Order = { id: string; number: number; table: string; customer: string; total: number; status: string; createdAt: number };
const rs = (n: number) => "Rs. " + n.toLocaleString("en-PK");
const LABEL: Record<string, string> = { received: "Naya", preparing: "Ban Raha", ready: "Tayyar", served: "Serve" };

export default function AdminPage() {
  const router = useRouter();
  const [stats, setStats] = useState<Stats | null>(null);
  const [menu, setMenu] = useState<MenuItem[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [form, setForm] = useState({ name: "", price: "", category: "Fast Food", description: "" });
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    const s = await fetch("/api/admin/stats");
    if (s.status === 401) { router.push("/login?next=/admin"); return; }
    setStats(await s.json());
    setMenu((await fetch("/api/menu").then((r) => r.json())).menu);
    setOrders((await fetch("/api/orders").then((r) => r.json())).orders);
  }, [router]);
  useEffect(() => { load(); const t = setInterval(load, 8000); return () => clearInterval(t); }, [load]);

  async function addDish() {
    const res = await fetch("/api/menu", { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, price: Number(form.price) }) });
    const d = await res.json();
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

  return (
    <main className="wrap">
      <header className="topbar">
        <div className="logo"><div className="logo-badge">Z</div>
          <div><h1>Admin Dashboard</h1><p>Sale, menu aur orders — sab ek jagah</p></div></div>
        <nav className="nav"><a href="/">Menu</a><a href="/kitchen">Kitchen</a>
          <button className="small-btn" onClick={logout}>Logout</button></nav>
      </header>

      <div className="stats">
        <div className="stat"><p>Aaj ki sale</p><h3><span>{stats ? rs(stats.todaySale) : "…"}</span></h3></div>
        <div className="stat"><p>Aaj ke orders</p><h3>{stats?.todayOrders ?? "…"}</h3></div>
        <div className="stat"><p>Active orders</p><h3>{stats?.activeOrders ?? "…"}</h3></div>
        <div className="stat"><p>Sab se zyada bikne wali</p>
          <h3 style={{ fontSize: 21 }}>{stats?.topDishes[0]?.name ?? "…"}</h3>
          <p style={{ textTransform: "none", letterSpacing: 0 }}>{stats?.topDishes[0] ? `${stats.topDishes[0].count} dafa order hui` : ""}</p></div>
      </div>

      <section className="panel"><h3>Pichle 7 din ki sale</h3>
        <div className="chart">{stats?.days.map((d) => (
          <div className="bar" key={d.label}><b>{Math.round(d.sale / 1000)}k</b>
            <i style={{ height: `${Math.max(4, (d.sale / maxSale) * 120)}px` }} /><small>{d.label}</small></div>))}
        </div>
      </section>

      <section className="panel"><h3>Top dishes</h3>
        <table><tbody>{stats?.topDishes.map((d, i) => (
          <tr key={d.name}><td style={{ width: 36, color: "var(--amber)", fontWeight: 800 }}>{i + 1}</td>
            <td>{d.name}</td><td style={{ textAlign: "right" }}><b>{d.count}</b> orders</td></tr>))}
        </tbody></table>
      </section>

      <section className="panel"><h3>Nayi dish add karein</h3>
        <div className="two">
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
        <button className="btn" onClick={addDish} disabled={!form.name || !form.price}>Menu Mein Add Karein</button>
      </section>

      <section className="panel"><h3>Menu ({menu.length} dishes)</h3>
        <div style={{ overflowX: "auto" }}><table>
          <thead><tr><th>Dish</th><th>Category</th><th>Price</th><th>Status</th><th></th></tr></thead>
          <tbody>{menu.map((m) => (
            <tr key={m.id}><td><b>{m.name}</b></td><td>{m.category}</td><td>{rs(m.price)}</td>
              <td><span className={`pill ${m.available ? "p-ready" : "p-served"}`}>{m.available ? "Available" : "Band"}</span></td>
              <td style={{ whiteSpace: "nowrap", textAlign: "right" }}>
                <button className="small-btn" onClick={() => patch(m.id, { available: !m.available })}>
                  {m.available ? "Band Karein" : "Chalu Karein"}</button>{" "}
                <button className="small-btn danger" onClick={() => remove(m.id, m.name)}>Delete</button>
              </td></tr>))}
          </tbody></table></div>
      </section>

      <section className="panel"><h3>Orders history (latest 15)</h3>
        <div style={{ overflowX: "auto" }}><table>
          <thead><tr><th>Order</th><th>Table</th><th>Customer</th><th>Total</th><th>Status</th><th>Waqt</th></tr></thead>
          <tbody>{orders.slice(0, 15).map((o) => (
            <tr key={o.id}><td><b>#{o.number}</b></td><td>{o.table}</td><td>{o.customer}</td>
              <td>{rs(o.total)}</td><td><span className={`pill p-${o.status}`}>{LABEL[o.status]}</span></td>
              <td>{new Date(o.createdAt).toLocaleString("en-GB", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}</td></tr>))}
          </tbody></table></div>
      </section>
    </main>
  );
}
