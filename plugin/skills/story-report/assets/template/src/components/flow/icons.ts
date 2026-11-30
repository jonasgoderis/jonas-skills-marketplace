// The icons of the diagrams, bundled with the page. They are the icon files that the draw.io diagrams use.
// Copy them into src/assets/diagram-icons/, in the same sub-folder and with the same file name as in the draw.io library.
// The folder can be empty or missing. A diagram then shows no icon for the files that are not there.
// Vite turns every file into a relative address at build time, so the page loads no icon from the internet.
const files = import.meta.glob("../../assets/diagram-icons/**/*.svg", { eager: true, query: "?url", import: "default" }) as Record<string, string>

const byPath = new Map<string, string>()
for (const [file, url] of Object.entries(files)) byPath.set(file.split("/diagram-icons/")[1], url)

/** The address of the image of an icon node: an icon file, or an image stored in the draw.io file. */
export function iconUrl(node: { icon: string | null; image?: string }): string | undefined {
  return (node.icon ? byPath.get(node.icon) : undefined) ?? node.image
}
