"use client";
import { useEffect, useRef, useState } from "react";

type MenuItem = { id: string; name: string; description: string; price: number; category: string; gradient: string; image?: string; tag?: string; available: boolean };
type Order = { id: string; number: number; table: string; total: number; status: string; items: { name: string; qty: number; price: number }[] };

const rs = (n: number) => "Rs. " + n.toLocaleString("en-PK");
const STEPS = [
  { key: "received", label: "Order Mil Gaya" },
  { key: "preparing", label: "Ban Raha Hai" },
  { key: "ready", label: "Tayyar Hai" },
  { key: "served", label: "Serve Ho Gaya" },
];

/* Asal SVG icons (emoji nahi) */
const I = {
  cart: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>,
  clock: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>,
  star: <svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01z"/></svg>,
  pin: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>,
  phone: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/></svg>,
  flame: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/></svg>,
  zap: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>,
  bell: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>,
  leaf: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"/><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/></svg>,
  search: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>,
  arrow: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M12 5l7 7-7 7"/></svg>,
};

export default function CustomerPage() {
  const [menu, setMenu] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [menuError, setMenuError] = useState(false);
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

  useEffect(() => {
    fetch("/api/menu").then((r) => r.json())
      .then((d) => setMenu(d.menu || []))
      .catch(() => setMenuError(true))
      .finally(() => setLoading(false));
  }, []);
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
  const goMenu = () => document.getElementById("menu")?.scrollIntoView({ behavior: "smooth" });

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
    <div className="c-page">
      {/* ===== Navbar ===== */}
      <header className="c-navbar">
        <div className="c-nav-inner">
          <a className="logo" href="#top">
            <div className="logo-badge">Z</div>
            <div><h1>Zaika Restaurant</h1><p>Garam, taza, mazaydaar</p></div>
          </a>
          <nav className="c-links">
            <a href="#menu">Menu</a>
            <a href="#why">Khaas Baat</a>
            <a href="#about">Hamare Baare Mein</a>
            <a href="#contact">Rabta</a>
          </nav>
          <button className="c-cartbtn" onClick={() => count > 0 ? setSheet(true) : goMenu()} aria-label="Cart">
            {I.cart}
            <span className="c-cartlabel">Cart</span>
            {count > 0 && <span className="c-badge">{count}</span>}
          </button>
        </div>
      </header>

      <main className="wrap c-main" id="top">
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
            <div className="row" style={{ flexWrap: "wrap" }}>
              <p style={{ color: "var(--muted)", fontSize: 14 }}>
                {order.status === "ready" ? "Aap ka khana tayyar hai, waiter la raha hai."
                  : order.status === "served" ? "Shukriya! Umeed hai khana pasand aaya."
                  : "Status khud update hota rahega, page band na karein."}</p>
              {order.status === "served" && (
                <button className="btn-ghost" onClick={() => { setOrder(null); goMenu(); }}>Naya Order Karein</button>)}
            </div>
          </section>
        )}

        {/* ===== Hero ===== */}
        <section className="c-hero" style={{ backgroundImage: "linear-gradient(90deg, rgba(20,16,13,.94) 30%, rgba(20,16,13,.45)), url(https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=1600&q=80&auto=format&fit=crop)" }}>
          <div className="c-hero-glow" aria-hidden="true" />
          <span className="c-hero-chip">{I.flame} Table se seedha kitchen tak</span>
          <h2>Aaj kya khayein ge?<br /><span>Garam, taza, mazaydaar.</span></h2>
          <p>Menu se pasand chunein, table number likhein — order seedha kitchen mein jayega
            aur status yahin live nazar aayega. Waiter ko bulane ki zaroorat nahi.</p>
          <div className="c-hero-cta">
            <button className="btn c-hero-btn" onClick={goMenu}>Order Karein {I.arrow}</button>
            <a className="btn-ghost c-hero-ghost" href="#about">Hamare Baare Mein</a>
          </div>
          <div className="c-hero-meta">
            <span>{I.clock} Roz 12pm – 12am khula</span>
            <span className="c-stars">{I.star}{I.star}{I.star}{I.star}{I.star} <b>4.9</b> rating</span>
            <span>{I.zap} 15–20 min mein tayyar</span>
          </div>
        </section>

        {/* ===== Categories + Menu ===== */}
        <section id="menu" className="c-section">
          <div className="c-sec-head">
            <span className="c-eyebrow">Hamara Menu</span>
            <h2>Pasand chunein, order karein</h2>
            <p>Har dish order par taza banti hai. Category chunein ya naam se dhoondein.</p>
          </div>
          <div className="c-searchwrap">
            <span className="c-searchicon">{I.search}</span>
            <input className="search c-search" placeholder="Dish dhoondein… masalan biryani"
              value={query} onChange={(e) => setQuery(e.target.value)} />
          </div>
          <div className="cats">{cats.map((c) => (
            <button key={c} className={`cat ${cat === c ? "on" : ""}`}
              onClick={() => setCat(c)}>{c}</button>))}</div>

          {loading && <div className="empty">Menu load ho raha hai…</div>}
          {!loading && menuError && (
            <div className="empty">Menu load nahi hua. Internet check karke page dobara kholein.</div>)}
          <div className="grid">
            {shown.map((m, i) => (
              <article className="card" key={m.id} style={{ animationDelay: `${i * 40}ms` }}>
                <div className="card-img" style={{ background: m.gradient }}>
                  {m.image
                    ? <img className="c-dishimg" src={m.image} alt={m.name} loading="lazy" />
                    : <span className="initial">{m.name[0]}</span>}
                  {m.tag && <span className="tag">{m.tag}</span>}
                </div>
                <div className="card-body">
                  <span className="c-card-cat">{m.category}</span>
                  <h3>{m.name}</h3><p>{m.description}</p>
                  <div className="row"><span className="price">{rs(m.price)}</span>
                    {cart[m.id] ? (
                      <div className="qty">
                        <button aria-label={`${m.name} kam karein`} onClick={() => setQty(m.id, cart[m.id] - 1)}>−</button>
                        <b>{cart[m.id]}</b>
                        <button aria-label={`${m.name} zyada karein`} onClick={() => setQty(m.id, cart[m.id] + 1)}>+</button>
                      </div>
                    ) : <button className="add" aria-label={`${m.name} cart mein dalein`} onClick={() => setQty(m.id, 1)}>Add +</button>}
                  </div>
                </div>
              </article>))}
          </div>
          {!loading && !menuError && shown.length === 0 && (
            <div className="empty">Is naam ki koi dish nahi mili. Doosra naam try karein.</div>)}
        </section>

        {/* ===== Why us ===== */}
        <section id="why" className="c-section">
          <div className="c-sec-head">
            <span className="c-eyebrow">Khaas Baat</span>
            <h2>Zaika kyun?</h2>
          </div>
          <div className="c-features">
            <div className="c-feature">
              <div className="c-ficon">{I.leaf}</div>
              <h3>Taza Khana</h3>
              <p>Har dish order milne par banti hai — pehle se rakha hua khana nahi milta.</p>
            </div>
            <div className="c-feature">
              <div className="c-ficon">{I.zap}</div>
              <h3>Tez Service</h3>
              <p>Order seedha kitchen screen par jata hai, is liye khana jaldi tayyar hota hai.</p>
            </div>
            <div className="c-feature">
              <div className="c-ficon">{I.bell}</div>
              <h3>Table Se Order</h3>
              <p>Waiter ka intezar nahi — phone se order karein aur live status dekhte rahein.</p>
            </div>
          </div>
        </section>

        {/* ===== About ===== */}
        <section id="about" className="c-section c-about">
          <div className="c-about-art"><img className="c-aboutimg" src="https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=900&q=80&auto=format&fit=crop" alt="Zaika Restaurant ka mahol" loading="lazy" /></div>
          <div>
            <span className="c-eyebrow">Hamare Baare Mein</span>
            <h2>Zaika — jahan har niwala yaadgar</h2>
            <p>Zaika Restaurant mein desi karahi, BBQ, biryani aur fast food ek hi jagah milta hai.
              Hamara waada saada hai: taza khana, saaf suthra mahol aur aisi service jis mein
              aap ko intezar na karna pare. Isi liye ab order table se seedha kitchen tak jata hai.</p>
            <div className="c-about-stats">
              <div><b>12+</b><span>Dishes</span></div>
              <div><b>4.9</b><span>Rating</span></div>
              <div><b>15 min</b><span>Aam tayyari</span></div>
            </div>
          </div>
        </section>
      </main>

      {/* ===== Footer ===== */}
      <footer className="c-footer" id="contact">
        <div className="c-footer-inner">
          <div className="c-foot-brand">
            <a className="logo" href="#top">
              <div className="logo-badge">Z</div>
              <div><h1>Zaika Restaurant</h1><p>Garam, taza, mazaydaar</p></div>
            </a>
            <p className="c-foot-note">Desi karahi, BBQ, biryani aur fast food —
              table se order karein, live status dekhein.</p>
          </div>
          <div className="c-foot-col">
            <h4>Links</h4>
            <a href="#menu">Menu</a>
            <a href="#why">Khaas Baat</a>
            <a href="#about">Hamare Baare Mein</a>
            <a href="#top">Upar Jayein</a>
          </div>
          <div className="c-foot-col">
            <h4>Rabta</h4>
            <span>{I.pin} Main Boulevard, Gulberg, Lahore</span>
            <span>{I.phone} 0300-1234567</span>
            <span>{I.clock} Roz 12pm – 12am</span>
          </div>
        </div>
        <div className="c-copy">© {new Date().getFullYear()} Zaika Restaurant — Saaray huqooq mehfooz hain.</div>
      </footer>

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
              <div className="line-item c-sheet-line" key={x.item.id}>
                <span>{x.item.name}<small>{rs(x.item.price)} fi item</small></span>
                <span className="qty c-sheet-qty">
                  <button aria-label={`${x.item.name} kam karein`} onClick={() => setQty(x.item.id, x.qty - 1)}>−</button>
                  <b>{x.qty}</b>
                  <button aria-label={`${x.item.name} zyada karein`} onClick={() => setQty(x.item.id, x.qty + 1)}>+</button>
                </span>
                <b>{rs(x.item.price * x.qty)}</b></div>))}
            {cartItems.length === 0 && <div className="empty" style={{ padding: 28 }}>Cart khaali hai.</div>}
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
              <button className="btn" disabled={busy || !table.trim() || count === 0} onClick={placeOrder}>
                {busy ? "Bhej raha hai…" : `Order Bhejein — ${rs(total)}`}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
