import { NextResponse, type NextRequest } from "next/server";
import { ACCESS_COOKIE, ACCESS_MAX_AGE, accessCode, isValidToken, safeNext } from "@/shared/lib/access";

// Martine framed in Claude (the MCP App view) signs in here: the view passes
// the access token, this sets the access cookie for the frame (partitioned,
// third-party) and goes to the page. ?show=mvp|vision is passed on.
export function GET(request: NextRequest) {
	const params = request.nextUrl.searchParams;
	const token = params.get("t");
	if (accessCode() && !isValidToken(token ?? undefined)) return new NextResponse("Martine: this link is not valid.", { status: 401 });

	const to = new URL(safeNext(params.get("to")), request.url);
	const show = params.get("show");
	if (show === "mvp" || show === "vision") to.searchParams.set("show", show);
	const res = NextResponse.redirect(to);
	if (token) res.cookies.set(ACCESS_COOKIE, token, { httpOnly: true, secure: true, sameSite: "none", partitioned: true, path: "/", maxAge: ACCESS_MAX_AGE });
	return res;
}
