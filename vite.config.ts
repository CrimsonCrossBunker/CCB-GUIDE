import { defineConfig } from "vite";
import { svelte } from "@sveltejs/vite-plugin-svelte";
import { svelteTesting } from "@testing-library/svelte/vite";
import { VitePWA } from "vite-plugin-pwa";
import EnvironmentPlugin from "vite-plugin-environment";

// https://vitejs.dev/config/
export default defineConfig({
  base: "/CCB-GUIDE/",
  build: {
    sourcemap: true,
  },
  server: {
    port: 3000,
  },
  plugins: [
    EnvironmentPlugin({
      GITHUB_SHA: null,
      SENTRY_DSN: null,
    }),
    svelte(),
    svelteTesting(),
    VitePWA({
      devOptions: {
        enabled: true,
      },
      includeAssets: ["favicon.png"],
      manifest: {
        short_name: "Cataclysm Guide",
        name: "Cataclysm: Cleanwater Bomb Guide",
        icons: [
          {
            src: "icon-192.png",
            type: "image/png",
            sizes: "192x192",
          },
          {
            src: "icon-512.png",
            type: "image/png",
            sizes: "512x512",
          },
        ],
        start_url: "./",
        theme_color: "#202020",
        background_color: "#1c1c1c",
        display: "standalone",
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,png}"],
        navigateFallback: "index.html",
        runtimeCaching: [
          {
            // latest data and language catalogs update regularly; fall back to cache on slow networks.
            urlPattern:
              /^https:\/\/(?:cdn\.jsdelivr\.net\/gh\/CrimsonCrossBunker\/CCB-GUIDE-DATA@main|raw\.githubusercontent\.com\/CrimsonCrossBunker\/CCB-GUIDE-DATA\/main)\/data\/latest\/(?:all|catalog_items|lang\/[^/]+)\.json$/,
            handler: "NetworkFirst",
            options: {
              cacheName: "ccb-guide-latest-data",
              networkTimeoutSeconds: 4,
            },
          },
          {
            // Versioned data and language catalogs (including pinyin and split packs) are immutable.
            urlPattern:
              /^https:\/\/(?:cdn\.jsdelivr\.net\/gh\/CrimsonCrossBunker\/CCB-GUIDE-DATA@main|raw\.githubusercontent\.com\/CrimsonCrossBunker\/CCB-GUIDE-DATA\/main)\/data\/(?!latest\/)[^/]+\/(?:all|catalog_items|lang\/[^/]+)\.json$/,
            handler: "CacheFirst",
            options: {
              cacheName: "ccb-guide-versioned-data",
            },
          },
          {
            // Use saved translations if possible, update in the background.
            urlPattern: /^https:\/\/cds\.(?:svc|static)\.transifex\.net\//,
            handler: "StaleWhileRevalidate",
          },
        ],
        // Without this, a stale service worker can be alive for a long time,
        // and get out of date with the server.
        skipWaiting: true,
      },
    }),
  ],
});
