import Link from "next/link";
import { FooterSecret } from "@/components/easter-eggs/footer-secret";

export function AppFooter() {
  return (
    <footer className="mt-16 flex flex-col gap-2 border-t border-border/70 pt-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
      <p>
        KLARFALL ersetzt keine Rechtsberatung. Mit Sorgfalt gestaltet in Deutschland
        <FooterSecret />
      </p>
      <nav aria-label="Rechtliches" className="flex gap-4">
        <Link href="/hilfe/" className="hover:text-foreground">
          Hilfe
        </Link>
        <Link href="/datenschutz/" className="hover:text-foreground">
          Datenschutz
        </Link>
        <Link href="/impressum/" className="hover:text-foreground">
          Impressum
        </Link>
      </nav>
    </footer>
  );
}
