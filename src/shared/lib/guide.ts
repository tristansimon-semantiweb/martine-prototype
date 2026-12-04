// The guide: from what the analyst is starting (a sentence, a brief), the
// study type and its method, the past studies to look at, and what each step
// needs (how to do it, documentation, skills, tools, examples). Ask Martine
// and Start a study both answer from here. All rule-based in the prototype; in
// the product, Claude reads the same through the Martine connector.
import pastRaw from "../../../data/past-studies.json";
import { methodFile, methodsIndex, phaseId, skillById, studyPhases } from "./data";
import { helpFor, type HelpDoc } from "./help";
import type { AskScript, MethodIndexEntry, MethodPhase } from "./types";

export interface PastDoc {
	name: string;
	type: string;
	phase: string;
	kind: "method" | "client";
}
export interface PastStudy {
	id: string;
	title: string;
	client: string;
	brand: string;
	method: string;
	delivered: string;
	markets: string[];
	lead: string;
	docs: PastDoc[];
}

export const pastSource = pastRaw.source;
export const pastStudies = pastRaw.studies as PastStudy[];

const fold = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

// Words that name a study type, beyond its own name (English and French).
const SYNONYMS: Record<string, string[]> = {
	trend_report: ["trend", "trends", "tendance", "tendances", "trend watch"],
	brand_audit: ["brand audit", "audit de marque", "brand perception", "perception de marque"],
	category_audit: ["category audit", "audit de categorie", "white space"],
	ingredients_tracker: ["ingredient", "ingredients", "ingredient tracker"],
	ratings_reviews: ["ratings", "reviews", "avis", "r&r"],
	influence_report: ["influence", "influencer", "influenceur", "kol"],
	recurring_report_a: ["monthly", "mensuel", "recurring", "monitoring"],
	persona: ["persona", "personas"],
	archetype: ["archetype", "archetypes"],
	newsletter: ["newsletter"],
};

export function readType(text: string): MethodIndexEntry | null {
	const t = fold(text);
	let best: { m: MethodIndexEntry; len: number } | null = null;
	for (const m of methodsIndex) {
		for (const w of [fold(m.name), ...(SYNONYMS[m.id] ?? [])]) {
			if (t.includes(w) && (!best || w.length > best.len)) best = { m, len: w.length };
		}
	}
	return best?.m ?? null;
}

const CLIENTS = [...new Set(pastStudies.flatMap((s) => [s.client, s.brand]))];
export function readClient(text: string): string | null {
	const t = fold(text);
	const hit = CLIENTS.filter((c) => t.includes(fold(c))).sort((a, b) => b.length - a.length)[0];
	if (!hit) return null;
	return pastStudies.find((s) => s.client === hit || s.brand === hit)?.client ?? null;
}

export interface Similar {
	study: PastStudy;
	why: string;
	sameClient: boolean;
}

// Same client and type first, then the same client, then the same type for
// another client: from those, only the method documents, never the client's.
export function similarStudies(type: string | null, client: string | null, n = 3): Similar[] {
	return pastStudies
		.map((s) => {
			const sameClient = Boolean(client && s.client === client);
			const sameType = Boolean(type && s.method === type);
			const score = (sameClient ? 2 : 0) + (sameType ? 1.5 : 0);
			const why = sameClient && sameType ? "same client, same study type" : sameClient ? "same client" : "same study type, another client";
			return { study: s, why, sameClient, score };
		})
		.filter((x) => x.score > 0)
		.sort((a, b) => b.score - a.score || b.study.delivered.localeCompare(a.study.delivered))
		.slice(0, n)
		.map(({ study, why, sameClient }) => ({ study, why, sameClient }));
}

// What a step needs: the documentation its tasks call for, its skills and
// tools, and what past studies of the same type produced at that step.
export interface StepResources {
	docs: HelpDoc[];
	skills: string[];
	tools: string[];
	examples: { study: PastStudy; doc: PastDoc }[];
}

