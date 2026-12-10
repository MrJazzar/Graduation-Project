"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { api } from "@/lib/api";

type LoginResponse = { access_token: string };
type Me = { role: "doctor" | "doctor_assistant" | "patient" | "admin"; full_name: string };

export default function LoginPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    const form = new FormData(event.currentTarget);
    try {
      const result = await api<LoginResponse>("/api/v1/auth/login", { method: "POST", body: JSON.stringify({ email: form.get("email"), password: form.get("password") }) });
      localStorage.setItem("mednexa_token", result.access_token);
      const me = await api<Me>("/api/v1/auth/me");
      localStorage.setItem("mednexa_user", JSON.stringify(me));
      router.push(
        me.role === "doctor"
          ? "/doctor"
          : me.role === "doctor_assistant"
            ? "/doctor-assistant"
            : me.role === "admin"
              ? "/admin"
              : "/patient",
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to sign in");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="grid min-h-screen place-items-center px-4">
      <form onSubmit={submit} className="card w-full max-w-md p-8">
        <Link href="/" className="mb-8 flex items-center gap-2 text-xl font-bold"><span className="grid h-9 w-9 place-items-center rounded-xl bg-medical text-white">M</span>MedNexa</Link>
        <h1 className="text-2xl font-bold text-navy">Welcome back</h1>
        <p className="mt-1 text-sm text-slate-500">Sign in to your clinical workspace</p>
        {error && <div className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</div>}
        <label className="mt-6 block text-sm font-bold">Email<input name="email" type="email" className="input mt-2" placeholder="doctor@mednexa.demo" required /></label>
        <label className="mt-4 block text-sm font-bold">Password<input name="password" type="password" className="input mt-2" required /></label>
        <button className="btn mt-6 w-full bg-medical py-3 text-white" disabled={loading}>{loading ? "Signing in..." : "Sign in"}</button>
        <div className="mt-5 flex justify-between text-sm"><Link href="/forgot-password" className="text-medical">Forgot password?</Link><Link href="/register" className="text-medical">Create account</Link></div>
      </form>
    </main>
  );
}
