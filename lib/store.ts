// Data layer (repository pattern).
// Demo mode: in-memory store seeded with menu + historical orders, so the
// showcase runs anywhere with zero setup. Production: swap this file's
// functions for Neon Postgres queries — schema is in db/schema.sql and the
// function signatures stay the same, so API routes/UI do not change.

export type MenuItem = {
  id: string; name: string; description: string; price: number;
  category: string; gradient: string; tag?: string; available: boolean;
};
export type OrderItem = { menuId: string; name: string; price: number; qty: number };
export type OrderStatus = "received" | "preparing" | "ready" | "served";
export type Order = {
  id: string; number: number; table: string; customer: string;
  items: OrderItem[]; total: number; status: OrderStatus;
  note?: string; createdAt: number;
};

const seedMenu: MenuItem[] = [
  { id: "m1", name: "Chicken Karahi (Half)", description: "Desi ghee, adrak, hari mirch — garam garam", price: 1450, category: "Karahi & BBQ", gradient: "linear-gradient(135deg,#7c2d12,#ea580c)", tag: "Best Seller", available: true },
  { id: "m2", name: "Chicken Tikka Piece", description: "Angaaron par bhuna, chaat masala ke saath", price: 380, category: "Karahi & BBQ", gradient: "linear-gradient(135deg,#991b1b,#f97316)", available: true },
  { id: "m3", name: "Seekh Kebab (4 pc)", description: "Naram, juicy, pudina chutney", price: 620, category: "Karahi & BBQ", gradient: "linear-gradient(135deg,#78350f,#d97706)", available: true },
  { id: "m4", name: "Zinger Burger", description: "Crispy fillet, cheese, house sauce, fries", price: 550, category: "Burgers", gradient: "linear-gradient(135deg,#854d0e,#eab308)", tag: "Popular", available: true },
  { id: "m5", name: "Smash Beef Burger", description: "Double patty, cheddar, caramelized onion", price: 780, category: "Burgers", gradient: "linear-gradient(135deg,#581c87,#db2777)", available: true },
  { id: "m6", name: "Chicken Biryani", description: "Sindhi masala, raita aur salad ke saath", price: 420, category: "Rice", gradient: "linear-gradient(135deg,#9a3412,#f59e0b)", tag: "Best Seller", available: true },
  { id: "m7", name: "Chicken Fried Rice", description: "Wok tossed, anda aur sabzi", price: 480, category: "Rice", gradient: "linear-gradient(135deg,#365314,#84cc16)", available: true },
  { id: "m8", name: "Alfredo Pasta", description: "Creamy white sauce, grilled chicken", price: 850, category: "Fast Food", gradient: "linear-gradient(135deg,#713f12,#facc15)", available: true },
  { id: "m9", name: "Loaded Fries", description: "Cheese sauce, chicken chunks, jalapeno", price: 450, category: "Fast Food", gradient: "linear-gradient(135deg,#7f1d1d,#ef4444)", available: true },
  { id: "m10", name: "Mint Margarita", description: "Thanda, fresh pudina aur lemon", price: 250, category: "Drinks", gradient: "linear-gradient(135deg,#064e3b,#10b981)", available: true },
  { id: "m11", name: "Cold Drink (Can)", description: "Chilled 345ml", price: 150, category: "Drinks", gradient: "linear-gradient(135deg,#1e3a8a,#38bdf8)", available: true },
  { id: "m12", name: "Gulab Jamun (4 pc)", description: "Garam, khoya walay", price: 300, category: "Dessert", gradient: "linear-gradient(135deg,#831843,#f472b6)", available: true },
];

function seedOrders(menu: MenuItem[]): Order[] {
  const orders: Order[] = [];
  let n = 1000;
  const now = Date.now();
  // 7 din ki history admin graph ke liye (deterministic pattern)
  const perDay = [9, 12, 8, 14, 11, 16, 7];
  for (let d = 6; d >= 0; d--) {
    for (let i = 0; i < perDay[6 - d]; i++) {
      const a = menu[(i * 3 + d) % menu.length];
      const b = menu[(i * 5 + d + 2) % menu.length];
      const items: OrderItem[] = [
        { menuId: a.id, name: a.name, price: a.price, qty: 1 + (i % 2) },
        { menuId: b.id, name: b.name, price: b.price, qty: 1 },
      ];
      orders.push({
        id: `seed-${d}-${i}`, number: ++n, table: String(1 + (i % 12)),
        customer: ["Ahmed", "Fatima", "Ali", "Ayesha", "Usman", "Mahnoor"][i % 6],
        items, total: items.reduce((s, x) => s + x.price * x.qty, 0),
        status: d === 0 && i >= perDay[6] - 2 ? (i % 2 ? "preparing" : "received") : "served",
        createdAt: now - d * 86400000 - (perDay[6 - d] - i) * 3600000,
      });
    }
  }
  return orders;
}

type DB = { menu: MenuItem[]; orders: Order[]; seq: number };
const g = globalThis as unknown as { __rosDb?: DB };
function db(): DB {
  if (!g.__rosDb) {
    const menu = structuredClone(seedMenu);
    const orders = seedOrders(menu);
    g.__rosDb = { menu, orders, seq: Math.max(...orders.map((o) => o.number)) };
  }
  return g.__rosDb;
}

export const getMenu = () => db().menu;
export function addMenuItem(item: Omit<MenuItem, "id">): MenuItem {
  const created = { ...item, id: `m${Date.now()}` };
  db().menu.push(created);
  return created;
}
export function updateMenuItem(id: string, patch: Partial<MenuItem>): MenuItem | null {
  const item = db().menu.find((m) => m.id === id);
  if (!item) return null;
  Object.assign(item, patch, { id });
  return item;
}
export function deleteMenuItem(id: string): boolean {
  const d = db();
  const before = d.menu.length;
  d.menu = d.menu.filter((m) => m.id !== id);
  return d.menu.length < before;
}
export const getOrders = () => [...db().orders].sort((a, b) => b.createdAt - a.createdAt);
export const getOrder = (id: string) => db().orders.find((o) => o.id === id) ?? null;
export function createOrder(input: { table: string; customer: string; note?: string; items: { menuId: string; qty: number }[] }): Order {
  const d = db();
  // Server-side pricing: client ki bheji price par kabhi bharosa nahi —
  // price hamesha menu (database) se aati hai.
  const items: OrderItem[] = input.items.map(({ menuId, qty }) => {
    const m = d.menu.find((x) => x.id === menuId && x.available);
    if (!m) throw new Error(`Item available nahi: ${menuId}`);
    return { menuId: m.id, name: m.name, price: m.price, qty };
  });
  const order: Order = {
    id: `ord-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    number: ++d.seq, table: input.table, customer: input.customer, note: input.note,
    items, total: items.reduce((s, x) => s + x.price * x.qty, 0),
    status: "received", createdAt: Date.now(),
  };
  d.orders.push(order);
  return order;
}
export function setOrderStatus(id: string, status: OrderStatus): Order | null {
  const order = getOrder(id);
  if (!order) return null;
  order.status = status;
  return order;
}
