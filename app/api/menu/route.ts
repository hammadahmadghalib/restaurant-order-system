import { NextResponse } from "next/server";
import { getMenu, addMenuItem, updateMenuItem, deleteMenuItem } from "@/lib/store";
import { currentUser } from "@/lib/auth";

export async function GET() { return NextResponse.json({ menu: getMenu() }); }

export async function POST(req: Request) {
  if (!(await currentUser())) return NextResponse.json({ error: "Login required" }, { status: 401 });
  const b = await req.json().catch(() => null);
  if (!b?.name || typeof b.price !== "number" || b.price <= 0 || !b.category)
    return NextResponse.json({ error: "Name, sahi price aur category lazmi hai" }, { status: 400 });
  const item = addMenuItem({ name: String(b.name).slice(0,80), description: String(b.description||"").slice(0,160),
    price: Math.round(b.price), category: String(b.category).slice(0,40),
    gradient: "linear-gradient(135deg,#7c2d12,#ea580c)", available: true });
  return NextResponse.json({ item }, { status: 201 });
}
export async function PATCH(req: Request) {
  if (!(await currentUser())) return NextResponse.json({ error: "Login required" }, { status: 401 });
  const b = await req.json().catch(() => null);
  if (!b?.id) return NextResponse.json({ error: "id lazmi hai" }, { status: 400 });
  const patch: Record<string, unknown> = {};
  if (typeof b.price === "number" && b.price > 0) patch.price = Math.round(b.price);
  if (typeof b.available === "boolean") patch.available = b.available;
  if (typeof b.name === "string" && b.name.trim()) patch.name = b.name.trim().slice(0,80);
  const item = updateMenuItem(b.id, patch);
  return item ? NextResponse.json({ item }) : NextResponse.json({ error: "Item nahi mila" }, { status: 404 });
}
export async function DELETE(req: Request) {
  if (!(await currentUser())) return NextResponse.json({ error: "Login required" }, { status: 401 });
  const id = new URL(req.url).searchParams.get("id");
  if (!id || !deleteMenuItem(id)) return NextResponse.json({ error: "Item nahi mila" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
