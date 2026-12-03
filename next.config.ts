import type { NextConfig } from "next";

const nextConfig: NextConfig = {
	// /mcp/app.js serves the MCP Apps client from node_modules: keep the file in
	// the deployed output.
	outputFileTracingIncludes: {
		"/mcp/app.js": ["./node_modules/@modelcontextprotocol/ext-apps/dist/src/app-with-deps.js"],
	},
};

export default nextConfig;
