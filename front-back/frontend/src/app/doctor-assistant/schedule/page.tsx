"use client";

import { FormEvent, useEffect, useState } from "react";
import { CalendarDays, Save, Stethoscope } from "lucide-react";
import DashboardShell from "@/components/DashboardShell";
import { api } from "@/lib/api";

const days = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"] as const;
type Day = typeof days[number];
type Schedule = {
  doctor_id: number;
  department: string;
  weekly_hours: Record<Day, { start: string; end: string } | null>;
  slot_minutes: number;
};
type Appointment = {
  id: number;
  patient_name: string;
  appointment_date: string;
  start_time: string;
  end_time: string;
};

export default function DoctorAssistantSchedulePage() {
  const [schedule, setSchedule] = useState<Schedule | null>(null);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    api<Schedule>("/api/v1/appointments/schedule")
      .then(setSchedule)
      .catch((cause) => setError(cause instanceof Error ? cause.message : "Unable to load schedule"))
      .finally(() => setLoading(false));
    api<Appointment[]>("/api/v1/appointments/mine")
      .then(setAppointments)
      .catch((cause) => setError(cause instanceof Error ? cause.message : "Unable to load appointments"));
  }, []);

  function updateHours(day: Day, hours: { start: string; end: string } | null) {
    setSchedule((current) => current ? {
      ...current,
      weekly_hours: { ...current.weekly_hours, [day]: hours },
    } : current);
  }

  async function saveSchedule(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!schedule) return;
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const updated = await api<Schedule>("/api/v1/appointments/schedule", {
        method: "PUT",
        body: JSON.stringify({
          weekly_hours: schedule.weekly_hours,
          slot_minutes: schedule.slot_minutes,
        }),
      });
      setSchedule(updated);
      setMessage("Doctor working hours and appointment duration saved.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to save schedule");
    } finally {
      setSaving(false);
    }
  }

  return (
    <DashboardShell role="doctor_assistant" title="Doctor Schedule">
      <div className="mb-6">
        <p className="text-xs font-semibold uppercase tracking-wider text-sky-700">Schedule coordinator</p>
        <h1 className="mt-1 text-2xl font-bold text-navy">Manage Doctor Schedule</h1>
        {schedule && <p className="mt-1 text-sm text-slate-500">{schedule.department} · Assigned doctor #{schedule.doctor_id}</p>}
      </div>

      {error && <p role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {message && <p role="status" className="mb-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">{message}</p>}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <section className="card p-5">
          <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
            <span className="grid h-10 w-10 place-items-center rounded-lg bg-sky-50 text-sky-700"><Stethoscope size={19}/></span>
            <div><h2 className="font-bold text-navy">Weekly working hours</h2><p className="text-xs text-slate-500">Availability used for patient appointments</p></div>
          </div>
          {loading ? <p className="py-8 text-sm text-slate-500">Loading schedule…</p> : schedule && (
            <form onSubmit={saveSchedule} className="mt-5 space-y-3">
              {days.map((day) => {
                const dayHours = schedule.weekly_hours[day];
                return (
                  <div key={day} className="grid grid-cols-[90px_minmax(0,1fr)_minmax(0,1fr)] items-center gap-2">
                    <label className="flex items-center gap-2 text-xs font-semibold capitalize text-slate-700">
                      <input type="checkbox" checked={Boolean(dayHours)} onChange={(event) => updateHours(day, event.target.checked ? { start: "09:00", end: "17:00" } : null)} />
                      {day.slice(0, 3)}
                    </label>
                    {dayHours ? (
                      <>
                        <input className="input h-9 text-xs" type="time" aria-label={`${day} start`} value={dayHours.start} onChange={(event) => updateHours(day, { ...dayHours, start: event.target.value })} required />
                        <input className="input h-9 text-xs" type="time" aria-label={`${day} end`} value={dayHours.end} onChange={(event) => updateHours(day, { ...dayHours, end: event.target.value })} required />
                      </>
                    ) : <span className="col-span-2 text-xs text-slate-400">Day off</span>}
                  </div>
                );
              })}
              <label className="block pt-3 text-xs font-semibold text-slate-600">
                Appointment duration
                <select className="input mt-1" value={schedule.slot_minutes} onChange={(event) => setSchedule({ ...schedule, slot_minutes: Number(event.target.value) })}>
                  {[15, 20, 30, 45, 60, 90, 120].map((minutes) => <option key={minutes} value={minutes}>{minutes} minutes</option>)}
                </select>
              </label>
              <button className="btn-primary w-full" disabled={saving}><Save size={16}/>{saving ? "Saving…" : "Save doctor schedule"}</button>
            </form>
          )}
        </section>

        <aside className="card p-5">
          <div className="flex items-center gap-2"><CalendarDays size={18} className="text-sky-700"/><h2 className="font-bold text-navy">Booked appointments</h2></div>
          {appointments.length ? (
            <div className="mt-4 space-y-3">
              {appointments.slice(0, 12).map((appointment) => (
                <div key={appointment.id} className="rounded-lg bg-slate-50 p-3">
                  <p className="text-sm font-bold text-navy">{appointment.patient_name}</p>
                  <p className="mt-1 text-xs text-slate-500">{appointment.appointment_date}</p>
                  <p className="mt-1 text-xs font-semibold text-sky-800">{appointment.start_time}–{appointment.end_time}</p>
                </div>
              ))}
            </div>
          ) : <p className="mt-4 text-sm text-slate-500">No booked appointments.</p>}
        </aside>
      </div>
    </DashboardShell>
  );
}
