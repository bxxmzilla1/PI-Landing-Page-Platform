"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldIcon } from "@/components/BrandMark";
import { Button, Input, Label } from "@/components/admin/ui";

export default function LoginPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (res.ok && data.ok) {
        router.replace("/admin/leads");
        router.refresh();
        return;
      }
      setError(data.error ?? "Login failed.");
    } catch {
      setError("Could not reach the server.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center p-5">
      <form onSubmit={onSubmit} className="flex w-full max-w-[360px] flex-col gap-3 rounded-[14px] border border-line bg-white p-6">
        <div className="mb-2 flex items-center gap-2 text-[17px] font-extrabold">
          <ShieldIcon />
          Admin
        </div>
        <Label htmlFor="pw">Password</Label>
        <Input
          id="pw"
          type="password"
          autoComplete="current-password"
          autoFocus
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="-mt-1"
        />
        {error && (
          <p role="alert" className="m-0 text-sm font-bold text-[#B91C1C]">
            {error}
          </p>
        )}
        <Button type="submit" disabled={busy || !password} className="mt-1">
          {busy ? "Logging in..." : "Log in"}
        </Button>
      </form>
    </main>
  );
}
