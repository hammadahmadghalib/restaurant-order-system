import { createHmac, scryptSync, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";

// Demo admin account (showcase ke liye). Production mein users table
// (db/schema.sql) se aayega — password hamesha scrypt hash mein store hota hai,
// plain text kabhi nahi.
const ADMIN_USER = process.env.ADMIN_USER || "admin";
const ADMIN_PASS_HASH = (() => {
  const salt = "ros-demo-salt";
  return { salt, hash: scryptSync(process.env.ADMIN_PASSWORD || "admin123", salt, 32).toString("hex") };
})();
const SECRET = process.env.SESSION_SECRET || "ros-dev-secret-change-in-production";

export function verifyCredentials(user: string, pass: string): boolean {
  if (user !== ADMIN_USER) return false;
  const candidate = scryptSync(pass, ADMIN_PASS_HASH.salt, 32);
  return timingSafeEqual(candidate, Buffer.from(ADMIN_PASS_HASH.hash, "hex"));
}

function sign(payload: string): string {
  return createHmac("sha256", SECRET).update(payload).digest("hex");
}
export function makeSession(user: string): string {
  const payload = Buffer.from(JSON.stringify({ user, exp: Date.now() + 12 * 3600000 })).toString("base64url");
  return `${payload}.${sign(payload)}`;
}
export async function currentUser(): Promise<string | null> {
  const token = (await cookies()).get("ros_session")?.value;
  if (!token) return null;
  const [payload, sig] = token.split(".");
  if (!payload || !sig || sign(payload) !== sig) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString());
    return data.exp > Date.now() ? data.user : null;
  } catch { return null; }
}
