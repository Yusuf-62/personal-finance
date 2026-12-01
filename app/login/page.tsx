"use client";

import { FormEvent, useState } from "react";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    setPending(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const result = (await response.json()) as { error?: string; message?: string };

      if (!response.ok) {
        setError(result.error ?? "Tidak dapat mengirim tautan masuk. Coba lagi.");
        return;
      }

      setMessage(result.message ?? "Periksa inbox email untuk tautan masuk.");
    } catch {
      setError("Tidak dapat menghubungi server. Periksa koneksi lalu coba lagi.");
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="login-shell">
      <section className="login-card">
        <div className="login-brand"><span className="brand-mark">my</span><span>finance</span></div>
        <p className="eyebrow">PERSONAL FINANCE</p>
        <h1>Masuk dengan email</h1>
        <p className="muted">Kami akan mengirim tautan masuk sekali pakai ke inbox Anda.</p>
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
          {message && <p className="muted" role="status">{message}</p>}
          {error && <p className="login-error" role="alert">{error}</p>}
          <button className="primary-button login-submit" type="submit" disabled={pending}>
            {pending ? "Mengirim tautan..." : "Kirim tautan masuk"}
          </button>
        </form>
      </section>
    </main>
  );
}
