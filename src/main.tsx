import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import App from "./App"
import "./index.css"
import { startPhotoSyncListener } from "@/lib/photoQueue"

// Start background photo sync — retries queued uploads when connectivity returns
startPhotoSyncListener()

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>
)
