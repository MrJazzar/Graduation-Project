"use client";

import { useEffect, useState } from "react";
import { FileText, ScanLine, MessageCircle, CalendarDays } from "lucide-react";
import Link from "next/link";
import DashboardShell from "@/components/DashboardShell";
import { api } from "@/lib/api";

export default function PatientDashboard() {
  const [reports, setReports] = useState<Array<{ id: number; title: string; status: string }>>([]);
  useEffect(() => { api<Array<{ id: number; title: string; status: string }>>("/api/v1/reports").then(setReports).catch(() => setReports([])); }, []);
  return (
    <DashboardShell role="patient" title="Patient Overview">
      <div className="mb-6 rounded-2xl bg-navy p-6 text-white"><p className="text-blue-200">Your health workspace</p><h2 className="mt-1 text-2xl font-bold">Welcome to MedNexa</h2></div>
      <div className="grid gap-4 md:grid-cols-3">
        <Link href="/patient/reports" className="card p-5"><FileText className="text-medical" /><p className="mt-3 text-sm text-slate-500">Approved reports</p><p className="text-3xl font-bold">{reports.length}</p></Link>
        <Link href="/patient/radiology" className="card p-5"><ScanLine className="text-cyan-700" /><p className="mt-3 text-sm text-slate-500">Imaging studies</p><p className="text-3xl font-bold">—</p></Link>
        <Link href="/patient/chat" className="card p-5"><MessageCircle className="text-medical" /><p className="mt-3 text-sm text-slate-500">Patient assistant</p><p className="mt-2 font-bold">Start a chat</p></Link>
      </div>
      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <section className="card p-5"><h2 className="font-bold">Recent reports</h2>{reports.length ? reports.slice(0, 4).map(r => <div key={r.id} className="mt-3 rounded-lg bg-slate-50 p-3"><p className="font-semibold">{r.title}</p><p className="text-xs text-emerald-600">{r.status}</p></div>) : <p className="mt-5 text-sm text-slate-500">No approved reports available.</p>}</section>
        <section className="card p-5"><h2 className="font-bold">Assigned care</h2><div className="mt-4 flex items-center gap-3"><div className="grid h-11 w-11 place-items-center rounded-full bg-blue-100 font-bold text-medical">MH</div><div><p className="font-semibold">Dr. Maya Hassan</p><p className="text-sm text-slate-500">Radiology · Demonstration</p></div></div><div className="mt-5 flex items-center gap-2 text-sm text-slate-500"><CalendarDays size={16} />Next appointment: not scheduled</div></section>
      </div>
    </DashboardShell>
  );
}
