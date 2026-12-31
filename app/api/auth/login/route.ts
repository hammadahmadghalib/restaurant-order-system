import { NextResponse } from "next/server";
import { verifyCredentials, makeSession } from "@/lib/auth";
export async function POST(req: Request) {
  const b = await req.json().catch(() => null);
  if (!b?.user || !b?.pass || !verifyCredentials(String(b.user), String(b.pass)))
    return NextResponse.json({ error: "Username ya password galat hai" }, { status: 401 });
  const res = NextResponse.json({ ok: true, user: b.user });
  res.cookies.set("ros_session", makeSession(String(b.user)),
    { httpOnly: true, sameSite: "lax", path: "/", maxAge: 12 * 3600 });
  return res;
}
