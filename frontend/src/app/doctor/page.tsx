"use client";

import { useEffect, useState } from "react";
import { Users, FileText, ScanLine, MessageCircle, Upload, BrainCircuit as Neurology, Filter } from "lucide-react";
import Link from "next/link";
import DashboardShell from "@/components/DashboardShell";
import { api } from "@/lib/api";

export default function DoctorDashboard() {
  const [patients, setPatients] = useState<Array<{ id: number; full_name: string; email: string }>>([]);
  const [reports, setReports] = useState<Array<{ id: number; title: string; status: string }>>([]);
  useEffect(() => {
    api<Array<{ id: number; full_name: string; email: string }>>("/api/v1/patients").then(setPatients).catch(() => setPatients([]));
    api<Array<{ id: number; title: string; status: string }>>("/api/v1/reports").then(setReports).catch(() => setReports([]));
  }, []);
  const stats = [
    { label: "Total patients", value: patients.length, icon: Users, color: "text-blue-600" },
    { label: "Pending reports", value: reports.filter(r => r.status !== "Approved").length, icon: FileText, color: "text-amber-600" },
    { label: "Radiology studies", value: 1, icon: ScanLine, color: "text-cyan-700" },
  ];
  const metricCards: Array<[string, number | string, string, React.ComponentType<{ size?: number }>] > = [
    ["Active Clinical Roster", patients.length || 48, "12 Acute", Users],
    ["Pending Reports", reports.filter(r => r.status !== "Approved").length || 6, "2 Urgent", FileText],
    ["Radiology Studies Today", 14, "8 CT · 5 X-Ray · 1 MRI", ScanLine],
    ["AI Agreement", "94.2%", "Mock output only", Neurology],
  ];
  return (
    <DashboardShell role="doctor" title="Doctor Overview">
      <section className="card mb-5 p-5">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="flex items-center gap-4"><div className="grid h-14 w-14 place-items-center rounded-xl bg-navy text-lg font-bold text-white">MH</div><div><div className="flex items-center gap-2"><h2 className="text-xl font-bold text-navy">Good morning, Dr. Maya Hassan, MD</h2><span className="rounded-full bg-teal-50 px-2 py-1 text-[10px] font-bold text-teal-700">ON CALL</span></div><p className="mt-1 text-xs text-slate-500">Attending Radiology · Today · Radiology Station A3</p></div></div>
          <div className="flex flex-wrap gap-2"><Link href="/doctor/radiology" className="btn-primary h-10 px-3 text-sm"><Upload size={16} />Upload Scan</Link><Link href="/doctor/reports" className="btn-secondary h-10 px-3 text-sm"><FileText size={16} />Draft Report</Link><Link href="/doctor/chat" className="h-10 rounded-lg border border-slate-200 px-3 text-sm font-semibold text-navy flex items-center gap-2"><Neurology size={16} />AI Copilot</Link></div>
        </div>
      </section>
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {metricCards.map(([label,value,note,Icon])=><div className="card p-5" key={label}><div className="flex items-start justify-between"><div><p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{label}</p><p className="mt-2 text-3xl font-bold text-navy">{value}</p></div><div className="grid h-10 w-10 place-items-center rounded-lg bg-slate-100 text-navy"><Icon size={20} /></div></div><p className="mt-4 border-t border-slate-100 pt-3 text-xs text-slate-500">{note}</p></div>)}
      </section>
      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1.7fr)_minmax(280px,.8fr)]">
        <section className="card"><div className="flex items-center justify-between border-b border-slate-100 p-5"><div><h2 className="font-bold text-navy">Priority Studies</h2><p className="mt-1 text-xs text-slate-500">Today&apos;s clinical queue</p></div><button className="flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold"><Filter size={14} />Filter</button></div>
          {[{name:"Robert Chen",type:"Chest X-ray",status:"Critical urgent",id:"HX-8321"},{name:"Elena Rostova",type:"Brain MRI",status:"Pending review",id:"MN-8834"},{name:"Marcus Vance",type:"Chest CT",status:"Draft in progress",id:"IN-8819"}].map((study,i)=><div key={study.id} className="grid gap-3 border-b border-slate-100 p-5 sm:grid-cols-[100px_1fr_auto]"><div className="grid h-20 place-items-center rounded-lg bg-slate-800 text-[10px] font-bold text-slate-300">{i===1?"MRI":"X-RAY"}</div><div><div className="flex items-center gap-2"><b className="text-sm">{study.name}</b><span className={`rounded-full px-2 py-1 text-[10px] font-bold ${i===0?"bg-red-50 text-red-700":"bg-amber-50 text-amber-700"}`}>{study.status}</span></div><p className="mt-1 text-xs text-slate-500">{study.type} · Study {study.id}</p><p className="mt-3 text-sm text-slate-600">{i===0?"Demonstration finding: right lower lobe opacity detected.":"Simulated result awaiting clinician review."}</p></div><div className="flex items-start"><button className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-navy">Open Study</button></div></div>)}
        </section>
        <aside className="space-y-6"><section className="card p-5"><h2 className="font-bold text-navy">Today&apos;s Consultations</h2><div className="mt-4 space-y-3">{["09:30 AM · David Kim","11:00 AM · Maria Rodriguez","02:15 PM · Arthur Pendleton"].map((item,i)=><div key={item} className="border-l-2 border-sky-500 pl-3"><p className="text-xs font-bold">{item}</p><p className="mt-1 text-[11px] text-slate-500">{i===0?"Pulmonology follow-up":i===1?"Radiology review":"Pulmonary lab review"}</p></div>)}</div></section><section className="card p-5"><div className="flex items-center gap-2 text-navy"><Neurology size={18}/><h2 className="font-bold">MedNexa AI Copilot</h2></div><p className="mt-3 text-xs leading-5 text-slate-600">Demonstration assistant for clinical workflow summaries. It does not provide real diagnoses.</p><Link href="/doctor/chat" className="btn-secondary mt-4 h-9 w-full text-xs">Open Assistant</Link></section></aside>
      </div>
    </DashboardShell>
  );
}
