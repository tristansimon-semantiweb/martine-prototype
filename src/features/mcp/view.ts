// The MCP App view: a thin bar (Martine, the page, Full screen, Open in a new
// tab) over Martine itself in a frame. The frame signs in through /embed with
// the token, then shows the page the tool result names. The MCP Apps client
// (App) comes from Martine's origin, /mcp/app.js.
export function viewHtml(origin: string, token: string | null): string {
	const config = JSON.stringify({ origin, token });
	return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Martine</title>
<style>
	html, body { margin: 0; background: #faf8f4; font-family: system-ui, sans-serif; color: #1f1d1a; }
	.bar { display: flex; align-items: center; gap: 8px; height: 36px; padding: 0 10px; font-size: 13px; background: #fff; border-bottom: 1px solid #e7e2d9; }
	.bar b { color: #4b3b8f; }
	.bar span { color: #8a857c; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
	.bar button { border: 1px solid #d9d3c7; background: #fff; border-radius: 6px; padding: 3px 9px; font: inherit; font-weight: 600; cursor: pointer; }
	.bar button:first-of-type { margin-left: auto; }
	iframe { display: block; width: 100%; height: 720px; border: 0; }
	body.fullscreen iframe { height: calc(100vh - 37px); }
</style>
</head>
<body>
<div class="bar"><b>Martine</b><span id="where"></span><button id="fs" type="button">Full screen</button><button id="tab" type="button">Open in a new tab</button></div>
<iframe id="frame" title="Martine" allow="clipboard-write"></iframe>
<script type="module">
	import { App } from "${origin}/mcp/app.js";
	const { origin, token } = ${config};
	const frame = document.getElementById("frame");
	const where = document.getElementById("where");
	let page = null;
	const open = (path, show) => {
		page = path;
		where.textContent = path;
		const q = new URLSearchParams({ to: path });
		if (token) q.set("t", token);
		if (show) q.set("show", show);
		frame.src = origin + "/embed?" + q;
	};
	const app = new App({ name: "Martine", version: "1.0.0" }, { availableDisplayModes: ["inline", "fullscreen"] }, { autoResize: true });
	app.ontoolresult = (result) => {
		const s = result.structuredContent || {};
		open(s.page || "/study-types", s.show);
	};
	await app.connect();
	// No result yet (a host that renders the view first): the study types.
	setTimeout(() => { if (!page) open("/study-types"); }, 1500);
	document.getElementById("fs").onclick = async () => {
		const next = document.body.classList.contains("fullscreen") ? "inline" : "fullscreen";
		const { mode } = await app.requestDisplayMode({ mode: next });
		document.body.classList.toggle("fullscreen", mode === "fullscreen");
		document.getElementById("fs").textContent = mode === "fullscreen" ? "Exit full screen" : "Full screen";
	};
	document.getElementById("tab").onclick = () => app.openLink({ url: origin + (page || "/study-types") });
</script>
</body>
</html>`;
}
