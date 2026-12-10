"use client";

import Image from "next/image";
import { ChangeEvent, FormEvent, useEffect, useRef, useState } from "react";
import { ImagePlus, Plus, X } from "lucide-react";
import DashboardShell from "@/components/DashboardShell";
import { api, apiBlob } from "@/lib/api";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

type ChatMode = "general" | "patients";

type Message = {
  role: "user" | "assistant";
  content: string;
  imageUrl?: string;
};

type PersistedMessage = {
  role: "user" | "assistant";
  content: string;
  image_url: string | null;
};

type ChatConversation = {
  id: number;
  title: string;
  patient_id: number | null;
  conversation_type: string;
  created_at: string;
};

type ConversationDetail = {
  id: number;
  title: string;
  patient_id: number | null;
  conversation_type: string;
  messages: PersistedMessage[];
};

type Patient = {
  id: number;
  full_name: string;
  email: string;
};

type ChatResponse = {
  answer: string;
  conversation_id: number;
  is_mock: boolean;
};

type ImageAttachment = {
  file: File;
  previewUrl: string;
};

function readImageAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== "string") {
        reject(new Error("Unable to read the selected image"));
        return;
      }
      const base64 = reader.result.split(",", 2)[1];
      if (!base64) {
        reject(new Error("Unable to encode the selected image"));
        return;
      }
      resolve(base64);
    };
    reader.onerror = () => reject(new Error("Unable to read the selected image"));
    reader.readAsDataURL(file);
  });
}

function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

