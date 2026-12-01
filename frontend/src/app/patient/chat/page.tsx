"use client";
import { FormEvent, useState } from "react";
import DashboardShell from "@/components/DashboardShell";
import { api } from "@/lib/api";

export default function PatientChat() {
  const [messages, setMessages] = useState<Array<{ role: string; content: string }>>([]);
  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const form = new FormData(event.currentTarget); const message = String(form.get("message"));
    setMessages(m => [...m, { role: "user", content: message }]); event.currentTarget.reset();
    try { const response = await api<{ answer: string }>("/api/v1/chat/patient", { method: "POST", body: JSON.stringify({ message }) }); setMessages(m => [...m, { role: "assistant", content: response.answer }]); } catch (e) { setMessages(m => [...m, { role: "assistant", content: e instanceof Error ? e.message : "Unable to respond" }]); }
  }
  return <DashboardShell role="patient" title="Patient Assistant"><div className="card mx-auto flex h-[calc(100vh-145px)] max-w-3xl flex-col"><div className="border-b p-4"><h2 className="font-bold">MedNexa Assistant</h2><p className="text-xs text-slate-500">Simple demonstration support — not medical advice</p></div><div className="flex-1 space-y-3 overflow-y-auto p-5">{messages.length ? messages.map((m,i)=><div key={i} className={`max-w-[80%] rounded-xl p-3 text-sm ${m.role === "user" ? "ml-auto bg-medical text-white" : "bg-slate-100"}`}>{m.content}</div>) : <div className="grid h-full place-items-center"><div className="text-center"><p className="font-bold">How can I help?</p><div className="mt-4 flex flex-wrap justify-center gap-2">{["Explain a report", "Prepare for an appointment", "What questions should I ask?"].map(q => <button key={q} onClick={() => setMessages([{ role:"assistant", content:"Choose this topic in the message box for a demonstration response." }])} className="rounded-full border px-3 py-2 text-xs">{q}</button>)}</div></div></div>}</div><form onSubmit={send} className="flex gap-3 border-t p-4"><input name="message" className="input" placeholder="Type a question..." /><button className="btn bg-medical text-white">Send</button></form></div></DashboardShell>;
}
