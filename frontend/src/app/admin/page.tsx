"use client";

import { useEffect, useState } from "react";
import DashboardShell from "@/components/DashboardShell";
import { api } from "@/lib/api";
import { Activity, Database, ShieldCheck, Stethoscope, Users, ScanLine, FileText, UserPlus, RefreshCw } from "lucide-react";

type Stats = { total_users: number; total_doctors: number; total_patients: number; total_studies: number; total_reports: number };

export default function AdminDashboard() {
  const [stats, setStats] = useState<Stats | null>(null);
  useEffect(() => { api<Stats>("/api/v1/admin/statistics").then(setStats).catch(() => setStats(null)); }, []);
  const cards = stats ? [
    ["Users", stats.total_users], ["Doctors", stats.total_doctors], ["Patients", stats.total_patients], ["Studies", stats.total_studies], ["Reports", stats.total_reports],
  ] : [];
  const metricCards: Array<[string, number | string, React.ComponentType<{ size?: number; className?: string }>]> = [
    ["Total users", stats?.total_users ?? "—", Users],
    ["Doctors", stats?.total_doctors ?? "—", Stethoscope],
    ["Patients", stats?.total_patients ?? "—", UserPlus],
    ["Studies", stats?.total_studies ?? "—", ScanLine],
    ["Reports", stats?.total_reports ?? "—", FileText],
  ];
  return (
    <DashboardShell role="admin" title="Admin Overview">
      <section className="overflow-hidden rounded-xl bg-navy text-white shadow-sm">
        <div className="flex flex-col gap-4 border-b border-white/10 p-5 xl:flex-row xl:items-center xl:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
              <span className="rounded-full bg-emerald-700/80 px-3 py-1.5"><span className="mr-1.5 inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-300" />ALL SYSTEMS OPERATIONAL</span>
              <span className="rounded-full bg-sky-500/20 px-3 py-1.5 text-sky-200">MOCK AI ENGINE ACTIVE</span>
              <span className="rounded-full bg-white/10 px-3 py-1.5 text-slate-300">SIMULATED DATA MODE</span>
            </div>
            <p className="mt-3 text-xs text-slate-300">Host: <b className="text-white">US-EAST-CLIN-01</b> · Session: <b className="text-white">Chief Administrator</b></p>
          </div>
          <button className="flex h-9 items-center gap-2 self-start rounded-lg bg-white/10 px-3 text-xs font-semibold hover:bg-white/15"><RefreshCw size={15} />Sync Node</button>
        </div>
        <div className="grid gap-3 p-5 sm:grid-cols-2 xl:grid-cols-5">
          {metricCards.map(([label, value, Icon]) => <div key={label} className="rounded-lg bg-white/10 p-4"><div className="flex items-center justify-between text-[11px] uppercase tracking-wider text-slate-300"><span>{label}</span><Icon size={18} className="text-sky-300" /></div><p className="mt-2 text-2xl font-bold">{value}</p></div>)}
        </div>
      </section>
      {!stats && <div className="card mt-6 p-8 text-center text-sm text-slate-500">Sign in with the admin account to load live statistics.</div>}
      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        <section className="card lg:col-span-8">
          <div className="flex items-center justify-between border-b border-slate-100 p-5">
            <div><h2 className="text-base font-bold text-navy">User Directory & RBAC Governance</h2><p className="mt-1 text-xs text-slate-500">Identity credentials, role permissions, and account status.</p></div>
            <button className="btn-primary h-9 px-3 text-xs"><UserPlus size={15} />Enroll User</button>
          </div>
          <div className="p-5">
            <div className="mb-4 flex items-center gap-2 rounded-lg bg-slate-50 p-2"><input className="h-9 flex-1 rounded-md border border-slate-200 bg-white px-3 text-sm outline-none" placeholder="Search name, role, license..." /><span className="rounded-full bg-navy px-3 py-1.5 text-xs font-bold text-white">All roles</span></div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm"><thead className="text-[10px] uppercase tracking-wider text-slate-500"><tr><th className="pb-3 font-semibold">User</th><th className="pb-3 font-semibold">Role</th><th className="pb-3 font-semibold">Status</th><th className="pb-3 font-semibold">Action</th></tr></thead><tbody>
                {[["Dr. Maya Hassan","Radiology","Active"],["Dr. Omar Khaled","Neurology","Active"],["Demo Patient 1","Patient","Active"],["Demo Patient 2","Patient","Active"]].map((row,i)=><tr key={row[0]} className="border-t border-slate-100"><td className="py-3"><div className="flex items-center gap-3"><div className="grid h-9 w-9 place-items-center rounded-full bg-slate-100 text-xs font-bold text-navy">{row[0].split(" ").map(v=>v[0]).join("").slice(0,2)}</div><div><p className="font-semibold text-navy">{row[0]}</p><p className="text-xs text-slate-400">#{String(8800+i)} · SYNTHETIC</p></div></div></td><td className="py-3 text-slate-600">{row[1]}</td><td className="py-3"><span className="rounded-full bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-700"><span className="mr-1 inline-block h-1.5 w-1.5 rounded-full bg-emerald-500" />{row[2]}</span></td><td className="py-3"><button className="rounded-md border border-slate-200 px-2 py-1 text-xs text-slate-600">Manage</button></td></tr>)}
              </tbody></table>
            </div>
          </div>
        </section>
        <div className="grid content-start gap-6 lg:col-span-4">
          <section className="card p-5"><div className="flex items-center gap-2"><ShieldCheck size={18} className="text-navy" /><h2 className="text-base font-bold">Live Security & Audit Feed</h2></div><div className="mt-4 space-y-4 text-xs"><div className="border-l-2 border-emerald-500 pl-3"><p className="font-bold text-navy">Role policy verified</p><p className="mt-1 text-slate-500">Admin permission set validated.</p></div><div className="border-l-2 border-sky-500 pl-3"><p className="font-bold text-navy">Mock inference completed</p><p className="mt-1 text-slate-500">Radiology demonstration result stored.</p></div><div className="border-l-2 border-slate-300 pl-3"><p className="font-bold text-navy">Database backup available</p><p className="mt-1 text-slate-500">Local synthetic records are healthy.</p></div></div></section>
          <section className="card p-5"><div className="flex items-center gap-2"><Database size={18} className="text-navy" /><h2 className="text-base font-bold">Database & Maintenance</h2></div><button className="mt-4 flex w-full items-center justify-between rounded-lg border border-slate-200 p-3 text-left"><span><b className="block text-sm">Run Database Seed</b><small className="text-slate-500">Restore demonstration records</small></span><Activity size={18} /></button></section>
        </div>
      </div>
    </DashboardShell>
  );
}
