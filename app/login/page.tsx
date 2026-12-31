"use client";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

function LoginForm() {
  const router = useRouter();
  const next = useSearchParams().get("next") || "/admin";
  const [user, setUser] = useState("");
  const [pass, setPass] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit() {
    setBusy(true); setError("");
    const res = await fetch("/api/auth/login", { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ user, pass }) });
    if (res.ok) { router.push(next); return; }
    const d = await res.json().catch(() => ({}));
    setError(d.error || "Login nahi hua"); setBusy(false);
  }
  return (
    <main className="wrap"><div className="login-box">
      <div className="logo" style={{ marginBottom: 18 }}><div className="logo-badge">Z</div>
        <div><h1>Zaika Restaurant</h1><p>Staff login</p></div></div>
      <h2>Welcome back</h2>
      <p className="sub">Kitchen aur admin panel ke liye login karein.</p>
      <div className="field"><label>Username</label>
        <input value={user} onChange={(e) => setUser(e.target.value)} autoComplete="username" /></div>
      <div className="field"><label>Password</label>
        <input type="password" value={pass} onChange={(e) => setPass(e.target.value)}
          autoComplete="current-password" onKeyDown={(e) => e.key === "Enter" && submit()} /></div>
      {error && <div className="err">{error}</div>}
      <button className="btn" style={{ width: "100%" }} disabled={busy} onClick={submit}>
        {busy ? "Check ho raha hai…" : "Login Karein"}</button>
      <div className="demo-hint"><b>Demo account</b> (showcase ke liye)<br />
        Username: <b>admin</b> · Password: <b>admin123</b></div>
      <p style={{ textAlign: "center", marginTop: 18 }}>
        <a href="/" style={{ color: "var(--muted)", fontSize: 14 }}>← Customer menu par wapas</a></p>
    </div></main>
  );
}
function LoginFallback() {
  return (
    <main className="wrap"><div className="login-box">
      <div className="logo" style={{ marginBottom: 18 }}><div className="logo-badge">Z</div>
        <div><h1>Zaika Restaurant</h1><p>Staff login</p></div></div>
      <h2>Welcome back</h2>
      <p className="sub">Kitchen aur admin panel ke liye login karein.</p>
      <p className="sub">Load ho raha hai…</p>
      <div className="demo-hint"><b>Demo account</b> (showcase ke liye)<br />
        Username: <b>admin</b> · Password: <b>admin123</b></div>
    </div></main>
  );
}
export default function LoginPage() {
  return <Suspense fallback={<LoginFallback />}><LoginForm /></Suspense>;
}
