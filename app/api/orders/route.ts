import { NextResponse } from "next/server";
import { createOrder, getOrders } from "@/lib/store";
import { currentUser } from "@/lib/auth";

export async function GET() {
  if (!(await currentUser())) return NextResponse.json({ error: "Login required" }, { status: 401 });
  return NextResponse.json({ orders: getOrders() });
}
export async function POST(req: Request) {
  const b = await req.json().catch(() => null);
  if (!b || !Array.isArray(b.items) || b.items.length === 0)
    return NextResponse.json({ error: "Cart khaali hai" }, { status: 400 });
  if (!String(b.table || "").trim())
    return NextResponse.json({ error: "Table number lazmi hai" }, { status: 400 });
  const items = b.items.slice(0, 30).map((i: {menuId?: unknown; qty?: unknown}) => ({
    menuId: String(i.menuId || ""), qty: Math.min(20, Math.max(1, Math.floor(Number(i.qty) || 1))),
  }));
  try {
    const order = createOrder({ table: String(b.table).slice(0,10),
      customer: String(b.customer || "Guest").slice(0,40),
      note: b.note ? String(b.note).slice(0,200) : undefined, items });
    return NextResponse.json({ order }, { status: 201 });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Order fail" }, { status: 400 });
  }
}
