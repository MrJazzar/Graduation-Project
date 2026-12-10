import Link from "next/link";
import { Activity, ShieldCheck, Stethoscope } from "lucide-react";

export default function Home() {
  return (
    <main className="min-h-screen">
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <div className="flex items-center gap-2 text-xl font-bold"><span className="grid h-9 w-9 place-items-center rounded-xl bg-medical text-white">M</span>MedNexa</div>
        <Link href="/login" className="btn bg-medical text-white">Sign in</Link>
      </nav>
      <section className="mx-auto grid max-w-6xl items-center gap-10 px-6 py-20 md:grid-cols-2">
        <div>
          <div className="mb-5 inline-flex rounded-full bg-blue-50 px-3 py-1 text-sm font-bold text-medical">Academic healthcare prototype</div>
          <h1 className="max-w-xl text-5xl font-bold leading-tight text-navy">Connected care, clearer clinical workflows.</h1>
          <p className="mt-5 max-w-lg text-lg leading-8 text-slate-600">MedNexa brings patient records, radiology demonstrations, reports, and role-based collaboration into one secure workspace.</p>
          <div className="mt-8 flex gap-3">
            <Link href="/login" className="btn bg-medical px-5 py-3 text-white">Open application</Link>
            <Link href="/register" className="btn border border-slate-200 bg-white px-5 py-3">Patient registration</Link>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          {[{ icon: Stethoscope, title: "Doctor workspace", text: "Patients and reports" }, { icon: Activity, title: "Radiology", text: "Mock analysis workflow" }, { icon: ShieldCheck, title: "Role security", text: "Protected clinical data" }].map((item, i) => (
            <div className={`card p-6 ${i === 2 ? "col-span-2" : ""}`} key={item.title}>
              <item.icon className="mb-4 text-medical" />
              <h2 className="font-bold">{item.title}</h2>
              <p className="mt-1 text-sm text-slate-500">{item.text}</p>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
