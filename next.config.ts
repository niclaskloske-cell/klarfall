import type { NextConfig } from "next";

/**
 * KLARFALL wird als statisches Bundle exportiert (`out/`).
 * Dasselbe Bundle läuft im Web (beliebiges CDN) und – via Capacitor –
 * als native iOS-/Android-App. Daten & KI laufen über Supabase
 * (Datenbank, Auth, Edge Functions), nicht über einen Next.js-Server.
 *
 * Hinweis: Cache Components / Partial Prefetching sind mit `output: "export"`
 * laut Next.js-Doku nicht kompatibel und daher bewusst deaktiviert.
 */
const nextConfig: NextConfig = {
  output: "export",
  // Erzeugt ordner/index.html – nötig für Datei-basiertes Routing im App-WebView
  trailingSlash: true,
  images: { unoptimized: true },
  devIndicators: false,
  poweredByHeader: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
