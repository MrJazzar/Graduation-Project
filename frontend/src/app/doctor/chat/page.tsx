"use client";
import { FormEvent, useState } from "react";
import DashboardShell from "@/components/DashboardShell";
import { api } from "@/lib/api";

type Message = { role: "user" | "assistant"; content: string };
export default function DoctorChat() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const form = new FormData(event.currentTarget); const message = String(form.get("message")); if (!message.trim()) return;
    setMessages(m => [...m, { role: "user", content: message }]); setLoading(true); event.currentTarget.reset();
    try { const response = await api<{ answer: string }>("/api/v1/chat/doctor", { method: "POST", body: JSON.stringify({ message }) }); setMessages(m => [...m, { role: "assistant", content: response.answer }]); } catch (e) { setMessages(m => [...m, { role: "assistant", content: e instanceof Error ? e.message : "Chat unavailable" }]); } finally { setLoading(false); }
  }
  return <DashboardShell role="doctor" title="AI Assistant"><div className="card mx-auto flex h-[calc(100vh-145px)] max-w-4xl flex-col"><div className="border-b p-4"><h2 className="font-bold">Doctor AI Assistant</h2><p className="text-xs text-amber-600">Mock responses — no clinical decision support</p></div><div className="flex-1 space-y-3 overflow-y-auto p-5">{messages.length ? messages.map((m, i) => <div key={i} className={`max-w-[75%] rounded-xl p-3 text-sm ${m.role === "user" ? "ml-auto bg-medical text-white" : "bg-slate-100"}`}>{m.content}</div>) : <p className="text-center text-sm text-slate-400">Ask a demonstration question.</p>}{loading && <div className="text-sm text-slate-400">Assistant is responding...</div>}</div><form onSubmit={send} className="flex gap-3 border-t p-4"><input name="message" className="input" placeholder="Ask about a clinical workflow..." /><button className="btn bg-medical text-white">Send</button></form></div></DashboardShell>;
}
