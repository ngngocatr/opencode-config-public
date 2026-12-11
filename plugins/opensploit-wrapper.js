import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const pluginDir = dirname(fileURLToPath(import.meta.url));
const moduleURL = pathToFileURL(
  join(pluginDir, "..", "opensploit-plugin", "dist", "index.js")
).href;
const { default: OpenSploitPlugin } = await import(moduleURL);

export default {
  id: "opensploit.core",
  server: OpenSploitPlugin,
};
