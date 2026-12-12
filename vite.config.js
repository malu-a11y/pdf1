import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

const basePath = process.env.GITHUB_ACTIONS === "true" ? "/pdf1/" : "/";

export default defineConfig({
  base: basePath,
  plugins: [
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["icons/*.svg"],
      manifest: {
        name: "PaperView — オフラインPDFビューアー",
        short_name: "PaperView",
        description: "端末内のPDFをオフラインで読めるPDFビューアー",
        lang: "ja",
        start_url: basePath,
        scope: basePath,
        display: "standalone",
        orientation: "portrait",
        theme_color: "#f6f7fb",
        background_color: "#f6f7fb",
        icons: [
          {
            src: `${basePath}icons/app-icon-192.png`,
            sizes: "192x192",
            type: "image/png",
            purpose: "any"
          },
          {
            src: `${basePath}icons/app-icon-512.png`,
            sizes: "512x512",
            type: "image/png",
            purpose: "any"
          },
          {
            src: `${basePath}icons/app-icon.svg`,
            sizes: "any",
            type: "image/svg+xml",
            purpose: "any"
          },
          {
            src: `${basePath}icons/app-icon-maskable.svg`,
            sizes: "any",
            type: "image/svg+xml",
            purpose: "maskable"
          }
        ]
      },
      workbox: {
        globPatterns: ["**/*.{html,js,mjs,css,png,svg,webmanifest}"],
        maximumFileSizeToCacheInBytes: 15 * 1024 * 1024
      }
    })
  ]
});
