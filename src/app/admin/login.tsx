"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function Login({
  configured,
  development,
  database = true,
}: {
  configured: boolean;
  development: boolean;
  database?: boolean;
}) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const body = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        setError(body.error ?? "Could not sign in.");
        return;
      }
      router.refresh();
    } catch {
      setError("Could not reach the editor.");
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="shell flex min-h-[70vh] items-center py-16">
      <form onSubmit={submit} className="w-full max-w-md border border-ink/10 bg-paper p-6 sm:p-8">
        <p className="eyebrow text-brown">Clinic editor</p>
        <h1 className="mt-3 font-display text-4xl tracking-[-0.04em]">Sign in</h1>
        <p className="mt-3 text-sm leading-relaxed text-brown">
          This changes the words, hours, and photographs on the website. It does not change the design.
        </p>
        {!configured && development ? (
          <p className="mt-3 text-sm text-brown">
            A clinic password is not set yet. The development server still accepts its local sign-in.
          </p>
        ) : null}
        {!configured && !development ? (
          <p className="mt-3 text-sm text-red">Set a clinic password on the server before signing in.</p>
        ) : null}
        {!database && !development ? (
          <p className="mt-3 text-sm text-red">
            The clinic database is not connected on this host. Add the same database URL the patient schedule uses
            before signing in. The public pages stay on their published copy.
          </p>
        ) : null}
        <label className="mt-6 block text-sm">
          <span className="text-brown">Editor password</span>
          <input
            type="password"
            name="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="mt-1 h-12 w-full border border-ink/15 bg-paper px-3 text-base outline-none focus-visible:border-ink"
          />
        </label>
        {error ? (
          <p role="alert" className="mt-3 text-sm text-red">
            {error}
          </p>
        ) : null}
        <button type="submit" disabled={pending} className="mt-6 h-12 w-full bg-ink text-paper disabled:opacity-60">
          {pending ? "Signing in…" : "Open the editor"}
        </button>
      </form>
    </main>
  );
}
