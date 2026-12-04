// What the prototype shows: the MVP (the methods, edited by their owners; the
// analysts request skills and suggest changes on a step), or the vision
// (studies, corpora and the Explorer, Ask Martine). In the MVP, the
// conversation happens in Claude. Set in Admin, per feature
// or with a preset. Kept in this browser, like the rest of the demo.
export const FEATURES = [
	{ id: "studies", label: "Studies", about: "The study workspace: the studies, their steps, files and team, and New study." },
	{ id: "corpora", label: "Corpora and the Explorer", about: "In each study, its corpora: deposit the exports, follow the processing, open the Explorer.", needs: "studies" },
	{ id: "askMartine", label: "Ask Martine", about: "The assistant, bottom right: it guides on the methods, the documentation and past studies, and with studies on, answers on them too. Always with its sources." },
] as const;

export type FeatureId = (typeof FEATURES)[number]["id"];
export type Features = Record<FeatureId, boolean>;
export type Preset = "mvp" | "vision";

export const PRESETS: Record<Preset, Features> = {
	mvp: { studies: false, corpora: false, askMartine: false },
	vision: { studies: true, corpora: true, askMartine: true },
};

export const PRESET_LABEL: Record<Preset, string> = { mvp: "MVP", vision: "Vision" };

// The features as they apply: the MVP's unless changed, and a feature that
// needs another is off without it.
export function resolveFeatures(set: Partial<Features> | undefined): Features {
	const f = { ...PRESETS.mvp, ...set };
	for (const x of FEATURES) if ("needs" in x && !f[x.needs]) f[x.id] = false;
	return f;
}

export function presetOf(f: Features): Preset | null {
	return (Object.keys(PRESETS) as Preset[]).find((p) => FEATURES.every((x) => PRESETS[p][x.id] === f[x.id])) ?? null;
}
