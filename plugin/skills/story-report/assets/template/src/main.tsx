import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import "@fontsource-variable/source-serif-4"
import "@fontsource-variable/nunito-sans"
import "./index.css"
import App from "./App"

// In development the anchor functions of the comment mode are reachable as `window.__comments`, for tests.
if (import.meta.env.DEV) void import("./comments/dev")

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
