"use client";

import { ChangeEvent, FormEvent, useEffect, useRef, useState } from "react";
import { Bot, Check, ImagePlus, LoaderCircle, Send, X } from "lucide-react";
import type { FinanceAiDraft, FinanceAiMessage } from "@/lib/finance-ai";

type AccountOption = { id: string; name: string; type: string };
type ChatMessage = FinanceAiMessage & {
  id: string;
  draft?: FinanceAiDraft | null;
  draftStatus?: "pending" | "saved" | "dismissed";
};

type Props = {
  accounts: AccountOption[];
  onCreateTransaction: (draft: FinanceAiDraft) => void;
};

type ImageAttachment = {
  file: File;
  data: string;
};

const MAX_IMAGE_BYTES = 2_500_000;
const CHAT_STORAGE_KEY = "finance-ai-chat:v1";
const CHAT_HISTORY_TTL_MS = 30 * 60 * 1000;
const MAX_STORED_MESSAGES = 50;

type StoredChat = {
  version: 1;
  updatedAt: number;
  messages: ChatMessage[];
};

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Gambar tidak dapat dibaca."));
    reader.onload = () => {
      const result = reader.result;
      if (typeof result !== "string") {
        reject(new Error("Format gambar tidak valid."));
        return;
      }
      resolve(result.split(",")[1] ?? "");
    };
    reader.readAsDataURL(file);
  });
}

function formatMoney(value: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
}

function todayLocal() {
  const now = new Date();
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 10);
}

