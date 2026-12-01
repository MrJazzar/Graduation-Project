"use client";

import { useEffect, useState } from "react";
import DashboardShell from "@/components/DashboardShell";
import { api } from "@/lib/api";

type Stats = { total_users: number; total_doctors: number; total_patients: number; total_studies: number; total_reports: number };

export default function AdminDashboard() {
  const [stats, setStats] = useState<Stats | null>(null);
  useEffect(() => { api<Stats>("/api/v1/admin/statistics").then(setStats).catch(() => setStats(null)); }, []);
  const cards = stats ? [
    ["Users", stats.total_users], ["Doctors", stats.total_doctors], ["Patients", stats.total_patients], ["Studies", stats.total_studies], ["Reports", stats.total_reports],
  ] : [];
  return (
    <DashboardShell role="admin" title="Admin Overview">
      <div className="mb-6"><h2 className="text-2xl font-bold">System overview</h2><p className="text-sm text-slate-500">Platform demonstration statistics</p></div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">{cards.map(([label, value]) => <div className="card p-5" key={String(label)}><p className="text-sm text-slate-500">{label}</p><p className="mt-2 text-3xl font-bold">{String(value)}</p></div>)}</div>
      {!stats && <div className="card mt-6 p-8 text-center text-sm text-slate-500">Sign in with the admin account to load live statistics.</div>}
    </DashboardShell>
  );
}
