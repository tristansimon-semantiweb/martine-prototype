"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { askScripts } from "@/shared/lib/data";
import { useMartine } from "@/shared/hooks/useMartine";
import type { AskScript } from "@/shared/lib/types";
import { GUIDE_QUESTIONS, guideAnswer } from "@/shared/lib/guide";

// Ported from R&R's ChatDrawerProvider and useAskAi, reduced to what Martine
// needs: one drawer, one conversation per scope, scripted answers only (no
// model call). The scope is the study in view, or all studies elsewhere.

export interface Turn {
	id: string;
	question: string;
	script: AskScript | null;
	thinking: boolean;
}

// "/studies/TR-2611-01/steps" → "TR-2611-01"; anything else → null (all studies).
export function studyFromPath(pathname: string): string | null {
	const m = pathname.match(/^\/studies\/([^/]+)/);
	return m && m[1] !== "new" ? decodeURIComponent(m[1]) : null;
}

function matchScript(question: string, study: string | null): AskScript | null {
	const q = question.toLowerCase();
	const pool = askScripts.filter((s) => (study ? s.scope === "study" && s.study === study : s.scope === "all"));
	let best: { script: AskScript; hits: number } | null = null;
	for (const s of pool) {
		const hits = s.keywords.filter((k) => q.includes(k.toLowerCase())).length;
		if (hits > 0 && (!best || hits > best.hits)) best = { script: s, hits };
	}
	return best?.script ?? null;
}

// Without studies (the MVP), the guide's questions; with them, the scripted
// ones of the study in view, or across studies, then the guide's.
export function suggestionsFor(study: string | null, withStudies = true): AskScript[] {
	const guide = GUIDE_QUESTIONS.map((question, i) => ({ id: `guide-${i}`, scope: "all" as const, question, keywords: [], answer: "", sources: [] }));
	if (!withStudies) return guide;
	const scripted = askScripts.filter((s) => (study ? s.scope === "study" && s.study === study : s.scope === "all"));
	return study ? scripted : [...scripted, ...guide];
}

function useAskMartineState() {
	const pathname = usePathname();
	const { has } = useMartine();
	const withStudies = has.studies;
	const scope = withStudies ? studyFromPath(pathname) : null;
	const key = scope ?? "all";
	const [open, setOpen] = useState(false);
	const [threads, setThreads] = useState<Record<string, Turn[]>>({});

	const turns = threads[key] ?? [];
	// The full page passes its scope explicitly (/ask?study=…); the drawer uses
	// the study in view.
	const turnsFor = useCallback((study: string | null) => threads[study ?? "all"] ?? [], [threads]);

	const ask = useCallback(
		(question: string, study: string | null = scope) => {
			const q = question.trim();
			if (!q) return;
			const k = study ?? "all";
			const id = crypto.randomUUID();
			setThreads((t) => ({ ...t, [k]: [...(t[k] ?? []), { id, question: q, script: null, thinking: true }] }));
			// A short pause so the answer doesn't flash in (as in R&R).
			window.setTimeout(() => {
				// The scripted answers on studies first (with studies on), else the guide.
				const script = (withStudies ? matchScript(q, study) : null) ?? guideAnswer(q);
				setThreads((t) => ({
					...t,
					[k]: (t[k] ?? []).map((x) => (x.id === id ? { ...x, script, thinking: false } : x)),
				}));
			}, 550);
		},
		[scope, withStudies],
	);

	const newConversation = useCallback((study: string | null = scope) => setThreads((t) => ({ ...t, [study ?? "all"]: [] })), [scope]);
	const openChat = useCallback(() => setOpen(true), []);
	const closeChat = useCallback(() => setOpen(false), []);

	// ⌘K / Ctrl+K opens Ask Martine from anywhere, as Ask AI in R&R (when it
	// is part of what the prototype shows).
	const enabled = has.askMartine;
	useEffect(() => {
		if (!enabled) return;
		const onKey = (e: KeyboardEvent) => {
			if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
				e.preventDefault();
				setOpen((v) => !v);
			}
		};
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	}, [enabled]);

	const suggestions = useCallback((study: string | null) => suggestionsFor(study, withStudies), [withStudies]);
	return { open, openChat, closeChat, scope, turns, turnsFor, ask, newConversation, suggestions, withStudies };
}

type Value = ReturnType<typeof useAskMartineState>;
const Ctx = createContext<Value | null>(null);

export function AskMartineProvider({ children }: { children: React.ReactNode }) {
	const value = useAskMartineState();
	return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAskMartine(): Value {
	const ctx = useContext(Ctx);
	if (!ctx) throw new Error("useAskMartine must be used within AskMartineProvider");
	return ctx;
}
