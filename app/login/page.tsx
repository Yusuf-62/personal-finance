"use client";

import Image from "next/image";
import { FormEvent, useState } from "react";
import { AlertCircle } from "lucide-react";

export default function LoginPage() {
  const [email, setEmail] = useState("");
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
        body: JSON.stringify({ email }),
      });
      const result = (await response.json()) as { error?: string };

      if (!response.ok) {
        setError(result.error ?? "Login gagal. Coba lagi.");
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
        <div className="login-brand"><Image className="login-app-icon" src="/icons/finance-app.svg" alt="" width={40} height={40} unoptimized/><span>my<span className="brand-accent">finance</span></span></div>
        <p className="eyebrow">PERSONAL FINANCE</p>
        <h1>Masuk dengan email</h1>
        <p className="muted">Masukkan alamat email akun Anda untuk membuka dashboard.</p>
        <form className="login-form" onSubmit={submit}>
          <label className="field-label" htmlFor="email">Alamat email</label>
          <input
            className="form-input"
            id="email"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
          {error && <div className="login-error" role="alert"><AlertCircle size={17}/><span>{error}</span></div>}
          <button className="primary-button login-submit" type="submit" disabled={pending}>
            {pending ? "Memeriksa..." : "Masuk"}
          </button>
        </form>
      </section>
    </main>
  );
}