export function stepResources(methodId: string, phase: MethodPhase, client: string | null = null): StepResources {
	const id = phaseId(phase);
	const docs = new Map<string, HelpDoc>();
	phase.tasks.forEach((t) => helpFor(t).forEach((d) => docs.set(d.id, d)));
	return {
		docs: [...docs.values()],
		skills: [...new Set(phase.tasks.flatMap((t) => t.skills))],
		tools: [...new Set(phase.tasks.flatMap((t) => t.tool_ids))].filter((t) => t !== "claude"),
		examples: pastStudies
			.filter((s) => s.method === methodId)
			.flatMap((s) => s.docs.filter((d) => d.phase === id && (d.kind === "method" || s.client === client)).map((doc) => ({ study: s, doc }))),
	};
}

// A step named in a question ("the Talkwalker queries step"): the phase of
// the study type (or of any) whose name shares the most words with it.
export function readStep(text: string, type: MethodIndexEntry | null): { method: MethodIndexEntry; phase: MethodPhase } | null {
	const words = fold(text)
		.split(/[^a-z0-9&]+/)
		.filter((w) => w.length > 3);
	let best: { method: MethodIndexEntry; phase: MethodPhase; hits: number } | null = null;
	for (const m of type ? [type] : methodsIndex) {
		for (const p of methodFile(m.id)?.phases ?? []) {
			const name = fold(`${p.name} ${p.tasks.map((t) => t.task).join(" ")}`);
			const hits = words.filter((w) => name.includes(w)).length;
			if (hits > 0 && (!best || hits > best.hits)) best = { method: m, phase: p, hits };
		}
	}
	return best && { method: best.method, phase: best.phase };
}

const methodHref = (m: string, phase?: string) => `/study-types/${m}/method${phase ? `?phase=${encodeURIComponent(phase)}` : ""}`;
const pastHref = (id: string) => `/past-studies?study=${encodeURIComponent(id)}`;
const docHref = (d: HelpDoc) => `/documentation?doc=${encodeURIComponent(d.id)}`;
const monthYear = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString("en-GB", { month: "long", year: "numeric" });

// ── Answers (Ask Martine) ──

const STARTING = /\b(start|starting|begin|new study|kick.?off|resources?|ressources?|commence|demarre|lance|nouvelle etude|what should i use|quoi utiliser)\b/;
const STEP = /\b(step|phase|best practices?|bonnes? pratiques?|how (do|to)|comment|doc(umentation)?|guide)\b/;
const PAST = /\b(past|previous|similar|already|before|deja|precedent|similaire|etudes? passees?)\b/;

export function guideAnswer(question: string): AskScript | null {
	const q = fold(question);
	const type = readType(question);
	const client = readClient(question);
	// A question about a step ("best practices for the … step") is about that
	// step, even when the step's name sounds like a start ("Kick-off").
	if (STEP.test(q) && (!STARTING.test(q) || /\b(step|phase|best practices?|bonnes? pratiques?)\b/.test(q))) {
		const step = readStep(question, type);
		if (step) return stepAnswer(question, step.method, step.phase, client);
	}
	if (PAST.test(q) && !STARTING.test(q) && (client || type)) return pastAnswer(question, type, client);
	if (type || client || STARTING.test(q)) return startAnswer(question, type, client);
	return null;
}

