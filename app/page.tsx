"use client";
import { useEffect, useMemo, useRef, useState } from "react";

type MenuItem = { id: string; name: string; description: string; price: number; category: string; gradient: string; tag?: string; available: boolean };
type Order = { id: string; number: number; table: string; total: number; status: string; items: { name: string; qty: number; price: number }[] };

const rs = (n: number) => "Rs. " + n.toLocaleString("en-PK");
const STEPS = [
  { key: "received", label: "Order Mil Gaya" },
  { key: "preparing", label: "Ban Raha Hai" },
  { key: "ready", label: "Tayyar Hai" },
  { key: "served", label: "Serve Ho Gaya" },
];

export default function CustomerPage() {
  const [menu, setMenu] = useState<MenuItem[]>([]);
  const [cat, setCat] = useState("Sab");
  const [query, setQuery] = useState("");
  const [cart, setCart] = useState<Record<string, number>>({});
  const [sheet, setSheet] = useState(false);
  const [table, setTable] = useState("");
  const [name, setName] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [order, setOrder] = useState<Order | null>(null);
  const poll = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => { fetch("/api/menu").then((r) => r.json()).then((d) => setMenu(d.menu || [])); }, []);
  useEffect(() => {
    if (!order || order.status === "served") return;
    poll.current = setInterval(async () => {
      const d = await fetch(`/api/orders/${order.id}`).then((r) => r.json()).catch(() => null);
      if (d?.order) setOrder(d.order);
    }, 3000);
    return () => { if (poll.current) clearInterval(poll.current); };
  }, [order?.id, order?.status]);

  const cats = ["Sab", ...Array.from(new Set(menu.map((m) => m.category)))];
  const shown = menu.filter((m) => m.available && (cat === "Sab" || m.category === cat) &&
    m.name.toLowerCase().includes(query.toLowerCase()));
  const cartItems = Object.entries(cart).filter(([, q]) => q > 0)
    .map(([id, qty]) => ({ item: menu.find((m) => m.id === id)!, qty })).filter((x) => x.item);
  const total = cartItems.reduce((s, x) => s + x.item.price * x.qty, 0);
  const count = cartItems.reduce((s, x) => s + x.qty, 0);
  const setQty = (id: string, qty: number) => setCart((c) => ({ ...c, [id]: Math.max(0, qty) }));

  async function placeOrder() {
    setError(""); setBusy(true);
    try {
      const res = await fetch("/api/orders", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ table, customer: name || "Guest", note,
          items: cartItems.map((x) => ({ menuId: x.item.id, qty: x.qty })) }) });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "Order nahi gaya");
      setOrder(d.order); setCart({}); setSheet(false);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e) { setError(e instanceof Error ? e.message : "Order nahi gaya"); }
    setBusy(false);
  }
  const stepIdx = order ? STEPS.findIndex((s) => s.key === order.status) : -1;

  return (
    <main className="wrap">
      <header className="topbar">
        <div className="logo"><div className="logo-badge">Z</div>
          <div><h1>Zaika Restaurant</h1><p>Table se order karein, live status dekhein</p></div></div>
        <nav className="nav"><a href="/kitchen">Kitchen</a><a href="/admin">Admin</a></nav>
      </header>

      {order && (
        <section className="panel" style={{ borderColor: "var(--amber)" }}>
          <div className="row"><h3 style={{ margin: 0 }}>Order #{order.number} — Table {order.table}</h3>
            <b style={{ color: "var(--amber)" }}>{rs(order.total)}</b></div>
          <div className="track">
            {STEPS.map((s, i) => (
              <div key={s.key} className={`step ${i <= stepIdx ? "done" : ""}`}>
                <div className="dot">{i < stepIdx ? "✓" : i + 1}</div><p>{s.label}</p>
              </div>))}
          </div>
          <p style={{ color: "var(--muted)", fontSize: 14 }}>
            {order.status === "ready" ? "Aap ka khana tayyar hai, waiter la raha hai."
              : order.status === "served" ? "Shukriya! Umeed hai khana pasand aaya."
              : "Status khud update hota rahega, page band na karein."}</p>
        </section>
      )}

      <section className="hero">
        <h2>Aaj kya khayein ge? <span>Garam, taza, mazaydaar.</span></h2>
        <p>Menu se pasand chunein, table number likhein — order seedha kitchen mein jayega aur status yahin live nazar aayega.</p>
      </section>
      <input className="search" placeholder="Dish dhoondein… masalan biryani" value={query} onChange={(e) => setQuery(e.target.value)} />
      <div className="cats">{cats.map((c) => (
        <button key={c} className={`cat ${cat === c ? "on" : ""}`} onClick={() => setCat(c)}>{c}</button>))}</div>

      <div className="grid">
        {shown.map((m, i) => (
          <article className="card" key={m.id} style={{ animationDelay: `${i * 40}ms` }}>
            <div className="card-img" style={{ background: m.gradient }}>
              {m.tag && <span className="tag">{m.tag}</span>}
              <span className="initial">{m.name[0]}</span>
            </div>
            <div className="card-body">
              <h3>{m.name}</h3><p>{m.description}</p>
              <div className="row"><span className="price">{rs(m.price)}</span>
                {cart[m.id] ? (
                  <div className="qty">
                    <button onClick={() => setQty(m.id, cart[m.id] - 1)}>−</button>
                    <b>{cart[m.id]}</b>
                    <button onClick={() => setQty(m.id, cart[m.id] + 1)}>+</button>
                  </div>
                ) : <button className="add" onClick={() => setQty(m.id, 1)}>Add +</button>}
              </div>
            </div>
          </article>))}
      </div>
      {shown.length === 0 && <div className="empty">Is naam ki koi dish nahi mili. Doosra naam try karein.</div>}

      {count > 0 && !sheet && (
        <div className="cartbar">
          <div><b>{count} item</b><div style={{ color: "var(--muted)", fontSize: 13 }}>Total {rs(total)}</div></div>
          <button className="btn" onClick={() => setSheet(true)}>Order Karein →</button>
        </div>
      )}

      {sheet && (
        <div className="overlay" onClick={() => setSheet(false)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <h3>Aap ka order</h3>
            {cartItems.map((x) => (
              <div className="line-item" key={x.item.id}>
                <span>{x.item.name} × {x.qty}</span><b>{rs(x.item.price * x.qty)}</b></div>))}
            <div className="line-item" style={{ border: 0, fontSize: 18 }}>
              <b>Total</b><b style={{ color: "var(--amber)" }}>{rs(total)}</b></div>
            <div className="two">
              <div className="field"><label>Table number *</label>
                <input value={table} onChange={(e) => setTable(e.target.value)} placeholder="Masalan 5" inputMode="numeric" /></div>
              <div className="field"><label>Aap ka naam</label>
                <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Naam (optional)" /></div>
            </div>
            <div className="field"><label>Kitchen ke liye note</label>
              <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Masalan: mirch kam rakhein" /></div>
            {error && <div className="err">{error}</div>}
            <div className="row" style={{ marginTop: 8 }}>
              <button className="btn-ghost" onClick={() => setSheet(false)}>Wapas</button>
              <button className="btn" disabled={busy || !table.trim()} onClick={placeOrder}>
                {busy ? "Bhej raha hai…" : `Order Bhejein — ${rs(total)}`}</button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
