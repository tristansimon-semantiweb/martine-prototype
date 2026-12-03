// Martine in Claude, as an MCP App: an MCP server whose tools show the app
// inside the conversation. The tool result says which page; the view (a small
// HTML page, ui://martine/app.html) frames Martine on that page, signed in
// through /embed. The contract, product-level: docs/MCP-APP.md.
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { methodsIndex } from "@/shared/lib/data";
import { viewHtml } from "./view";

export const VIEW_URI = "ui://martine/app.html";
// As @modelcontextprotocol/ext-apps/server sets them (its helpers are typed
// for the SDK v2; this server runs on the v1 McpServer).
const RESOURCE_MIME_TYPE = "text/html;profile=mcp-app";

const PAGES = "/study-types (the study types), /study-types/<id> (one, its overview), /study-types/<id>/method (its phases and tasks), /tools, /skills, /documentation, /whats-new, /admin";

export function martineServer(origin: string, token: string | null): McpServer {
	const server = new McpServer({ name: "Martine", version: "1.0.0" });
	// The view, on the tool: the current key and the earlier one, for older hosts.
	const toolMeta = { ui: { resourceUri: VIEW_URI }, "ui/resourceUri": VIEW_URI };
	const show = z.enum(["mvp", "vision"]).optional().describe("What the prototype shows: the MVP (default: the methods) or the vision (studies, corpora, Explorer). Only when the user asks for the vision.");

	server.registerTool(
		"open_martine",
		{
			title: "Open Martine",
			description: `Show Martine, Semantiweb's analyst workspace (prototype), inside the conversation. Pages: ${PAGES}. With no page, the study types.`,
			inputSchema: { page: z.string().optional().describe(`A path in Martine. ${PAGES}.`), show },
			_meta: toolMeta,
		},
		async ({ page, show }) => {
			const path = page && page.startsWith("/") && !page.startsWith("//") ? page : "/study-types";
			return {
				content: [{ type: "text", text: `Martine is open on ${path}${show === "vision" ? ", showing the vision" : ""}.` }],
				structuredContent: { page: path, show: show ?? null },
			};
		},
	);

	const ids = methodsIndex.map((m) => m.id) as [string, ...string[]];
	server.registerTool(
		"show_study_type",
		{
			title: "Show a study type",
			description: "Show a study type's method in Martine: its phases, and for each its tasks, tools, skills and documentation. Use list_study_types for the ids.",
			inputSchema: { id: z.enum(ids).describe("The study type's id, e.g. trend_report"), show },
			_meta: toolMeta,
		},
		async ({ id, show }) => {
			const m = methodsIndex.find((x) => x.id === id);
			return {
				content: [{ type: "text", text: `${m?.name ?? id}: its method is open in Martine.` }],
				structuredContent: { page: `/study-types/${id}/method`, show: show ?? null },
			};
		},
	);

	server.registerTool(
		"list_study_types",
		{
			title: "List the study types",
			description: "The study types in Martine, with their id, family, owner, version and size. Read only, no view.",
			inputSchema: {},
		},
		async () => ({
			content: [
				{
					type: "text",
					text: methodsIndex
						.map((m) => `${m.id}: ${m.name} (${m.family}), owner ${m.owner ?? "to name"}, ${m.version ? `v${m.version}, ${m.phases} phases, ${m.tasks} tasks, ${m.skills} skills` : "method to document"}`)
						.join("\n"),
				},
			],
		}),
	);

	// The view may frame Martine and load the MCP Apps client from Martine's
	// own origin, nothing else.
	const meta = { ui: { csp: { frameDomains: [origin], resourceDomains: [origin] }, prefersBorder: false } };
	server.registerResource("Martine", VIEW_URI, { description: "Martine, framed in the conversation", mimeType: RESOURCE_MIME_TYPE, _meta: meta }, async () => ({
		contents: [{ uri: VIEW_URI, mimeType: RESOURCE_MIME_TYPE, text: viewHtml(origin, token), _meta: meta }],
	}));

	return server;
}
