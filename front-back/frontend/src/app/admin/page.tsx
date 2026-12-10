"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Activity, ArrowRight, FileText, Settings, ShieldCheck, Stethoscope, ScanLine, UserRound, Users } from "lucide-react";
import DashboardShell from "@/components/DashboardShell";
import { api } from "@/lib/api";

type Stats = {
  total_users: number;
  total_doctors: number;
  total_patients: number;
  total_studies: number;
  total_reports: number;
};

export default function AdminDashboard() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api<Stats>("/api/v1/admin/statistics")
      .then(setStats)
      .catch((cause) => setError(cause instanceof Error ? cause.message : "Unable to load system overview"));
  }, []);

  const metrics = [
    { label: "Total accounts", value: stats?.total_users, icon: Users, tone: "bg-sky-50 text-sky-700" },
    { label: "Doctors", value: stats?.total_doctors, icon: Stethoscope, tone: "bg-teal-50 text-teal-700" },
    { label: "Patients", value: stats?.total_patients, icon: UserRound, tone: "bg-indigo-50 text-indigo-700" },
    { label: "Imaging studies", value: stats?.total_studies, icon: ScanLine, tone: "bg-cyan-50 text-cyan-700" },
    { label: "Reports", value: stats?.total_reports, icon: FileText, tone: "bg-amber-50 text-amber-700" },
  ];

  return (
    <DashboardShell role="admin" title="System Overview">
      <header className="card mb-6 flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center sm:p-6">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-sky-700">Administration</p>
          <h1 className="mt-1 text-2xl font-bold text-navy">System Overview</h1>
          <p className="mt-1 text-sm text-slate-500">A summary of accounts and clinical records across MedNexa.</p>
        </div>
        <span className="inline-flex items-center gap-2 self-start rounded-full bg-sky-50 px-3 py-2 text-xs font-semibold text-sky-800 sm:self-center">
          <ShieldCheck size={15}/>Role-based access enabled
        </span>
      </header>

      {error && <p role="alert" className="mb-5 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      <section className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-5" aria-label="System statistics">
        {metrics.map(({ label, value, icon: Icon, tone }) => (
          <article className="card p-4" key={label}>
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-slate-500">{label}</p>
              <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg ${tone}`}><Icon size={18}/></span>
            </div>
            <p className="mt-3 text-2xl font-bold tabular-nums text-navy">{value ?? "—"}</p>
          </article>
        ))}
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card p-5 sm:p-6">
          <div className="flex items-start gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-sky-50 text-sky-700"><Users size={20}/></span>
            <div>
              <h2 className="font-bold text-navy">User Management</h2>
              <p className="mt-1 text-sm leading-5 text-slate-500">Manage roles, doctor specialties, account status, and dismissal from one directory.</p>
            </div>
          </div>
          <div className="mt-5 grid grid-cols-2 gap-3">
            <div className="rounded-lg bg-slate-50 p-3"><p className="text-xs text-slate-500">Doctors</p><p className="mt-1 text-lg font-bold text-navy">{stats?.total_doctors ?? "—"}</p></div>
            <div className="rounded-lg bg-slate-50 p-3"><p className="text-xs text-slate-500">Patients</p><p className="mt-1 text-lg font-bold text-navy">{stats?.total_patients ?? "—"}</p></div>
          </div>
          <Link href="/admin/users" className="btn btn-primary mt-5 w-full sm:w-auto">Open User Management <ArrowRight size={16}/></Link>
        </section>

        <section className="card p-5 sm:p-6">
          <div className="flex items-start gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-teal-50 text-teal-700"><Activity size={20}/></span>
            <div>
              <h2 className="font-bold text-navy">System controls</h2>
              <p className="mt-1 text-sm leading-5 text-slate-500">Review recorded activity or adjust administrative settings.</p>
            </div>
          </div>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <Link href="/admin/activity" className="flex items-center justify-between rounded-lg border border-slate-200 p-3 text-sm font-semibold text-navy hover:bg-slate-50">Activity &amp; Audit <ArrowRight size={16}/></Link>
            <Link href="/admin/settings" className="flex items-center justify-between rounded-lg border border-slate-200 p-3 text-sm font-semibold text-navy hover:bg-slate-50"><span className="inline-flex items-center gap-2"><Settings size={16}/>Settings</span><ArrowRight size={16}/></Link>
          </div>
        </section>
      </div>
    </DashboardShell>
  );
}
