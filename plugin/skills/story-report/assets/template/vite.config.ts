import path from "node:path"
import { defineConfig } from "vite"
import react from "@vitejs/plugin-react"
import tailwindcss from "@tailwindcss/vite"
import { comments } from "./vite-plugins/comments"

export default defineConfig({
  // Relative paths: a static hosting platform may serve the build from a sub-path.
  base: "./",
  // The comment server runs only with "npm run dev". It is not part of the build.
  plugins: [react(), tailwindcss(), comments()],
  resolve: { alias: { "@": path.resolve(__dirname, "./src") } },
})
