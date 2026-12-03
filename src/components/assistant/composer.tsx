"use client";

import { ArrowUp, Mic, Paperclip, Square, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useImperativeHandle, useRef, useState } from "react";
import { toast } from "sonner";
import { formatBytes } from "@/lib/format";
import { createSpeechRecognition, type SpeechRecognitionLike } from "@/lib/speech";
import { cn } from "@/lib/utils";

const MAX_FILE = 20 * 1024 * 1024;
const MAX_FILES = 5;
const ACCEPT = "application/pdf,image/*,.doc,.docx,.txt,.eml";

export interface ComposerHandle {
  openFilePicker: () => void;
  setText: (text: string) => void;
  focus: () => void;
}

export interface ComposerSubmit {
  text: string;
  files: File[];
}

export function Composer({
  ref,
  busy,
  onSubmit,
  onStop,
  placeholder = "Beschreibe dein Anliegen …",
}: {
  ref?: React.Ref<ComposerHandle>;
  busy: boolean;
  onSubmit: (input: ComposerSubmit) => void;
  onStop: () => void;
  placeholder?: string;
}) {
  const [text, setText] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [listening, setListening] = useState(false);
  const [dragging, setDragging] = useState(false);
  const input = useRef<HTMLTextAreaElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const recognition = useRef<SpeechRecognitionLike | null>(null);

  useImperativeHandle(ref, () => ({
    openFilePicker: () => fileInput.current?.click(),
    setText: (t: string) => {
      setText(t);
      requestAnimationFrame(() => {
        input.current?.focus();
        input.current?.setSelectionRange(t.length, t.length);
      });
    },
    focus: () => input.current?.focus(),
  }));

  // Automatische Höhe
  useEffect(() => {
    const el = input.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 200)}px`;
  }, [text]);

  useEffect(() => () => recognition.current?.stop(), []);

  const addFiles = (list: FileList | File[]) => {
    const incoming = Array.from(list);
    const tooBig = incoming.filter((f) => f.size > MAX_FILE);
    if (tooBig.length) toast.error("Datei zu groß", { description: `${tooBig.map((f) => f.name).join(", ")} – maximal 20 MB pro Datei.` });
    setFiles((prev) => {
      const next = [...prev, ...incoming.filter((f) => f.size <= MAX_FILE)];
      if (next.length > MAX_FILES) toast("Maximal fünf Dateien pro Nachricht");
      return next.slice(0, MAX_FILES);
    });
  };

  const submit = () => {
    if (busy) return;
    if (!text.trim() && !files.length) {
      input.current?.focus();
      return;
    }
    recognition.current?.stop();
    onSubmit({ text: text.trim(), files });
    setText("");
    setFiles([]);
  };

  const toggleMic = () => {
    if (listening) {
      recognition.current?.stop();
      return;
    }
    const rec = createSpeechRecognition();
    if (!rec) {
      toast("Spracheingabe nicht verfügbar", { description: "Dein Browser unterstützt keine Spracherkennung." });
      return;
    }
    const base = text ? `${text.trim()} ` : "";
    rec.onresult = (e) => {
      let transcript = "";
      for (let i = 0; i < e.results.length; i++) transcript += e.results[i][0].transcript;
      setText(base + transcript);
    };
    rec.onend = () => setListening(false);
    rec.onerror = (e) => {
      setListening(false);
      if (e.error === "not-allowed") toast.error("Kein Mikrofonzugriff", { description: "Bitte erlaube den Zugriff in den Einstellungen." });
    };
    recognition.current = rec;
    setListening(true);
    rec.start();
  };

  const canSend = !!text.trim() || files.length > 0;

  return (
    <div
      onDragOver={(e) => {
        if (!e.dataTransfer.types.includes("Files")) return;
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        if (e.dataTransfer.files.length) addFiles(e.dataTransfer.files);
      }}
      className={cn(
        "relative rounded-[22px] border bg-card shadow-lg transition-[border-color,box-shadow] duration-200 focus-within:border-brand/60 focus-within:shadow-[0_0_0_4px_rgb(73_107_255/0.12),var(--shadow-lg)]",
        dragging ? "border-brand" : "border-border",
      )}
    >
      <input ref={fileInput} type="file" multiple hidden accept={ACCEPT} onChange={(e) => e.target.files && addFiles(e.target.files)} />
      <AnimatePresence initial={false}>
        {files.length > 0 && (
          <motion.ul initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="flex flex-wrap gap-1.5 overflow-hidden px-3 pt-3">
            {files.map((f, i) => (
              <li key={`${f.name}-${i}`} className="flex items-center gap-1.5 rounded-lg bg-surface-2 py-1 pr-1 pl-2.5 text-xs ring-1 ring-border ring-inset">
                <span className="max-w-36 truncate font-medium">{f.name}</span>
                <span className="text-muted-foreground">{formatBytes(f.size)}</span>
                <button
                  type="button"
                  onClick={() => setFiles((prev) => prev.filter((_, j) => j !== i))}
                  aria-label={`${f.name} entfernen`}
                  className="grid size-6 place-items-center rounded-md text-muted-foreground hover:bg-surface-3 hover:text-foreground"
                >
                  <X className="size-3.5" />
                </button>
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
      <label htmlFor="assistant-input" className="sr-only">
        Nachricht an den Assistenten
      </label>
      <textarea
        id="assistant-input"
        ref={input}
        rows={1}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          const coarse = window.matchMedia("(pointer: coarse)").matches;
          if (e.key === "Enter" && !e.shiftKey && !coarse && !e.nativeEvent.isComposing) {
            e.preventDefault();
            submit();
          }
        }}
        onPaste={(e) => {
          if (e.clipboardData.files.length) addFiles(e.clipboardData.files);
        }}
        enterKeyHint="send"
        placeholder={listening ? "Ich höre zu …" : placeholder}
        className="block max-h-[200px] w-full resize-none bg-transparent px-4 pt-3.5 pb-1 text-base leading-relaxed outline-none placeholder:text-muted-foreground sm:text-[15px]"
      />
      <div className="flex items-center gap-1 px-2 pb-2">
        <button
          type="button"
          onClick={() => fileInput.current?.click()}
          className="grid size-10 place-items-center rounded-xl text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/40 focus-visible:outline-none"
          aria-label="Dokument anhängen"
        >
          <Paperclip className="size-[18px]" />
        </button>
        <button
          type="button"
          onClick={toggleMic}
          aria-pressed={listening}
          className={cn(
            "relative grid size-10 place-items-center rounded-xl transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/40 focus-visible:outline-none",
            listening ? "bg-destructive-soft text-destructive-strong" : "text-muted-foreground hover:bg-accent hover:text-foreground",
          )}
          aria-label={listening ? "Spracheingabe beenden" : "Spracheingabe starten"}
        >
          {listening && <span aria-hidden className="absolute inset-1 animate-ping rounded-lg bg-destructive/20" />}
          <Mic className="relative size-[18px]" />
        </button>
        <span className="ml-auto hidden pr-2 text-[11px] text-muted-foreground sm:inline">Enter senden · Shift + Enter neue Zeile</span>
        {busy ? (
          <button
            type="button"
            onClick={onStop}
            className="grid size-10 place-items-center rounded-xl bg-foreground text-background transition-transform active:scale-95 focus-visible:ring-[3px] focus-visible:ring-ring/40 focus-visible:outline-none"
            aria-label="Antwort anhalten"
          >
            <Square className="size-3.5 fill-current" />
          </button>
        ) : (
          <motion.button
            type="button"
            onClick={submit}
            whileTap={{ scale: 0.92 }}
            aria-label="Nachricht senden"
            aria-disabled={!canSend}
            className={cn(
              "ml-auto grid size-10 place-items-center rounded-xl transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/40 focus-visible:outline-none sm:ml-0",
              canSend ? "bg-brand-solid text-white shadow-[0_6px_20px_-6px_rgb(73_107_255/0.7)]" : "bg-surface-3 text-muted-foreground",
            )}
          >
            <ArrowUp className="size-[18px]" />
          </motion.button>
        )}
      </div>
      {dragging && (
        <div className="pointer-events-none absolute inset-0 grid place-items-center rounded-[22px] bg-brand-soft/90 text-sm font-medium text-brand-strong">Loslassen zum Anhängen</div>
      )}
    </div>
  );
}
