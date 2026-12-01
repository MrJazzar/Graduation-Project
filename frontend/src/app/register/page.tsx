"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { api } from "@/lib/api";

export default function RegisterPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    try {
      const result = await api<{ access_token: string }>("/api/v1/auth/register", { method: "POST", body: JSON.stringify({ full_name: form.get("fullName"), email: form.get("email"), password: form.get("password") }) });
      localStorage.setItem("mednexa_token", result.access_token);
      router.push("/patient");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed");
    }
  }
  return (
    <main className="grid min-h-screen place-items-center px-4 py-10">
      <form onSubmit={submit} className="card w-full max-w-md p-8">
        <h1 className="text-2xl font-bold text-navy">Create patient account</h1>
        {error && <div className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</div>}
        <label className="mt-6 block text-sm font-bold">Full name<input name="fullName" className="input mt-2" minLength={2} required /></label>
        <label className="mt-4 block text-sm font-bold">Email<input name="email" type="email" className="input mt-2" required /></label>
        <label className="mt-4 block text-sm font-bold">Password<input name="password" type="password" className="input mt-2" minLength={8} required /></label>
        <button className="btn mt-6 w-full bg-medical py-3 text-white">Create account</button>
        <p className="mt-5 text-center text-sm"><Link href="/login" className="text-medical">Already have an account? Sign in</Link></p>
      </form>
    </main>
  );
}
