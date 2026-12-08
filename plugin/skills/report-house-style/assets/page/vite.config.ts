import path from "node:path"
import { defineConfig } from "vite"
import react from "@vitejs/plugin-react"
import tailwindcss from "@tailwindcss/vite"
import { viteSingleFile } from "vite-plugin-singlefile"

// A page builds to one self-contained file: dist/index.html, with the code, the styles, the fonts and the images inside it.
// It opens from a mail, a file share or the AE artifacts platform, without a server and without a network.
export default defineConfig({
  base: "./",
  plugins: [react(), tailwindcss(), viteSingleFile()],
  resolve: { alias: { "@": path.resolve(__dirname, "./src") } },
})
