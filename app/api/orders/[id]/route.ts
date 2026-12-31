import { NextResponse } from "next/server";
import { getOrder, setOrderStatus, type OrderStatus } from "@/lib/store";
import { currentUser } from "@/lib/auth";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const order = getOrder((await params).id);
  return order ? NextResponse.json({ order }) : NextResponse.json({ error: "Order nahi mila" }, { status: 404 });
}
const FLOW: OrderStatus[] = ["received", "preparing", "ready", "served"];
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await currentUser())) return NextResponse.json({ error: "Login required" }, { status: 401 });
  const b = await req.json().catch(() => null);
  if (!FLOW.includes(b?.status)) return NextResponse.json({ error: "Galat status" }, { status: 400 });
  const order = setOrderStatus((await params).id, b.status);
  return order ? NextResponse.json({ order }) : NextResponse.json({ error: "Order nahi mila" }, { status: 404 });
}
