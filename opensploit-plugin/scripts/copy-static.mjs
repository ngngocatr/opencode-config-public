import { cp, mkdir } from "node:fs/promises"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")
const source = join(root, "src", "agents", "prompts")
const destination = join(root, "dist", "agents", "prompts")

await mkdir(destination, { recursive: true })
await cp(source, destination, { recursive: true })
