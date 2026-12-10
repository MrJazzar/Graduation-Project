"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CalendarDays, Clock3, Stethoscope, Users } from "lucide-react";
import DashboardShell from "@/components/DashboardShell";
import { api } from "@/lib/api";

type Schedule = {
  doctor_id: number;
  department: string;
  weekly_hours: Record<string, { start: string; end: string } | null>;
  slot_minutes: number;
};

type Appointment = {
  id: number;
  patient_name: string;
  appointment_date: string;
  start_time: string;
  end_time: string;
};

export default function DoctorAssistantDashboard() {
  const [schedule, setSchedule] = useState<Schedule | null>(null);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    api<Schedule>("/api/v1/appointments/schedule").then(setSchedule).catch((cause) => setError(cause instanceof Error ? cause.message : "Unable to load schedule"));
    api<Appointment[]>("/api/v1/appointments/mine").then(setAppointments).catch((cause) => setError(cause instanceof Error ? cause.message : "Unable to load appointments"));
  }, []);

  const today = new Date();
  const todayValue = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  const todayAppointments = appointments.filter((appointment) => appointment.appointment_date === todayValue);

  return (
    <DashboardShell role="doctor_assistant" title="Doctor Assistant">
      <section className="card mb-6 p-5">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-4">
            <div className="grid h-12 w-12 place-items-center rounded-xl bg-navy text-white"><Stethoscope size={22}/></div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-sky-700">Schedule coordination</p>
              <h1 className="mt-1 text-2xl font-bold text-navy">Doctor Assistant Workspace</h1>
              <p className="mt-1 text-sm text-slate-500">{schedule ? `${schedule.department} · Assigned doctor ID MN-${String(schedule.doctor_id).padStart(5, "0")}` : "Loading assigned doctor…"}</p>
            </div>
          </div>
          <Link href="/doctor-assistant/schedule" className="btn-primary h-10 px-4 text-sm">Manage Schedule</Link>
        </div>
      </section>

      {error && <p role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      <section className="grid gap-4 sm:grid-cols-3">
        <article className="card p-5"><div className="flex items-center justify-between"><p className="text-xs font-semibold text-slate-500">Today&apos;s appointments</p><CalendarDays size={18} className="text-sky-700"/></div><p className="mt-3 text-3xl font-bold text-navy">{todayAppointments.length}</p></article>
        <article className="card p-5"><div className="flex items-center justify-between"><p className="text-xs font-semibold text-slate-500">Upcoming appointments</p><Users size={18} className="text-teal-700"/></div><p className="mt-3 text-3xl font-bold text-navy">{appointments.length}</p></article>
        <article className="card p-5"><div className="flex items-center justify-between"><p className="text-xs font-semibold text-slate-500">Slot duration</p><Clock3 size={18} className="text-amber-700"/></div><p className="mt-3 text-3xl font-bold text-navy">{schedule?.slot_minutes ?? "—"} min</p></article>
      </section>

      <section className="card mt-6 overflow-hidden">
        <div className="border-b border-slate-100 p-5"><h2 className="font-bold text-navy">Today&apos;s doctor appointments</h2><p className="mt-1 text-xs text-slate-500">{todayValue}</p></div>
        {todayAppointments.length ? (
          <div className="divide-y divide-slate-100">
            {todayAppointments.map((appointment) => (
              <div key={appointment.id} className="flex items-center justify-between gap-4 p-5">
                <div><p className="font-semibold text-navy">{appointment.patient_name}</p><p className="mt-1 text-xs text-slate-500">Appointment #{appointment.id}</p></div>
                <p className="text-sm font-bold text-sky-800">{appointment.start_time}–{appointment.end_time}</p>
              </div>
            ))}
          </div>
        ) : <p className="p-8 text-center text-sm text-slate-500">No appointments scheduled for today.</p>}
      </section>
    </DashboardShell>
  );
}
