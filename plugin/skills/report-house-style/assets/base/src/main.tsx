import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import "@fontsource-variable/source-serif-4"
import "@fontsource-variable/nunito-sans"
import "./index.css"
import App from "./App"

// A layer with an in-page comment mode (the story report) ships src/comments/dev.ts. In development its anchor
// functions are then reachable as `window.__comments`, for tests. Without that file this does nothing.
if (import.meta.env.DEV) for (const load of Object.values(import.meta.glob("./comments/dev.ts"))) void load()

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
