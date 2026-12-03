"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { SidebarProvider, useSidebar } from "@/shared/hooks/useSidebar";
import { MartineProvider, useMartine } from "@/shared/hooks/useMartine";
import { ToastProvider } from "@/shared/components/ui/Toast";
import { AskMartineProvider } from "@/features/ask-martine/AskMartineProvider";
import { ChatDrawer } from "@/features/ask-martine/ChatDrawer";
import { Sidebar } from "./Sidebar";
import { AskMartineButton } from "./AskMartineButton";

// Adapted from R&R's AppShell: the sidebar on the left, the page on the right,
// Ask Martine floating on top, What's new in each page's top band. No filters, no banner (the access code is
// checked before any page, in src/proxy.ts): each page draws
// its own top band (TopBand).
export function AppShell({ children }: { children: React.ReactNode }) {
	const pathname = usePathname();
	// The access code page renders on its own, without the app around it.
	if (pathname === "/access") return <>{children}</>;

	return (
		<SidebarProvider>
			<MartineProvider>
				<ToastProvider>
					<AskMartineProvider>
						<ShellBody>{children}</ShellBody>
						<ChatDrawer />
					</AskMartineProvider>
				</ToastProvider>
			</MartineProvider>
		</SidebarProvider>
	);
}

function ShellBody({ children }: { children: React.ReactNode }) {
	const pathname = usePathname();
	const { setMobileOpen } = useSidebar();
	const { applyPreset } = useMartine();

	// Close the mobile menu whenever the route changes.
	useEffect(() => setMobileOpen(false), [pathname, setMobileOpen]);

	// ?show=mvp|vision (Martine opened from Claude): what the prototype shows,
	// applied once, then taken out of the address.
	useEffect(() => {
		const url = new URL(window.location.href);
		const show = url.searchParams.get("show");
		if (show !== "mvp" && show !== "vision") return;
		applyPreset(show);
		url.searchParams.delete("show");
		window.history.replaceState(null, "", url.pathname + url.search);
	}, [applyPreset]);

	return (
		<div className="flex h-screen overflow-hidden bg-[var(--color-canvas)]">
			<Sidebar />
			<main className="min-w-0 flex-1 overflow-y-auto [scrollbar-gutter:stable]">
				<div key={pathname} className="min-h-full pb-32">
					{children}
				</div>
			</main>
			<AskMartineButton />
		</div>
	);
}
