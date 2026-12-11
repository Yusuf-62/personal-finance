"use client";

import Image from "next/image";
import { FormEvent, useState } from "react";
import { AlertCircle } from "lucide-react";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setPending(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const result = (await response.json()) as { error?: string };

      if (!response.ok) {
        setError(result.error ?? "Login gagal. Periksa email dan password.");
        return;
      }

      window.location.replace("/");
    } catch {
      setError("Tidak dapat menghubungi server. Periksa koneksi lalu coba lagi.");
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="login-shell">
      <section className="login-card">
        <div className="login-brand">
          <Image
            className="login-app-icon"
            src="/icons/finance-app.svg"
            alt=""
            width={40}
            height={40}
            unoptimized
          />
          <span>my<span className="brand-accent">finance</span></span>
        </div>
        <p className="eyebrow">PERSONAL FINANCE</p>
        <h1>Masuk ke akun</h1>
        <p className="muted">Masukkan email dan password akun Personal Finance Cloud Anda.</p>
        <form className="login-form" onSubmit={submit}>
          <label className="field-label" htmlFor="email">Alamat email</label>
          <input
            className="form-input"
            id="email"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="username"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            maxLength={320}
            required
          />
          <label className="field-label" htmlFor="password">Password</label>
          <input
            className="form-input"
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            maxLength={1024}
            required
          />
          {error && (
            <div className="login-error" role="alert">
              <AlertCircle size={17} />
              <span>{error}</span>
            </div>
          )}
          <button className="primary-button login-submit" type="submit" disabled={pending}>
            {pending ? "Memverifikasi..." : "Masuk"}
          </button>
        </form>
      </section>
    </main>
  );
}
