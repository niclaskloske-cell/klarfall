"use client";

import { ArrowUp, FileUp, Mic, Paperclip, ShieldAlert, Sparkles, X, PackageX, FileX2, Receipt, Plus } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { useAppUi } from "@/components/layout/app-ui-context";
import { formatBytes } from "@/lib/format";
import { createSpeechRecognition, PENDING_PROMPT_KEY, stashPendingFiles, type PendingPrompt, type SpeechRecognitionLike } from "@/lib/speech";
import { cn } from "@/lib/utils";

const MAX_FILE = 20 * 1024 * 1024;
const ACCEPT = "application/pdf,image/*,.doc,.docx,.txt";

export const QUICK_ACTIONS = [
  { id: "reklamation", label: "Produkt reklamieren", icon: PackageX, prompt: "Ich möchte ein defektes Produkt reklamieren." },
  { id: "kuendigen", label: "Vertrag kündigen", icon: FileX2, href: "/vertraege/?aktion=kuendigen" },
  { id: "rechnung", label: "Rechnung prüfen", icon: Receipt, prompt: "Ich möchte eine Rechnung prüfen lassen." },
  { id: "betrug", label: "Betrug überprüfen", icon: ShieldAlert, prompt: "Ich habe eine verdächtige Nachricht erhalten und möchte prüfen, ob es Betrug ist." },
  { id: "neu", label: "Neues Anliegen", icon: Plus },
] as const;