export default function FinanceAIBot({ accounts, onCreateTransaction }: Props) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [historyHydrated, setHistoryHydrated] = useState(false);
  const [message, setMessage] = useState("");
  const [attachment, setAttachment] = useState<ImageAttachment | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);
  const scrollContainer = useRef<HTMLDivElement>(null);

  // Restore this tab's chat when the Bot AI component mounts again after menu navigation.
  useEffect(() => {
    try {
      const raw = window.sessionStorage.getItem(CHAT_STORAGE_KEY);
      if (raw) {
        const stored = JSON.parse(raw) as StoredChat;
        const isValid =
          stored?.version === 1 &&
          typeof stored.updatedAt === "number" &&
          Array.isArray(stored.messages);

        if (isValid && Date.now() - stored.updatedAt <= CHAT_HISTORY_TTL_MS) {
          const safeMessages = stored.messages.filter(
            (item) =>
              item &&
              typeof item.id === "string" &&
              (item.role === "user" || item.role === "model") &&
              typeof item.content === "string",
          );
          setMessages(safeMessages.slice(-MAX_STORED_MESSAGES));
        } else {
          window.sessionStorage.removeItem(CHAT_STORAGE_KEY);
        }
      }
    } catch {
      // Storage can be unavailable or contain malformed data; start with an empty chat.
      try {
        window.sessionStorage.removeItem(CHAT_STORAGE_KEY);
      } catch {
        // Ignore storage access errors and keep the chat usable in memory.
      }
    } finally {
      setHistoryHydrated(true);
    }
  }, []);

  // Save only text and draft metadata; image bytes and attachments are intentionally excluded.
  useEffect(() => {
    if (!historyHydrated) return;

    try {
      if (messages.length === 0) {
        window.sessionStorage.removeItem(CHAT_STORAGE_KEY);
        return;
      }

      const stored: StoredChat = {
        version: 1,
        updatedAt: Date.now(),
        messages: messages.slice(-MAX_STORED_MESSAGES),
      };
      window.sessionStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(stored));
    } catch {
      // Quota/private-mode errors must not block sending or viewing messages.
    }
  }, [historyHydrated, messages]);

  useEffect(() => {
    if (!historyHydrated || messages.length === 0) return;
    requestAnimationFrame(() => {
      scrollContainer.current?.scrollTo({
        top: scrollContainer.current.scrollHeight,
        behavior: "auto",
      });
    });
  }, [historyHydrated, messages.length]);

  function addMessage(item: ChatMessage) {
    setMessages((current) => [...current, item]);
    requestAnimationFrame(() => {
      scrollContainer.current?.scrollTo({
        top: scrollContainer.current.scrollHeight,
        behavior: "smooth",
      });
    });
  }

  async function chooseImage(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    setError("");
    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Gunakan gambar JPG, PNG, atau WebP.");
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setError("Ukuran gambar maksimal 2,5 MB.");
      return;
    }

    try {
      const data = await readFileAsBase64(file);
      setAttachment({ file, data });
    } catch {
      setError("Gambar tidak dapat dibaca. Coba pilih file lain.");
    }
  }

  async function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = message.trim();
    if ((!text && !attachment) || loading) return;

    const userText = text || "Tolong analisis bukti transaksi pada gambar ini.";
    const history = messages.slice(-10).map((item) => ({
      role: item.role,
      content: item.draft
        ? item.content + "\n[Draft transaksi sebelumnya: " + JSON.stringify(item.draft) + "]"
        : item.content,
    }));
    const userMessage: ChatMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content: attachment ? userText + " [Lampiran: " + attachment.file.name + "]" : userText,
    };

    addMessage(userMessage);
    setMessage("");
    setError("");
    setLoading(true);

    try {
      const controller = new AbortController();
      const requestTimeout = window.setTimeout(() => controller.abort(), 60_000);
      let response: Response;
      try {
        response = await fetch("/api/ai/chat", {
        signal: controller.signal,
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: userText,
          history,
          today: todayLocal(),
          image: attachment
            ? { mimeType: attachment.file.type, data: attachment.data }
            : undefined,
        }),
        });
      } catch (requestError) {
        if (requestError instanceof DOMException && requestError.name === "AbortError") {
          throw new Error("Analisis memerlukan waktu terlalu lama (lebih dari 60 detik). Coba gambar yang lebih jelas atau ukuran lebih kecil.");
        }
        throw requestError;
      } finally {
        window.clearTimeout(requestTimeout);
      }
      const result = await response.json() as {
        reply?: string;
        transactionDraft?: FinanceAiDraft | null;
        error?: string;
      };

      if (!response.ok || !result.reply) {
        throw new Error(result.error || "Pesan belum dapat diproses.");
      }

      addMessage({
        id: crypto.randomUUID(),
        role: "model",
        content: result.reply,
        draft: result.transactionDraft ?? null,
        draftStatus: result.transactionDraft ? "pending" : undefined,
      });
      setAttachment(null);
    } catch (sendError) {
      setError(sendError instanceof Error ? sendError.message : "Terjadi kesalahan.");
      setMessages((current) => current.filter((item) => item.id !== userMessage.id));
      setMessage(text);
    } finally {
      setLoading(false);
    }
  }

  function confirmDraft(messageId: string, draft: FinanceAiDraft) {
    onCreateTransaction(draft);
    setMessages((current) => current.map((item) =>
      item.id === messageId ? { ...item, draftStatus: "saved" } : item,
    ));
  }

  function dismissDraft(messageId: string) {
    setMessages((current) => current.map((item) =>
      item.id === messageId ? { ...item, draftStatus: "dismissed" } : item,
    ));
  }

  return (
    <section className="finance-bot-panel" aria-label="Finance AI Assistant">
          <header className="finance-bot-header">
            <div className="finance-bot-avatar"><Bot size={20} /></div>
            <div className="finance-bot-heading">
              <strong>Finance Assistant</strong>
              <span>Asisten keuangan pribadi</span>
            </div>
          </header>

          <div className="finance-bot-privacy">
            Pesan dan gambar diproses oleh Gemini. Jangan kirim PIN, OTP, password, atau nomor rekening lengkap.
          </div>

          <div className="finance-bot-messages" ref={scrollContainer} aria-live="polite">
            {messages.length === 0 && (
              <div className="finance-bot-welcome">
                <div className="finance-bot-welcome-icon"><Bot size={24} /></div>
                <strong>Halo, ada yang bisa saya bantu?</strong>
                <p>Saya bisa membantu mencatat transaksi dari chat, screenshot mutasi, atau struk belanja.</p>
                <div className="finance-bot-examples">
                  <button type="button" onClick={() => setMessage("Catat pengeluaran makan siang Rp35.000 hari ini.")}>Catat pengeluaran</button>
                  <button type="button" onClick={() => setMessage("Bantu analisis pengeluaran saya.")}>Analisis pengeluaran</button>
                </div>
              </div>
            )}

            {messages.map((item) => (
              <article key={item.id} className={"finance-bot-message " + item.role}>
                <div className="finance-bot-bubble">{item.content}</div>
                {item.draft && item.draftStatus === "pending" && (
                  <div className="finance-bot-draft">
                    <div className="finance-bot-draft-title">Periksa draft transaksi</div>
                    <div className="finance-bot-draft-row"><span>Keterangan</span><strong>{item.draft.title}</strong></div>
                    <div className="finance-bot-draft-row"><span>Jenis</span><strong>{item.draft.type === "income" ? "Pemasukan" : "Pengeluaran"}</strong></div>
                    <div className="finance-bot-draft-row"><span>Kategori</span><strong>{item.draft.category}</strong></div>
                    <div className="finance-bot-draft-row"><span>Tanggal</span><strong>{item.draft.date}</strong></div>
                    <div className="finance-bot-draft-row"><span>Rekening</span><strong>{accounts.find((account) => account.id === item.draft?.accountId)?.name ?? "Rekening tidak ditemukan"}</strong></div>
                    <div className="finance-bot-draft-amount">{formatMoney(item.draft.amount)}</div>
                    <div className="finance-bot-draft-actions">
                      <button type="button" className="finance-bot-confirm" onClick={() => confirmDraft(item.id, item.draft!)}><Check size={15} /> Simpan transaksi</button>
                      <button type="button" className="finance-bot-dismiss" onClick={() => dismissDraft(item.id)}>Abaikan</button>
                    </div>
                  </div>
                )}
                {item.draftStatus === "saved" && <div className="finance-bot-draft-status"><Check size={14} /> Ditambahkan ke daftar transaksi</div>}
                {item.draftStatus === "dismissed" && <div className="finance-bot-draft-status">Draft diabaikan</div>}
              </article>
            ))}

            {loading && <div className="finance-bot-loading"><LoaderCircle size={15} className="sync-spinner" /> {attachment ? "Sedang membaca gambar dan menganalisis transaksi..." : "Sedang menganalisis..."}</div>}
          </div>

          {error && <div className="finance-bot-error" role="alert">{error}</div>}

          {attachment && (
            <div className="finance-bot-attachment">
              <ImagePlus size={15} />
              <span>{attachment.file.name}</span>
              <button type="button" onClick={() => setAttachment(null)} aria-label="Hapus lampiran"><X size={14} /></button>
            </div>
          )}

          <form className="finance-bot-composer" onSubmit={sendMessage}>
            <input
              ref={fileInput}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              hidden
              onChange={chooseImage}
            />
            <button type="button" className="finance-bot-attach" onClick={() => fileInput.current?.click()} aria-label="Lampirkan gambar" disabled={loading}>
              <ImagePlus size={19} />
            </button>
            <textarea
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              placeholder="Tulis pesan..."
              rows={1}
              maxLength={3000}
              aria-label="Pesan untuk Finance Assistant"
              disabled={loading}
            />
            <button type="submit" className="finance-bot-send" aria-label="Kirim pesan" disabled={loading || (!message.trim() && !attachment)}>
              {loading ? <LoaderCircle size={17} className="sync-spinner" /> : <Send size={17} />}
            </button>
          </form>
          <div className="finance-bot-footer">AI dapat keliru. Periksa nominal dan rekening sebelum menyimpan.</div>
    </section>
  );
}
