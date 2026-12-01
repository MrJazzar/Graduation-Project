"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LayoutDashboard, Users, ScanLine, FileText, MessageCircle, UserCog, ShieldCheck, LogOut } from "lucide-react";

const menus = {
  doctor: [
    ["Overview", "/doctor", LayoutDashboard], ["My Patients", "/doctor/patients", Users], ["Radiology", "/doctor/radiology", ScanLine],
    ["Medical Reports", "/doctor/reports", FileText], ["AI Assistant", "/doctor/chat", MessageCircle],
  ],
  patient: [
    ["Overview", "/patient", LayoutDashboard], ["Medical Reports", "/patient/reports", FileText], ["Radiology", "/patient/radiology", ScanLine],
    ["AI Assistant", "/patient/chat", MessageCircle], ["Profile", "/patient/profile", UserCog],
  ],
  admin: [
    ["Overview", "/admin", LayoutDashboard], ["User Management", "/admin/users", Users], ["Activity", "/admin/activity", ShieldCheck],
  ],
};

export default function Sidebar({ role }: { role: "doctor" | "patient" | "admin" }) {
  const pathname = usePathname();
  const router = useRouter();
  function logout() {
    localStorage.removeItem("mednexa_token");
    localStorage.removeItem("mednexa_user");
    router.push("/login");
  }
  return (
    <aside className="fixed bottom-0 left-0 top-0 z-20 hidden w-64 border-r border-slate-100 bg-white px-4 py-5 md:flex md:flex-col">
      <Link href="/" className="mb-8 flex items-center gap-2 px-2 text-xl font-bold"><span className="grid h-9 w-9 place-items-center rounded-xl bg-medical text-white">M</span>MedNexa</Link>
      <nav className="space-y-1">
        {menus[role].map(([label, href, Icon]) => (
          <Link key={href as string} href={href as string} className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold ${pathname === href ? "bg-blue-50 text-medical" : "text-slate-600 hover:bg-slate-50"}`}>
            <Icon size={18} />{label as string}
          </Link>
        ))}
      </nav>
      <button onClick={logout} className="mt-auto flex items-center gap-3 px-3 py-2 text-sm font-semibold text-slate-500"><LogOut size={18} />Sign out</button>
    </aside>
  );
}