export function HeroPrompt() {
  const router = useRouter();
  const { openNewCase } = useAppUi();
  const [text, setText] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [focused, setFocused] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [listening, setListening] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const textarea = useRef<HTMLTextAreaElement>(null);
  const recognition = useRef<SpeechRecognitionLike | null>(null);
  const dragDepth = useRef(0);

  useEffect(() => () => recognition.current?.stop(), []);

  const addFiles = (list: FileList | File[]) => {
    const incoming = Array.from(list);
    const tooBig = incoming.filter((f) => f.size > MAX_FILE);
    if (tooBig.length) toast.error("Datei zu groß", { description: `Maximal 20 MB pro Datei: ${tooBig.map((f) => f.name).join(", ")}` });
    setFiles((prev) => [...prev, ...incoming.filter((f) => f.size <= MAX_FILE)].slice(0, 5));
  };

  const submit = (prompt = text) => {
    const value = prompt.trim();
    if (!value && files.length === 0) {
      textarea.current?.focus();
      return;
    }
    const pending: PendingPrompt = {
      text: value || "Bitte sieh dir mein Dokument an.",
      attachments: files.map((f) => ({ name: f.name, size: f.size, type: f.type })),
    };
    sessionStorage.setItem(PENDING_PROMPT_KEY, JSON.stringify(pending));
    stashPendingFiles(files);
    setText("");
    setFiles([]);
    router.push("/assistent/?neu=1");
  };

  const toggleMic = () => {
    if (listening) {
      recognition.current?.stop();
      return;
    }
    const rec = createSpeechRecognition();
    if (!rec) {
      toast("Spracheingabe nicht verfügbar", { description: "Dein Browser unterstützt keine Spracherkennung. Du kannst dein Anliegen einfach eintippen." });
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
      if (e.error === "not-allowed") toast.error("Kein Mikrofonzugriff", { description: "Bitte erlaube den Zugriff in den Browser-Einstellungen." });
    };
    recognition.current = rec;
    setListening(true);
    rec.start();
  };

  return (
    <section
      aria-labelledby="hero-title"
      onDragEnter={(e) => {
        if (!e.dataTransfer.types.includes("Files")) return;
        dragDepth.current++;
        setDragging(true);
      }}
      onDragOver={(e) => e.dataTransfer.types.includes("Files") && e.preventDefault()}
      onDragLeave={() => {
        dragDepth.current = Math.max(0, dragDepth.current - 1);
        if (dragDepth.current === 0) setDragging(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        dragDepth.current = 0;
        setDragging(false);
        if (e.dataTransfer.files.length) addFiles(e.dataTransfer.files);
      }}
      className="relative isolate overflow-hidden rounded-[28px] bg-gradient-ink px-4 pt-7 pb-4 text-white shadow-lg sm:px-8 sm:pt-10 sm:pb-6 lg:px-10"
    >
      {/* Dezente, langsame Hintergrundanimation */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -top-24 -left-16 size-72 animate-aurora rounded-full bg-[#38d6ff]/25 blur-3xl" />
        <div className="absolute -right-10 -bottom-32 size-80 animate-aurora rounded-full bg-[#5b4dff]/35 blur-3xl [animation-delay:-6s]" />
        <div className="absolute top-10 right-1/3 size-40 animate-aurora rounded-full bg-[#496bff]/30 blur-3xl [animation-delay:-11s]" />
        <div
          className="absolute inset-0 opacity-[0.07] mask-radial"
          style={{
            backgroundImage:
              "linear-gradient(to right, white 1px, transparent 1px), linear-gradient(to bottom, white 1px, transparent 1px)",
            backgroundSize: "28px 28px",
          }}
        />
      </div>

      <div className="max-w-3xl">
        <motion.p
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-xs font-medium text-white/85 ring-1 ring-white/15 backdrop-blur"
        >
          <Sparkles className="size-3.5 text-[#8af0ff]" /> KI-Assistent
        </motion.p>
        <motion.h2
          id="hero-title"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="text-[26px] leading-[1.15] font-semibold tracking-tight sm:text-4xl"
        >
          Hallo! Was können wir heute für dich klären?
        </motion.h2>
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.15 }}
          className="mt-2 text-[15px] text-white/70"
        >
          Beschreibe dein Anliegen in eigenen Worten – wir sortieren den Rest.
        </motion.p>

        {/* Eingabefeld */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.12, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="relative mt-6"
        >
          <motion.div
            aria-hidden
            className="pointer-events-none absolute -inset-[3px] rounded-[22px] bg-[conic-gradient(from_180deg,#38d6ff,#496bff,#5b4dff,#38d6ff)] blur-[6px]"
            animate={{ opacity: focused ? 0.75 : 0, scale: focused ? 1 : 0.985 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          />
          <div className="relative rounded-[20px] bg-card text-card-foreground shadow-lg ring-1 ring-black/5 dark:ring-white/10">
            <label htmlFor="hero-input" className="sr-only">
              Dein Anliegen
            </label>
            <textarea
              id="hero-input"
              ref={textarea}
              value={text}
              rows={2}
              onChange={(e) => setText(e.target.value)}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  submit();
                }
              }}
              placeholder="Beschreibe dein Problem oder lade ein Dokument hoch …"
              className="field-sizing-content block max-h-48 min-h-[84px] w-full resize-none bg-transparent px-4 pt-4 pb-2 text-base outline-none placeholder:text-muted-foreground sm:px-5 sm:text-[15px]"
            />

            <AnimatePresence initial={false}>
              {files.length > 0 && (
                <motion.ul
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="flex flex-wrap gap-2 overflow-hidden px-4 sm:px-5"
                  aria-label="Angehängte Dateien"
                >
                  {files.map((f, i) => (
                    <motion.li
                      key={`${f.name}-${i}`}
                      layout
                      initial={{ scale: 0.9, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      className="flex items-center gap-2 rounded-xl border border-border bg-surface-2 py-1.5 pr-1.5 pl-2.5 text-xs"
                    >
                      <FileUp className="size-3.5 text-brand-strong" />
                      <span className="max-w-40 truncate font-medium">{f.name}</span>
                      <span className="text-muted-foreground">{formatBytes(f.size)}</span>
                      <button
                        type="button"
                        onClick={() => setFiles((prev) => prev.filter((_, j) => j !== i))}
                        className="grid size-6 place-items-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground"
                        aria-label={`${f.name} entfernen`}
                      >
                        <X className="size-3.5" />
                      </button>
                    </motion.li>
                  ))}
                </motion.ul>
              )}
            </AnimatePresence>

            <div className="flex items-center gap-1 px-2.5 pt-1 pb-2.5 sm:px-3">
              <input
                ref={fileInput}
                type="file"
                multiple
                accept={ACCEPT}
                className="hidden"
                onChange={(e) => {
                  if (e.target.files) addFiles(e.target.files);
                  e.target.value = "";
                }}
              />
              <ToolButton label="Dokument hochladen" onClick={() => fileInput.current?.click()}>
                <Paperclip className="size-[18px]" />
              </ToolButton>
              <ToolButton label={listening ? "Spracheingabe beenden" : "Spracheingabe starten"} onClick={toggleMic} active={listening}>
                <Mic className="size-[18px]" />
                {listening && <span className="absolute inset-0 animate-pulse-ring rounded-xl" />}
              </ToolButton>
              <span className="ml-1 hidden text-xs text-muted-foreground sm:inline">
                {listening ? "Ich höre zu …" : "PDF, Fotos oder Text · max. 20 MB"}
              </span>
              <span className="flex-1" />
              <motion.button
                type="button"
                onClick={() => submit()}
                whileTap={{ scale: 0.92 }}
                aria-label="Anliegen senden"
                disabled={!text.trim() && files.length === 0}
                className={cn(
                  "grid size-11 place-items-center rounded-xl transition-all duration-200 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40 sm:size-10",
                  text.trim() || files.length
                    ? "bg-brand-solid text-white shadow-[0_6px_20px_-6px_rgb(73_107_255/0.7)]"
                    : "bg-surface-3 text-muted-foreground",
                )}
              >
                <ArrowUp className="size-[18px]" />
              </motion.button>
            </div>
          </div>

          <AnimatePresence>
            {dragging && (
              <motion.div
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                className="pointer-events-none absolute inset-0 grid place-items-center rounded-[20px] border-2 border-dashed border-[#8af0ff] bg-[#0b1435]/85 backdrop-blur-sm"
              >
                <span className="flex items-center gap-2 text-sm font-medium">
                  <FileUp className="size-4" /> Datei hier ablegen
                </span>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

        {/* Quick Actions – mobil horizontal scrollbar */}
        <nav aria-label="Schnellaktionen" className="-mx-4 mt-4 sm:mx-0">
          <ul className="no-scrollbar flex snap-x gap-2 overflow-x-auto px-4 pb-1 sm:flex-wrap sm:px-0">
            {QUICK_ACTIONS.map((action, i) => (
              <motion.li
                key={action.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.22 + i * 0.05, duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                className="snap-start"
              >
                <button
                  type="button"
                  onClick={() => {
                    if ("prompt" in action) submit(action.prompt);
                    else if ("href" in action) router.push(action.href);
                    else openNewCase();
                  }}
                  className="flex h-11 items-center gap-2 rounded-full bg-white/[0.08] px-4 text-sm font-medium whitespace-nowrap text-white/90 ring-1 ring-white/15 backdrop-blur transition-all hover:bg-white/[0.14] hover:text-white focus-visible:ring-2 focus-visible:ring-white/60 focus-visible:outline-none active:scale-[0.97] sm:h-10"
                >
                  <action.icon className="size-4 text-[#8af0ff]" />
                  {action.label}
                </button>
              </motion.li>
            ))}
          </ul>
        </nav>
      </div>
    </section>
  );
}

function ToolButton({
  label,
  onClick,
  active,
  children,
}: {
  label: string;
  onClick: () => void;
  active?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-pressed={active}
      title={label}
      className={cn(
        "relative grid size-11 place-items-center rounded-xl text-muted-foreground transition-colors outline-none hover:bg-accent hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/40 sm:size-10",
        active && "bg-brand-soft text-brand-strong",
      )}
    >
      {children}
    </button>
  );
}
