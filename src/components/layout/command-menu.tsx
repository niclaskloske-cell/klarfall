"use client";

import { caseHref, contractHref, documentHref } from "@/lib/routes";
import {
  CornerDownLeft,
  FileSignature,
  FileText,
  FolderKanban,
  Gem,
  Moon,
  Plus,
  Search,
  Sparkles,
  Upload,
  type LucideIcon,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { useTheme } from "@/components/theme/theme-provider";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Kbd } from "@/components/ui/kbd";
import { CATEGORY_META, STATUS_META } from "@/config/case-meta";
import { APP_NAV } from "@/config/site";
import { useAppState } from "@/lib/store/store";
import { cn } from "@/lib/utils";
import { useAppUi } from "./app-ui-context";

interface CommandItem {
  id: string;
  group: string;
  label: string;
  hint?: string;
  icon: LucideIcon;
  keywords?: string;
  run: () => void;
}

function normalize(s: string) {
  return s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
}

export function CommandMenu() {
  const { commandOpen, setCommandOpen, openNewCase } = useAppUi();
  const router = useRouter();
  const state = useAppState();
  const { resolvedTheme, setTheme } = useTheme();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const listRef = useRef<HTMLUListElement>(null);
  const listId = useId();

  // ⌘K / Strg+K sowie „G“-Tastenfolgen
  useEffect(() => {
    let gPressed = 0;
    const map: Record<string, string> = { u: "/uebersicht", f: "/faelle", a: "/assistent", d: "/dokumente", v: "/vertraege", e: "/einstellungen" };
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandOpen(!commandOpen);
        return;
      }
      const target = e.target as HTMLElement;
      if (target.closest("input, textarea, select, [contenteditable=true]") || e.metaKey || e.ctrlKey || e.altKey) return;
      const key = e.key.toLowerCase();
      if (key === "g") {
        gPressed = Date.now();
        return;
      }
      if (gPressed && Date.now() - gPressed < 900 && map[key]) {
        gPressed = 0;
        router.push(map[key]);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [commandOpen, setCommandOpen, router]);

  const close = () => {
    setCommandOpen(false);
    setQuery("");
    setActive(0);
  };

  const items = useMemo<CommandItem[]>(() => {
    const go = (href: string) => () => {
      close();
      router.push(href);
    };
    const base: CommandItem[] = [
      { id: "new-case", group: "Aktionen", label: "Neues Anliegen anlegen", icon: Plus, keywords: "fall erstellen neu", run: () => { close(); openNewCase(); } },
      { id: "ask", group: "Aktionen", label: "KI-Assistent fragen", icon: Sparkles, keywords: "chat frage hilfe", run: go("/assistent/") },
      { id: "upload", group: "Aktionen", label: "Dokument hochladen", icon: Upload, keywords: "datei pdf beleg", run: go("/dokumente/?upload=1") },
      {
        id: "theme",
        group: "Aktionen",
        label: resolvedTheme === "dark" ? "Helles Design aktivieren" : "Dunkles Design aktivieren",
        icon: Moon,
        keywords: "theme dark light modus",
        run: () => {
          close();
          setTheme(resolvedTheme === "dark" ? "light" : "dark");
        },
      },
      ...APP_NAV.map((n) => ({ id: `nav-${n.href}`, group: "Navigation", label: n.label, icon: n.icon, hint: n.shortcut, run: go(n.href) })),
      { id: "nav-tarife", group: "Navigation", label: "Tarife", icon: Gem, run: go("/tarife/") },
    ];
    if (!state) return base;
    return [
      ...base,
      ...state.cases.map((c) => ({
        id: c.id,
        group: "Fälle",
        label: c.title,
        hint: STATUS_META[c.status].label,
        icon: CATEGORY_META[c.category].icon ?? FolderKanban,
        keywords: `${c.company} ${CATEGORY_META[c.category].label}`,
        run: go(caseHref(c.id)),
      })),
      ...state.documents.map((d) => ({ id: d.id, group: "Dokumente", label: d.name, icon: FileText, run: go(documentHref(d.id)) })),
      ...state.contracts.map((c) => ({
        id: c.id,
        group: "Verträge",
        label: `${c.provider} · ${c.name}`,
        icon: FileSignature,
        run: go(contractHref(c.id)),
      })),
    ];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, resolvedTheme, router, openNewCase, setTheme]);

  const q = normalize(query.trim());
  const isSecret = q === "42";
  const filtered = q
    ? items.filter((i) => normalize(`${i.label} ${i.keywords ?? ""} ${i.group}`).includes(q))
    : items.filter((i) => i.group === "Aktionen" || i.group === "Navigation");
  const groups = filtered.reduce<Record<string, CommandItem[]>>((acc, item) => {
    (acc[item.group] ??= []).push(item);
    return acc;
  }, {});
  const flat = Object.values(groups).flat();

  useEffect(() => {
    listRef.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(flat.length - 1, a + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(0, a - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      flat[active]?.run();
    }
  };

  let index = -1;
  return (
    <Dialog open={commandOpen} onOpenChange={(o) => (o ? setCommandOpen(true) : close())}>
      <DialogContent showCloseButton={false} className="top-[12vh] max-w-xl translate-y-0 gap-0 overflow-hidden p-0 sm:top-[16vh]">
        <DialogTitle className="sr-only">Suche und Befehle</DialogTitle>
        <DialogDescription className="sr-only">Suche nach Fällen, Dokumenten, Verträgen oder führe eine Aktion aus.</DialogDescription>
        <div className="flex items-center gap-3 border-b border-border px-4">
          <Search className="size-[18px] text-muted-foreground" />
          <input
            autoFocus
            role="combobox"
            aria-expanded="true"
            aria-controls={listId}
            aria-activedescendant={flat[active] ? `${listId}-${active}` : undefined}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
            }}
            onKeyDown={onKeyDown}
            placeholder="Fälle, Dokumente, Verträge oder Aktionen suchen …"
            className="h-14 flex-1 bg-transparent text-[15px] outline-none placeholder:text-muted-foreground"
          />
          <Kbd>Esc</Kbd>
        </div>
        <ul ref={listRef} id={listId} role="listbox" aria-label="Ergebnisse" className="max-h-[min(420px,55vh)] overflow-y-auto p-2">
          {isSecret && (
            <li className="mx-1 mb-2 rounded-xl border border-dashed border-brand/40 bg-brand-soft/50 px-3.5 py-3 text-sm">
              <span className="font-medium">42.</span>{" "}
              <span className="text-muted-foreground">
                Die Antwort auf alles – nur leider nicht auf deine Kündigungsfrist. Dafür gibt es ja uns.
              </span>
            </li>
          )}
          {flat.length === 0 && !isSecret && (
            <li className="px-3 py-10 text-center text-sm text-muted-foreground">Keine Treffer für „{query}“.</li>
          )}
          {Object.entries(groups).map(([group, list]) => (
            <li key={group} role="presentation" className="mb-1">
              <p className="px-2.5 pt-2 pb-1.5 text-[11px] font-semibold tracking-[0.1em] text-muted-foreground uppercase">{group}</p>
              <ul role="presentation">
                {list.map((item) => {
                  index++;
                  const i = index;
                  const selected = i === active;
                  return (
                    <li
                      key={item.id}
                      id={`${listId}-${i}`}
                      role="option"
                      aria-selected={selected}
                      data-index={i}
                      onMouseMove={() => setActive(i)}
                      onClick={item.run}
                      className={cn(
                        "flex cursor-pointer items-center gap-3 rounded-xl px-2.5 py-2.5 text-sm",
                        selected ? "bg-accent text-foreground" : "text-foreground/90",
                      )}
                    >
                      <span className={cn("grid size-8 place-items-center rounded-lg border border-border bg-card", selected && "border-brand/30 text-brand-strong")}>
                        <item.icon className="size-4" />
                      </span>
                      <span className="flex-1 truncate">{item.label}</span>
                      {item.hint && <span className="text-xs text-muted-foreground">{item.hint}</span>}
                      {selected && <CornerDownLeft className="size-3.5 text-muted-foreground" />}
                    </li>
                  );
                })}
              </ul>
            </li>
          ))}
        </ul>
        <div className="flex items-center gap-4 border-t border-border bg-surface-2/50 px-4 py-2.5 text-[11px] text-muted-foreground">
          <span className="flex items-center gap-1">
            <Kbd>↑</Kbd>
            <Kbd>↓</Kbd> navigieren
          </span>
          <span className="flex items-center gap-1">
            <Kbd>↵</Kbd> öffnen
          </span>
          <span className="ml-auto hidden sm:inline">
            Tipp: <Kbd>G</Kbd> dann <Kbd>F</Kbd> öffnet „Meine Fälle“
          </span>
        </div>
      </DialogContent>
    </Dialog>
  );
}
