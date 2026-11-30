// A check after the build: the output for the client must hold no trace of the comment feature.
// The comment mode, its server address and its data are for development only.
import fs from "node:fs"
import path from "node:path"

const dist = path.resolve(process.argv[2] ?? "dist")
const forbidden = ["__comments", "x-comments", "comment mode", "comments/open", "needs-input"]
const problems = []

function walk(folder) {
  for (const entry of fs.readdirSync(folder, { withFileTypes: true })) {
    const file = path.join(folder, entry.name)
    if (entry.isDirectory()) walk(file)
    else if (/\.(js|css|html|json|txt|map)$/.test(entry.name)) {
      const text = fs.readFileSync(file, "utf8").toLowerCase()
      for (const word of forbidden) if (text.includes(word)) problems.push(`${path.relative(dist, file)} contains "${word}"`)
    }
  }
}

if (!fs.existsSync(dist)) {
  console.error(`check-dist: the folder ${dist} does not exist.`)
  process.exit(1)
}
walk(dist)
if (fs.existsSync(path.join(dist, "comments"))) problems.push(`the folder "comments" is in the build`)

if (problems.length > 0) {
  console.error("check-dist: the build for the client holds comment code or comment data:")
  for (const problem of problems) console.error("  - " + problem)
  process.exit(1)
}
console.log("check-dist: no comment code and no comment data in the build.")
