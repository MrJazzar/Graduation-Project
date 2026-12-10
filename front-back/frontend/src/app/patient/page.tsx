"use client";

import { useEffect, useState } from "react";
import { FileText, ScanLine, MessageCircle, CalendarDays, Download, Pill, AlertTriangle, ShieldCheck, Building2, Stethoscope } from "lucide-react";
import Link from "next/link";
import DashboardShell from "@/components/DashboardShell";
import { api } from "@/lib/api";

type Appointment = {
  id: number;
  doctor_name: string;
  department: string;
  appointment_date: string;
  start_time: string;
  end_time: string;
  status: string;
};

export default function PatientDashboard() {
  const [reports, setReports] = useState<Array<{ id: number; title: string; status: string }>>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [appointmentsError, setAppointmentsError] = useState("");

  useEffect(() => {
    api<Array<{ id: number; title: string; status: string }>>("/api/v1/reports")
      .then(setReports)
      .catch(() => setReports([]));
    api<Appointment[]>("/api/v1/appointments/mine")
      .then(setAppointments)
      .catch((cause) => setAppointmentsError(cause instanceof Error ? cause.message : "Unable to load appointments"));
  }, []);

  return (
    <DashboardShell role="patient" title="Patient Overview">
      <section className="card mb-6 p-5">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center"><div className="flex items-center gap-4"><div className="grid h-14 w-14 place-items-center rounded-xl bg-navy text-white"><span className="text-lg font-bold">ER</span></div><div><h2 className="text-xl font-bold text-navy">Elena Rostova</h2><p className="mt-1 text-xs text-slate-500">ID: HPX-8834 · Blood: A+ · Patient since 2024</p></div></div><div className="flex gap-2"><Link href="/patient/chat" className="btn-secondary inline-flex h-10 items-center justify-center gap-2 px-3 text-sm"><MessageCircle size={16} aria-hidden="true" />Consult Care Team</Link><button className="h-10 rounded-lg border border-slate-200 px-3 text-sm font-semibold text-navy">Export Chart</button></div></div>
      </section>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.7fr)_minmax(300px,.85fr)]">
        <div className="space-y-6">
          <section className="card p-5"><div className="flex items-center gap-2 border-b border-slate-100 pb-4"><ShieldCheck size={19} className="text-emerald-600"/><div><h2 className="font-bold text-navy">Approved Medical Records</h2><p className="text-xs text-slate-500">Doctor-approved and verified patient records</p></div></div>
            <div className="mt-5">
              <div className="flex items-start justify-between"><div><span className="rounded-full bg-teal-50 px-2 py-1 text-[10px] font-bold text-teal-700">VERIFIED</span><h3 className="mt-3 font-bold text-navy">Brain MRI Diagnostic Study</h3><p className="mt-1 text-xs text-slate-500">Demo study · October 24, 2024 · Assigned to Dr. Maya Hassan</p></div><button className="grid h-9 w-9 place-items-center rounded-lg border border-slate-200"><Download size={16}/></button></div>
              <div className="mt-5 rounded-lg bg-slate-50 p-4 text-sm leading-6 text-slate-700"><b className="text-[10px] text-sky-700">RADIOLOGICAL IMPRESSIONS — DEMONSTRATION</b><p className="mt-2">No acute intracranial abnormality is demonstrated in this simulated record. This output must not be used for diagnosis.</p></div>
              <div className="mt-4 grid grid-cols-2 gap-3"><div className="h-32 rounded-lg bg-slate-800 p-3 text-xs text-slate-300"><b>AXIAL T2-FLAIR</b><p className="mt-16 text-center">Demonstration image</p></div><div className="h-32 rounded-lg bg-slate-800 p-3 text-xs text-slate-300"><b>SAGITTAL T1</b><p className="mt-16 text-center">Demonstration image</p></div></div>
            </div>
          </section>
          <section className="card p-5"><div className="flex items-center gap-2"><FileText size={18} className="text-navy"/><h2 className="font-bold">Approved Reports</h2></div>{reports.length ? reports.map(r=><div key={r.id} className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4"><div><p className="font-semibold text-navy">{r.title}</p><p className="text-xs text-emerald-600">{r.status}</p></div><button className="rounded-lg border border-slate-200 px-3 py-2 text-xs">Download</button></div>) : <p className="mt-4 text-sm text-slate-500">No approved reports available.</p>}</section>
        </div>
        <aside className="space-y-6">
          <section className="card p-5">
            <div className="flex items-center gap-2"><CalendarDays size={18}/><h2 className="font-bold">Book an appointment</h2></div>
            <p className="mt-1 text-xs text-slate-500">Find a specialty, choose your doctor, and book an open time.</p>
            <Link href="/patient/appointments" className="btn btn-primary mt-4 w-full">Choose a specialty</Link>
          </section>
          <section className="card p-5">
            <div className="flex items-center gap-2"><Stethoscope size={18}/><h2 className="font-bold">Your appointments</h2></div>
            {appointmentsError && <p role="alert" className="mt-3 rounded-lg bg-red-50 p-3 text-xs text-red-700">{appointmentsError}</p>}
            {appointments.length ? <div className="mt-4 space-y-3">{appointments.map((item) => <div key={item.id} className="rounded-lg bg-sky-50 p-3"><div className="flex items-start justify-between gap-2"><b className="text-sm text-navy">{item.doctor_name}</b><span className="rounded-full bg-white px-2 py-1 text-[10px] font-semibold text-emerald-700">{item.status}</span></div><p className="mt-1 flex items-center gap-1 text-xs text-slate-600"><Building2 size={13}/>{item.department}</p><p className="mt-1 text-xs text-slate-600">{item.appointment_date} · {item.start_time}–{item.end_time}</p></div>)}</div> : <p className="mt-4 text-xs text-slate-500">No appointments booked yet.</p>}
          </section>
          <section className="card p-5"><div className="flex items-center gap-2"><Pill size={18}/><h2 className="font-bold">Active Medications</h2></div><div className="mt-4 space-y-3 text-sm"><div className="rounded-lg bg-slate-50 p-3"><b>Lisinopril 10 mg</b><p className="mt-1 text-xs text-slate-500">Once daily · Demonstration</p></div><div className="rounded-lg bg-slate-50 p-3"><b>Vitamin D3 2000 IU</b><p className="mt-1 text-xs text-slate-500">Routine supplement</p></div></div></section>
          <section className="card p-5"><div className="flex items-center gap-2 text-red-700"><AlertTriangle size={18}/><h2 className="font-bold">Clinical Notices</h2></div><p className="mt-3 rounded-lg bg-red-50 p-3 text-xs text-red-700">Record shown is synthetic and is not medical advice.</p></section>
        </aside>
      </div>
    </DashboardShell>
  );
}
