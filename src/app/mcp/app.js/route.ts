import { readFile } from "node:fs/promises";
import path from "node:path";

// The MCP Apps client (the App class, with its dependencies), served from
// Martine's origin to the view in Claude: the view's CSP allows this origin.
export const dynamic = "force-static";

const FILE = path.join(process.cwd(), "node_modules/@modelcontextprotocol/ext-apps/dist/src/app-with-deps.js");

export async function GET() {
	return new Response(await readFile(FILE, "utf8"), {
		headers: { "content-type": "text/javascript; charset=utf-8", "access-control-allow-origin": "*", "cache-control": "public, max-age=3600" },
	});
}
