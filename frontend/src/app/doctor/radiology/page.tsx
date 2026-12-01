"use client";
import { FormEvent, useState } from "react";
import DashboardShell from "@/components/DashboardShell";
import { api } from "@/lib/api";
import { UploadCloud } from "lucide-react";

export default function RadiologyPage() {
  const [result, setResult] = useState<{ prediction: string; confidence: number; findings: string[]; study_id: number } | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setLoading(true); setError(""); setResult(null);
    const form = new FormData(event.currentTarget);
    try {
      const study = await api<{ id: number }>("/api/v1/radiology/upload", { method: "POST", body: form });
      const analysis = await api<{ prediction: string; confidence: number; findings: string[]; study_id: number }>("/api/v1/radiology/analyze", { method: "POST", body: JSON.stringify({ study_id: study.id }) });
      setResult(analysis);
    } catch (err) { setError(err instanceof Error ? err.message : "Upload failed"); } finally { setLoading(false); }
  }
  return <DashboardShell role="doctor" title="Radiology"><div className="grid gap-6 lg:grid-cols-2"><form onSubmit={submit} className="card p-6"><h2 className="font-bold">New imaging study</h2>{error && <p className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}<label className="mt-5 block text-sm font-bold">Imaging domain<select name="imaging_type" className="input mt-2"><option>Chest X-ray</option><option>Brain MRI</option></select></label><label className="mt-4 block text-sm font-bold">Patient ID<input name="patient_id" type="number" className="input mt-2" min="1" required /></label><label className="mt-4 block text-sm font-bold">Clinical notes<textarea name="clinical_notes" className="input mt-2 min-h-24" /></label><label className="mt-4 block rounded-xl border-2 border-dashed border-slate-200 p-6 text-center"><UploadCloud className="mx-auto text-medical" /><span className="mt-2 block text-sm font-bold">Choose PNG or JPG</span><input name="file" type="file" accept="image/png,image/jpeg" className="mt-3 text-sm" required /></label><button disabled={loading} className="btn mt-5 w-full bg-medical text-white">{loading ? "Analyzing..." : "Upload and analyze"}</button></form><section className="card p-6"><h2 className="font-bold">Analysis result</h2>{result ? <div className="mt-5"><div className="rounded-xl bg-amber-50 p-3 text-xs font-bold text-amber-700">Simulated data — not a diagnosis</div><p className="mt-5 text-sm text-slate-500">Predicted finding</p><p className="mt-1 text-lg font-bold">{result.prediction}</p><p className="mt-4 text-sm text-slate-500">Confidence</p><p className="font-bold">{Math.round(result.confidence * 100)}%</p><h3 className="mt-5 font-bold">Findings</h3><ul className="mt-2 space-y-2 text-sm text-slate-600">{result.findings.map(f => <li key={f}>• {f}</li>)}</ul></div> : <div className="mt-6 grid h-64 place-items-center rounded-xl bg-slate-50 text-sm text-slate-400">Results will appear here after analysis</div>}</section></div></DashboardShell>;
}