function startAnswer(question: string, type: MethodIndexEntry | null, client: string | null): AskScript {
	const similar = similarStudies(type?.id ?? null, client);
	const sources: AskScript["sources"] = [];
	const parts: string[] = [];
	if (type) {
		const phases = studyPhases(type.id);
		parts.push(`**How to run it.** It reads as a **${type.name.toLowerCase()}**: its method has ${phases.length} steps${type.owner ? `, owned by ${type.owner}` : ""}.`);
		sources.push({ label: `${type.name}: the method`, href: methodHref(type.id) });
		const first = phases[0];
		if (first) {
			const r = stepResources(type.id, first, client);
			const what = [r.docs.length && `${r.docs.length} guide${r.docs.length > 1 ? "s" : ""}`, r.skills.length && `${r.skills.length} skill${r.skills.length > 1 ? "s" : ""}`, r.examples.length && `${r.examples.length} example${r.examples.length > 1 ? "s" : ""} from past studies`].filter(Boolean).join(", ");
			parts.push(`**Where to start.** Step ${first.phase}, ${first.name}${what ? `: ${what}` : ""}.`);
			sources.push({ label: `Step ${first.phase}: ${first.name}`, href: methodHref(type.id, phaseId(first)) });
		}
	} else {
		parts.push("I could not tell which study type this is. Name it (a trend report, a brand audit, a monthly report…), or pick one in Study types.");
		sources.push({ label: "Study types", href: "/study-types" });
	}
	if (similar.length) {
		parts.push(`**Past studies to look at.**\n${similar.map((s) => `- ${s.study.title}, ${s.study.client}, ${monthYear(s.study.delivered)} (${s.why}${s.sameClient ? "" : ": its method documents only"})`).join("\n")}`);
		similar.forEach((s) => sources.push({ label: s.study.title, href: pastHref(s.study.id) }));
	} else if (client || type) {
		parts.push("No past study in the repository for this client or this type yet.");
	}
	return { id: `guide-start-${Date.now()}`, scope: "all", question, keywords: [], answer: parts.join("\n\n"), sources };
}

function stepAnswer(question: string, method: MethodIndexEntry, phase: MethodPhase, client: string | null): AskScript {
	const r = stepResources(method.id, phase, client);
	const parts = [`**Step ${phase.phase}, ${phase.name}** (${method.name.toLowerCase()}).`];
	if (r.docs.length) parts.push(`**Documentation.**\n${r.docs.map((d) => `- ${d.title} (${d.kind.toLowerCase()})${d.about ? `: ${d.about}` : ""}`).join("\n")}`);
	else parts.push("**Documentation.** None for this step yet: ask the method owner, or suggest one from the step.");
	if (r.skills.length) parts.push(`**Skills to run it in Claude.** ${r.skills.map((s) => skillById(s)?.label ?? s).join(", ")}.`);
	if (r.examples.length) parts.push(`**Examples from past studies.**\n${r.examples.map((e) => `- ${e.doc.name}, from ${e.study.title} (${monthYear(e.study.delivered)})`).join("\n")}`);
	const sources: AskScript["sources"] = [{ label: `The step in the method`, href: methodHref(method.id, phaseId(phase)) }];
	r.docs.slice(0, 3).forEach((d) => sources.push({ label: d.title, href: docHref(d) }));
	[...new Set(r.examples.map((e) => e.study))].slice(0, 2).forEach((s) => sources.push({ label: s.title, href: pastHref(s.id) }));
	return { id: `guide-step-${Date.now()}`, scope: "all", question, keywords: [], answer: parts.join("\n\n"), sources };
}

function pastAnswer(question: string, type: MethodIndexEntry | null, client: string | null): AskScript {
	const list = pastStudies.filter((s) => (!client || s.client === client) && (!type || s.method === type.id)).sort((a, b) => b.delivered.localeCompare(a.delivered));
	const parts = list.length
		? [`${list.length} past ${list.length > 1 ? "studies" : "study"}${client ? ` for ${client}` : ""}${type ? `, ${type.name.toLowerCase()}` : ""}:`, list.map((s) => `- ${s.title}, ${monthYear(s.delivered)}, ${s.markets.join(", ")}`).join("\n")]
		: ["None in the repository yet."];
	return {
		id: `guide-past-${Date.now()}`,
		scope: "all",
		question,
		keywords: [],
		answer: parts.join("\n\n"),
		sources: [...list.slice(0, 3).map((s) => ({ label: s.title, href: pastHref(s.id) })), { label: "All past studies", href: "/past-studies" }],
	};
}

// The questions Ask Martine suggests in the MVP.
export const GUIDE_QUESTIONS = [
	"I’m starting a trend report for Maison Arlette: what should I use?",
	"Best practices for the Talkwalker queries step?",
	"Which past studies did we run for Lumen Café?",
];

