"use client";

import { ImageIcon } from "lucide-react";
import { useStoredFile } from "@/lib/file-store";
import { cn } from "@/lib/utils";
import type { DocumentItem } from "@/types/domain";

function extension(doc: DocumentItem) {
  const ext = doc.name.split(".").pop()?.toUpperCase();
  return ext && ext.length <= 4 ? ext : "DATEI";
}

/** Papierartige Mini-Vorschau – wirkt hochwertiger als ein generisches Datei-Icon. */
export function DocThumb({ doc, className, compact }: { doc: DocumentItem; className?: string; compact?: boolean }) {
  const isImage = doc.mimeType.startsWith("image/");
  const file = useStoredFile(isImage && !doc.demo ? doc.id : undefined);
  return (
    <div
      aria-hidden
      className={cn(
        "relative aspect-[3/4] w-full overflow-hidden rounded-xl border border-border bg-white shadow-sm dark:bg-[#e9edf6]",
        className,
      )}
    >
      {isImage && file.status === "ready" ? (
        // eslint-disable-next-line @next/next/no-img-element -- lokale Object-URL
        <img src={file.url} alt="" className="absolute inset-0 size-full object-cover" />
      ) : isImage ? (
        <div className="absolute inset-0 grid place-items-center bg-gradient-to-br from-slate-700 via-slate-800 to-slate-950">
          <div className="absolute inset-x-3 top-1/4 bottom-1/4 rounded-sm bg-black ring-2 ring-slate-600" />
          <ImageIcon className="relative size-5 text-slate-400" />
        </div>
      ) : (
        <div className="absolute inset-0 flex flex-col gap-[5%] p-[11%]">
          <div className="flex items-center justify-between">
            <span className="h-[7%] min-h-1.5 w-2/5 rounded-[2px] bg-[#14213d]" />
          </div>
          {doc.preview && !compact ? (
            <>
              <span className="truncate text-[7px] leading-none font-semibold text-[#14213d]/80">{doc.preview.title}</span>
              {doc.preview.lines.slice(0, 3).map((l, i) => (
                <span key={i} className="flex justify-between gap-1">
                  <span className="h-1 w-3/5 rounded-full bg-slate-300" />
                  <span className="h-1 w-1/5 rounded-full bg-slate-400" />
                </span>
              ))}
              <span className="mt-auto flex items-center justify-between border-t border-slate-300 pt-[6%]">
                <span className="h-1 w-1/4 rounded-full bg-slate-400" />
                <span className="text-[7px] leading-none font-semibold text-[#14213d]">{doc.preview.total}</span>
              </span>
            </>
          ) : (
            <>
              {[90, 75, 82, 60, 70].map((w, i) => (
                <span key={i} className="h-1 rounded-full bg-slate-300" style={{ width: `${w}%` }} />
              ))}
              <span className="mt-auto h-1 w-1/3 rounded-full bg-slate-400" />
            </>
          )}
        </div>
      )}
      <span className="absolute top-1.5 right-1.5 rounded-[5px] bg-[#14213d] px-1 py-0.5 text-[8px] font-bold tracking-wide text-white">
        {extension(doc)}
      </span>
    </div>
  );
}
