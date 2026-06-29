import fs from "fs"
import path from "path"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig, loadEnv, type Plugin } from "vite"
import { VitePWA } from "vite-plugin-pwa"

function firebaseMessagingSW(): Plugin {
  let env: Record<string, string> = {}

  function buildSWContent() {
    return `/* eslint-disable no-undef */
importScripts("https://www.gstatic.com/firebasejs/11.10.0/firebase-app-compat.js")
importScripts("https://www.gstatic.com/firebasejs/11.10.0/firebase-messaging-compat.js")

firebase.initializeApp({
  apiKey: "${env.VITE_FIREBASE_API_KEY || ""}",
  authDomain: "${env.VITE_FIREBASE_AUTH_DOMAIN || ""}",
  projectId: "${env.VITE_FIREBASE_PROJECT_ID || ""}",
  storageBucket: "${env.VITE_FIREBASE_STORAGE_BUCKET || ""}",
  messagingSenderId: "${env.VITE_FIREBASE_MESSAGING_SENDER_ID || ""}",
  appId: "${env.VITE_FIREBASE_APP_ID || ""}",
})

const messaging = firebase.messaging()

messaging.onBackgroundMessage((payload) => {
  const title = payload.notification?.title || "KitchenBinder"
  const options = {
    body: payload.notification?.body || "",
    icon: "/icon-192.png",
    badge: "/icon-192.png",
    data: payload.data,
  }
  self.registration.showNotification(title, options)
})

self.addEventListener("notificationclick", (event) => {
  event.notification.close()
  event.waitUntil(clients.openWindow("/shift"))
})
`
  }

  return {
    name: "firebase-messaging-sw",
    config(_, { mode }) {
      env = loadEnv(mode, process.cwd(), "VITE_")
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (req.url === "/firebase-messaging-sw.js") {
          res.setHeader("Content-Type", "application/javascript")
          res.end(buildSWContent())
          return
        }
        next()
      })
    },
    writeBundle({ dir }) {
      if (dir) {
        fs.writeFileSync(path.join(dir, "firebase-messaging-sw.js"), buildSWContent())
      }
    },
  }
}

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    firebaseMessagingSW(),
    VitePWA({
      registerType: "prompt",
      workbox: {
        globPatterns: ["**/*.{js,css,html,ico,png,svg,woff2}"],
        globIgnores: ["**/firebase-messaging-sw.js"],
        navigateFallback: "index.html",
        navigateFallbackDenylist: [/^\/__/],
      },
      manifest: {
        name: "KitchenBinder",
        short_name: "KitchenBinder",
        description: "Kitchen compliance made simple",
        theme_color: "#8B4513",
        background_color: "#FAF6F0",
        display: "standalone",
        start_url: "/",
        icons: [
          { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
        ],
      },
    }),
  ],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
})
