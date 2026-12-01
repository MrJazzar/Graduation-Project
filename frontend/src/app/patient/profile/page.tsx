"use client";
import DashboardShell from "@/components/DashboardShell";
export default function ProfilePage() {
  return <DashboardShell role="patient" title="Profile"><div className="card max-w-2xl p-6"><h2 className="text-xl font-bold">Personal profile</h2><div className="mt-5 grid gap-4 sm:grid-cols-2"><label className="text-sm font-bold">Full name<input className="input mt-2" placeholder="Demo Patient" /></label><label className="text-sm font-bold">Phone<input className="input mt-2" placeholder="+20..." /></label><label className="text-sm font-bold sm:col-span-2">Address<input className="input mt-2" placeholder="Demonstration address" /></label></div><button className="btn mt-5 bg-medical text-white">Save profile</button></div></DashboardShell>;
}