export default function DoctorChat() {
  const [mode, setMode] = useState<ChatMode>("general");
  const [messages, setMessages] = useState<Message[]>([]);
  const [conversations, setConversations] = useState<ChatConversation[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [selectedPatientId, setSelectedPatientId] = useState<number | null>(null);
  const [activeConversationId, setActiveConversationId] = useState<number | null>(null);
  const [pendingImage, setPendingImage] = useState<ImageAttachment | null>(null);
  const [uploadError, setUploadError] = useState("");
  const [historyError, setHistoryError] = useState("");
  const [loading, setLoading] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [draftMessage, setDraftMessage] = useState("");
  const previewUrls = useRef(new Set<string>());

  function revokeImageUrls() {
    previewUrls.current.forEach((url) => URL.revokeObjectURL(url));
    previewUrls.current.clear();
    setPendingImage(null);
  }

  useEffect(() => {
    let cancelled = false;
    api<ChatConversation[]>("/api/v1/chat/conversations")
      .then((savedConversations) => {
        if (!cancelled) setConversations(savedConversations);
      })
      .catch((error: unknown) => {
        if (!cancelled) setHistoryError(errorMessage(error, "Unable to load saved chats"));
      });
    api<Patient[]>("/api/v1/patients")
      .then((assignedPatients) => {
        if (!cancelled) setPatients(assignedPatients);
      })
      .catch((error: unknown) => {
        if (!cancelled) setHistoryError(errorMessage(error, "Unable to load assigned patients"));
      });

    return () => {
      cancelled = true;
      previewUrls.current.forEach((url) => URL.revokeObjectURL(url));
      previewUrls.current.clear();
    };
  }, []);

  function beginNewChat(nextMode: ChatMode, patientId: number | null = null) {
    revokeImageUrls();
    setMode(nextMode);
    setSelectedPatientId(patientId);
    setActiveConversationId(null);
    setMessages([]);
    setDraftMessage("");
    setUploadError("");
    setHistoryError("");
  }

  function chooseImage(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) {
      setUploadError("Choose a JPEG, PNG, or WebP image.");
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setUploadError("Image must be 5 MB or smaller.");
      return;
    }

    if (pendingImage) {
      URL.revokeObjectURL(pendingImage.previewUrl);
      previewUrls.current.delete(pendingImage.previewUrl);
    }
    const previewUrl = URL.createObjectURL(file);
    previewUrls.current.add(previewUrl);
    setPendingImage({ file, previewUrl });
    setUploadError("");
  }

  function removeImage() {
    if (!pendingImage) return;
    URL.revokeObjectURL(pendingImage.previewUrl);
    previewUrls.current.delete(pendingImage.previewUrl);
    setPendingImage(null);
  }

  async function loadConversation(item: ChatConversation) {
    setLoadingHistory(true);
    setHistoryError("");
    revokeImageUrls();

    try {
      const detail = await api<ConversationDetail>(`/api/v1/chat/conversations/${item.id}`);
      const restoredMessages = await Promise.all(
        detail.messages.map(async (message) => {
          if (!message.image_url) {
            return { role: message.role, content: message.content };
          }
          const imageUrl = URL.createObjectURL(await apiBlob(message.image_url));
          previewUrls.current.add(imageUrl);
          return { role: message.role, content: message.content, imageUrl };
        }),
      );
      setMode(detail.patient_id === null ? "general" : "patients");
      setSelectedPatientId(detail.patient_id);
      setActiveConversationId(detail.id);
      setMessages(restoredMessages);
    } catch (error) {
      setHistoryError(errorMessage(error, "Unable to open this saved chat"));
    } finally {
      setLoadingHistory(false);
    }
  }

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const text = String(form.get("message") || "").trim();
    const attachment = pendingImage;
    if (!text && !attachment) return;
    if (mode === "patients" && selectedPatientId === null) {
      setUploadError("Choose a patient before starting a patient chat.");
      return;
    }

    const message = text || "Please review the attached image.";
    setMessages((current) => [
      ...current,
      { role: "user", content: message, imageUrl: attachment?.previewUrl },
    ]);
    setLoading(true);
    setUploadError("");
    setPendingImage(null);
    setDraftMessage("");
    formElement.reset();

    try {
      const imageBase64 = attachment ? await readImageAsBase64(attachment.file) : null;
      const response = await api<ChatResponse>("/api/v1/chat/doctor", {
        method: "POST",
        body: JSON.stringify({
          message,
          conversation_id: activeConversationId,
          patient_id: mode === "patients" ? selectedPatientId : null,
          image_base64: imageBase64,
          image_mime: attachment?.file.type ?? null,
        }),
      });
      setActiveConversationId(response.conversation_id);
      setMessages((current) => [...current, { role: "assistant", content: response.answer }]);
      const savedConversations = await api<ChatConversation[]>("/api/v1/chat/conversations");
      setConversations(savedConversations);
    } catch (error) {
      setMessages((current) => [
        ...current,
        {
          role: "assistant",
          content: errorMessage(error, "Chat unavailable"),
        },
      ]);
      try {
        setConversations(await api<ChatConversation[]>("/api/v1/chat/conversations"));
      } catch (refreshError) {
        setHistoryError(errorMessage(refreshError, "Unable to refresh saved chats"));
      }
    } finally {
      setLoading(false);
    }
  }

  const visibleConversations = conversations.filter((conversation) =>
    mode === "patients"
      ? conversation.patient_id !== null
      : conversation.patient_id === null && conversation.conversation_type.startsWith("doctor"),
  );
  const selectedPatient = patients.find((patient) => patient.id === selectedPatientId);
  const activeConversation = conversations.find(
    (conversation) => conversation.id === activeConversationId,
  );

  return (
    <DashboardShell role="doctor" title="AI Assistant">
      <div className="card mx-auto grid h-[calc(100vh-145px)] max-w-6xl grid-cols-1 overflow-hidden md:grid-cols-[270px_minmax(0,1fr)]">
        <aside className="flex max-h-60 flex-col border-b md:max-h-none md:border-b-0 md:border-r">
          <div className="grid grid-cols-2 gap-2 border-b p-3">
            <button
              type="button"
              disabled={loading || loadingHistory}
              onClick={() => beginNewChat("general")}
              className={`rounded-lg px-2 py-2 text-sm font-semibold ${
                mode === "general" ? "bg-medical text-white" : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              General Questions
            </button>
            <button
              type="button"
              disabled={loading || loadingHistory}
              onClick={() => beginNewChat("patients")}
              className={`rounded-lg px-2 py-2 text-sm font-semibold ${
                mode === "patients" ? "bg-medical text-white" : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              Patient Chats
            </button>
          </div>
          <div className="space-y-2 border-b p-3">
            {mode === "patients" && (
              <select
                aria-label="Select a patient"
                className="input w-full"
                disabled={loading || loadingHistory}
                value={selectedPatientId ?? ""}
                onChange={(event) => {
                  const patientId = event.target.value ? Number(event.target.value) : null;
                  beginNewChat("patients", patientId);
                }}
              >
                <option value="">Choose a patient</option>
                {patients.map((patient) => (
                  <option key={patient.id} value={patient.id}>
                    {patient.full_name}
                  </option>
                ))}
              </select>
            )}
            <button
              type="button"
              disabled={
                loading
                || loadingHistory
                || (mode === "patients" && selectedPatientId === null)
              }
              onClick={() => beginNewChat(mode, mode === "patients" ? selectedPatientId : null)}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Plus size={16} />
              New {mode === "patients" ? "patient" : "general"} chat
            </button>
          </div>
          <div className="min-h-0 flex-1 space-y-1 overflow-y-auto p-2">
            <p className="px-2 py-1 text-xs font-semibold uppercase tracking-wide text-slate-400">
              {mode === "patients" ? "Patient history" : "General history"}
            </p>
            {visibleConversations.map((conversation) => (
              <button
                key={conversation.id}
                type="button"
                disabled={loading || loadingHistory}
                onClick={() => void loadConversation(conversation)}
                className={`w-full rounded-lg px-3 py-2 text-left hover:bg-slate-100 ${
                  conversation.id === activeConversationId ? "bg-slate-100" : ""
                }`}
              >
                <span className="block truncate text-sm font-medium text-slate-700">
                  {conversation.title}
                </span>
                <span className="block text-xs text-slate-400">
                  {new Date(conversation.created_at).toLocaleString()}
                </span>
              </button>
            ))}
            {!visibleConversations.length && (
              <p className="px-3 py-2 text-xs text-slate-400">No saved chats yet.</p>
            )}
          </div>
        </aside>

        <section className="flex min-h-0 flex-col">
          <div className="border-b p-4">
            <h2 className="font-bold">Doctor AI Assistant</h2>
            <p className="text-xs text-slate-500">
              {mode === "patients"
                ? `Patient chat: ${activeConversation?.title ?? selectedPatient?.full_name ?? "choose a patient"}`
                : "General questions"}
              {" · "}Attach a JPEG, PNG, or WebP image (up to 5 MB).
            </p>
          </div>
          {(historyError || loadingHistory) && (
            <p role={historyError ? "alert" : undefined} className="px-4 pt-3 text-sm text-slate-500">
              {loadingHistory ? "Loading saved chat..." : historyError}
            </p>
          )}
          <div className="flex-1 space-y-3 overflow-y-auto p-5">
            {messages.length ? messages.map((message, index) => (
              <div
                key={`${activeConversationId ?? "new"}-${index}`}
                className={`max-w-[85%] rounded-xl p-3 text-sm ${
                  message.role === "user" ? "ml-auto bg-medical text-white" : "bg-slate-100"
                }`}
              >
                {message.imageUrl && (
                  <Image
                    src={message.imageUrl}
                    alt="Image attached to the chat message"
                    width={320}
                    height={240}
                    unoptimized
                    className="mb-2 max-h-56 w-auto rounded-lg object-contain"
                  />
                )}
                <p className="whitespace-pre-wrap">{message.content}</p>
              </div>
            )) : (
              <p className="text-center text-sm text-slate-400">
                {mode === "patients" && selectedPatientId === null
                  ? "Choose a patient to start a patient chat."
                  : "Ask a question or attach an image to get started."}
              </p>
            )}
            {loading && <div className="text-sm text-slate-400">Assistant is responding...</div>}
          </div>
          {uploadError && <p role="alert" className="px-4 pb-2 text-sm text-red-700">{uploadError}</p>}
          <form onSubmit={send} className="space-y-3 border-t p-4">
            {pendingImage && (
              <div className="flex items-center gap-3 rounded-lg bg-slate-50 p-2">
                <Image
                  src={pendingImage.previewUrl}
                  alt="Selected image preview"
                  width={72}
                  height={56}
                  unoptimized
                  className="h-14 w-[72px] rounded object-cover"
                />
                <span className="min-w-0 flex-1 truncate text-xs text-slate-600">{pendingImage.file.name}</span>
                <button
                  type="button"
                  onClick={removeImage}
                  aria-label="Remove attached image"
                  className="rounded p-2 text-slate-500 hover:bg-slate-200"
                >
                  <X size={16} />
                </button>
              </div>
            )}
            <div className="flex gap-2">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 px-3 text-sm font-semibold text-slate-700 hover:bg-slate-50">
                <ImagePlus size={17} />
                <span className="sr-only">Attach image</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  aria-label="Attach an image"
                  disabled={loading || loadingHistory}
                  onChange={chooseImage}
                />
              </label>
              <input
                name="message"
                className="input flex-1"
                placeholder={mode === "patients" && selectedPatient ? `Ask about ${selectedPatient.full_name}...` : "Ask a general question..."}
                disabled={loading || loadingHistory}
                value={draftMessage}
                onChange={(event) => setDraftMessage(event.target.value)}
              />
              <button
                className="btn bg-medical text-white"
                disabled={
                  loading
                  || loadingHistory
                  || (mode === "patients" && selectedPatientId === null)
                  || (!pendingImage && !draftMessage.trim())
                }
              >
                {loading ? "Sending…" : "Send"}
              </button>
            </div>
          </form>
        </section>
      </div>
    </DashboardShell>
  );
}
