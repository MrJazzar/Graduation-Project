"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Building2, CalendarDays, CheckCircle2, Clock3, Stethoscope } from "lucide-react";
import DashboardShell from "@/components/DashboardShell";
import { api } from "@/lib/api";

type Doctor = { id: number; full_name: string; department: string };
type Appointment = {
  id: number;
  doctor_name: string;
  department: string;
  appointment_date: string;
  start_time: string;
  end_time: string;
  status: string;
};

function localDateValue() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

function specialtyLabel(specialty: string) {
  if (/orth|bone/i.test(specialty)) return `${specialty} · Bones & joints`;
  if (/neuro|head/i.test(specialty)) return `${specialty} · Head & brain`;
  if (/dent|tooth/i.test(specialty)) return `${specialty} · Teeth`;
  return specialty;
}

export default function PatientAppointmentsPage() {
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [specialty, setSpecialty] = useState("");
  const [doctorId, setDoctorId] = useState("");
  const [appointmentDate, setAppointmentDate] = useState(localDateValue);
  const [slots, setSlots] = useState<string[]>([]);
  const [selectedSlot, setSelectedSlot] = useState("");
  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [booking, setBooking] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const specialties = useMemo(() => [...new Set(doctors.map((doctor) => doctor.department))], [doctors]);
  const specialtyDoctors = doctors.filter((doctor) => doctor.department === specialty);
  const selectedDoctor = specialtyDoctors.find((doctor) => String(doctor.id) === doctorId);

  useEffect(() => {
    api<Doctor[]>("/api/v1/appointments/doctors")
      .then((items) => {
        setDoctors(items);
        if (items.length) setSpecialty(items[0].department);
      })
      .catch((cause) => setError(cause instanceof Error ? cause.message : "Unable to load specialties"))
      .finally(() => setLoadingDoctors(false));
    api<Appointment[]>("/api/v1/appointments/mine")
      .then(setAppointments)
      .catch((cause) => setError(cause instanceof Error ? cause.message : "Unable to load your appointments"));
  }, []);

  useEffect(() => {
    if (!specialtyDoctors.length) {
      setDoctorId("");
      setSlots([]);
      return;
    }
    if (!specialtyDoctors.some((doctor) => String(doctor.id) === doctorId)) {
      setDoctorId(String(specialtyDoctors[0].id));
    }
  }, [doctorId, specialty, specialtyDoctors]);

  useEffect(() => {
    if (!doctorId || !appointmentDate) {
      setSlots([]);
      return;
    }
    const query = new URLSearchParams({ doctor_id: doctorId, appointment_date: appointmentDate });
    api<{ slots: string[] }>(`/api/v1/appointments/availability?${query}`)
      .then(({ slots: availableSlots }) => {
        setSlots(availableSlots);
        setSelectedSlot("");
      })
      .catch((cause) => {
        setSlots([]);
        setError(cause instanceof Error ? cause.message : "Unable to load available times");
      });
  }, [appointmentDate, doctorId]);

  function chooseSpecialty(value: string) {
    setSpecialty(value);
    setDoctorId("");
    setSelectedSlot("");
    setSuccess("");
  }

  async function bookAppointment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!doctorId || !selectedSlot) return;
    setBooking(true);
    setError("");
    setSuccess("");
    try {
      await api("/api/v1/appointments", {
        method: "POST",
        body: JSON.stringify({
          doctor_id: Number(doctorId),
          appointment_date: appointmentDate,
          start_time: selectedSlot,
        }),
      });
      const query = new URLSearchParams({ doctor_id: doctorId, appointment_date: appointmentDate });
      const [availability, updatedAppointments] = await Promise.all([
        api<{ slots: string[] }>(`/api/v1/appointments/availability?${query}`),
        api<Appointment[]>("/api/v1/appointments/mine"),
      ]);
      setSlots(availability.slots);
      setSelectedSlot("");
      setAppointments(updatedAppointments);
      setSuccess("Appointment confirmed. It now appears in your appointments.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to book this appointment");
    } finally {
      setBooking(false);
    }
  }

  return (
    <DashboardShell role="patient" title="Book an Appointment">
      <div className="mb-6">
        <Link href="/patient" className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-navy"><ArrowLeft size={16}/>Back to overview</Link>
        <p className="mt-5 text-xs font-semibold uppercase tracking-wider text-sky-700">Patient appointments</p>
        <h1 className="mt-1 text-2xl font-bold text-navy">Find the right care</h1>
        <p className="mt-1 text-sm text-slate-500">Choose a specialty first, then select a doctor and an available time.</p>
      </div>

      {error && <p role="alert" className="mb-5 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {success && <p role="status" className="mb-5 flex items-center gap-2 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800"><CheckCircle2 size={17}/>{success}</p>}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.3fr)_minmax(300px,.8fr)]">
        <div className="space-y-6">
          <section className="card p-5 sm:p-6">
            <div className="mb-4 flex items-center gap-3">
              <span className="grid h-9 w-9 place-items-center rounded-lg bg-sky-50 text-sky-700">1</span>
              <div><h2 className="font-bold text-navy">Choose a specialty</h2><p className="text-xs text-slate-500">Select the type of care you need.</p></div>
            </div>
            {loadingDoctors ? <p className="text-sm text-slate-500">Loading available specialties…</p> : specialties.length ? (
              <div className="grid gap-3 sm:grid-cols-2">
                {specialties.map((item) => {
                  const count = doctors.filter((doctor) => doctor.department === item).length;
                  return <button key={item} type="button" onClick={() => chooseSpecialty(item)} className={`flex min-w-0 items-center gap-3 rounded-xl border p-4 text-left transition-colors ${specialty === item ? "border-sky-600 bg-sky-50 ring-2 ring-sky-100" : "border-slate-200 hover:border-sky-300 hover:bg-slate-50"}`}>
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-white text-sky-700"><Stethoscope size={19}/></span>
                    <span className="min-w-0 flex-1"><span className="block truncate text-sm font-bold text-navy">{specialtyLabel(item)}</span><span className="mt-1 block text-xs text-slate-500">{count} {count === 1 ? "doctor" : "doctors"} available</span></span>
                    <Building2 size={16} className="shrink-0 text-slate-400"/>
                  </button>;
                })}
              </div>
            ) : <p className="rounded-lg bg-slate-50 p-4 text-sm text-slate-600">No doctors are available for booking yet. Please check back later.</p>}
          </section>

          {specialty && <section className="card p-5 sm:p-6">
            <div className="mb-4 flex items-center gap-3">
              <span className="grid h-9 w-9 place-items-center rounded-lg bg-sky-50 text-sky-700">2</span>
              <div><h2 className="font-bold text-navy">Choose a doctor</h2><p className="text-xs text-slate-500">Showing {specialtyLabel(specialty)} doctors.</p></div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {specialtyDoctors.map((doctor) => <button key={doctor.id} type="button" onClick={() => { setDoctorId(String(doctor.id)); setSelectedSlot(""); setSuccess(""); }} className={`flex min-w-0 items-center gap-3 rounded-xl border p-4 text-left ${doctorId === String(doctor.id) ? "border-navy bg-[#eff4ff] ring-2 ring-slate-100" : "border-slate-200 hover:border-sky-300"}`}>
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-navy text-sm font-bold text-white">{doctor.full_name.split(/\s+/).map((part) => part[0]).join("").slice(0, 2)}</span>
                <span className="min-w-0"><span className="block truncate text-sm font-bold text-navy">{doctor.full_name}</span><span className="mt-1 block truncate text-xs text-slate-500">{doctor.department}</span></span>
              </button>)}
            </div>
          </section>}

          {selectedDoctor && <section className="card p-5 sm:p-6">
            <div className="mb-4 flex items-center gap-3">
              <span className="grid h-9 w-9 place-items-center rounded-lg bg-sky-50 text-sky-700">3</span>
              <div><h2 className="font-bold text-navy">Choose a free time</h2><p className="text-xs text-slate-500">Available times update based on {selectedDoctor.full_name}&apos;s schedule.</p></div>
            </div>
            <form onSubmit={bookAppointment}>
              <label className="block max-w-xs text-xs font-semibold text-slate-600">Appointment date
                <input className="input mt-1" type="date" min={localDateValue()} value={appointmentDate} onChange={(event) => setAppointmentDate(event.target.value)} required/>
              </label>
              <div className="mt-5">
                <p className="mb-2 flex items-center gap-2 text-xs font-semibold text-slate-600"><Clock3 size={15}/>Free time slots</p>
                {slots.length ? <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{slots.map((slot) => <button key={slot} type="button" onClick={() => setSelectedSlot(slot)} className={`rounded-lg border px-3 py-2.5 text-sm font-semibold ${selectedSlot === slot ? "border-navy bg-navy text-white" : "border-slate-200 text-navy hover:border-sky-500"}`}>{slot}</button>)}</div> : <p className="rounded-lg bg-slate-50 p-4 text-sm text-slate-500">No free slots on this date. Try another date.</p>}
              </div>
              <button type="submit" disabled={!selectedSlot || booking} className="btn btn-primary mt-5 w-full sm:w-auto disabled:cursor-not-allowed disabled:opacity-50">{booking ? "Booking…" : "Confirm appointment"}</button>
            </form>
          </section>}
        </div>

        <aside className="space-y-6">
          <section className="card p-5">
            <div className="flex items-center gap-2"><CalendarDays size={18} className="text-sky-700"/><h2 className="font-bold text-navy">Your appointments</h2></div>
            {appointments.length ? <div className="mt-4 space-y-3">{appointments.map((item) => <article key={item.id} className="rounded-lg bg-sky-50 p-3">
              <p className="text-sm font-bold text-navy">{item.doctor_name}</p>
              <p className="mt-1 text-xs text-slate-600">{specialtyLabel(item.department)}</p>
              <p className="mt-1 text-xs text-slate-600">{item.appointment_date} · {item.start_time}–{item.end_time}</p>
            </article>)}</div> : <p className="mt-4 text-sm text-slate-500">No appointments booked yet.</p>}
          </section>
          <section className="rounded-xl border border-sky-100 bg-sky-50/70 p-5">
            <h2 className="text-sm font-bold text-navy">How booking works</h2>
            <ol className="mt-3 space-y-2 text-xs leading-5 text-slate-600">
              <li>1. Choose a specialty such as bones, head and brain, or teeth when a matching doctor is available.</li>
              <li>2. Select a doctor from that specialty.</li>
              <li>3. Pick one of the doctor&apos;s open times and confirm.</li>
            </ol>
          </section>
        </aside>
      </div>
    </DashboardShell>
  );
}
