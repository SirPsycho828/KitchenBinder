import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import App from "./App"
import "./index.css"
import { startPhotoSyncListener } from "@/lib/photoQueue"
import { registerSW } from "virtual:pwa-register"

// Start background photo sync — retries queued uploads when connectivity returns
startPhotoSyncListener()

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
