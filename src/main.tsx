import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import App from "./App"
import "./index.css"
import { startPhotoSyncListener } from "@/lib/photoQueue"
import { registerSW } from "virtual:pwa-register"

// Start background photo sync — retries queued uploads when connectivity returns
startPhotoSyncListener()

// Console branding
if (typeof window !== "undefined") {
  console.log(
    "%c" + [
      "╦╔═ ╦ ╔╦╗ ╔═╗ ╦ ╦ ╔═╗ ╔╗╔",
      "╠╩╗ ║  ║  ║   ╠═╣ ╠═  ║║║",
      "╩ ╩ ╩  ╩  ╚═╝ ╩ ╩ ╚═╝ ╝╚╝",
      "╔╗  ╦ ╔╗╔ ╔╦╗ ╔═╗ ╦═╗",
      "╠╩╗ ║ ║║║  ║║ ╠═  ╠╦╝",
      "╚═╝ ╩ ╝╚╝ ╔╩╝ ╚═╝ ╩╚═",
    ].join("\n"),
    "color: #8B4513; font-family: monospace; font-size: 12px; line-height: 1.4;"
  )
  console.log(
    "%cThe binder is open. Your kitchen runs clean.",
    "color: #C8963E; font-size: 11px; font-family: monospace;"
  )
}

// Register service worker with update prompt
const updateSW = registerSW({
  onNeedRefresh() {
    if (confirm("An update is available. Reload to update?")) {
      updateSW(true)
    }
  },
})

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>
)
