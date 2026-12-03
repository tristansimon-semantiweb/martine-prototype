import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { accessCode, accessToken, isValidCode } from "@/shared/lib/access";
import { martineServer } from "@/features/mcp/server";

// The Martine MCP server, for Claude (Settings, Connectors, Add custom
// connector): https://<martine>/mcp?key=<access code>. Stateless: one server
// per request, JSON responses. With no access code set (local development),
// it stays open.
export const dynamic = "force-dynamic";

function authorized(req: Request): boolean {
	if (!accessCode()) return process.env.NODE_ENV === "development";
	const url = new URL(req.url);
	const bearer = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
	return isValidCode(url.searchParams.get("key") ?? bearer ?? "");
}

// Where Martine is reached from outside: MARTINE_PUBLIC_URL, else the host the
// request came to.
function publicOrigin(req: Request): string {
	if (process.env.MARTINE_PUBLIC_URL) return process.env.MARTINE_PUBLIC_URL.replace(/\/$/, "");
	const url = new URL(req.url);
	const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? url.host;
	const proto = req.headers.get("x-forwarded-proto") ?? url.protocol.replace(":", "");
	return `${proto}://${host}`;
}

async function handle(req: Request): Promise<Response> {
	if (!authorized(req)) return new Response("Martine: a valid key is needed (?key=<access code>).", { status: 401 });
	const code = accessCode();
	const server = martineServer(publicOrigin(req), code ? accessToken(code) : null);
	const transport = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
	await server.connect(transport);
	return transport.handleRequest(req);
}

export { handle as GET, handle as POST, handle as DELETE };
