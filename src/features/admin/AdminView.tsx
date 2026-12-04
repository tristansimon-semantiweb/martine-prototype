"use client";

import { TopBand } from "@/shared/components/layout/TopBand";
import { useMartine } from "@/shared/hooks/useMartine";
import { useToast } from "@/shared/components/ui/Toast";
import { FEATURES, PRESETS, PRESET_LABEL, presetOf, type Preset } from "@/shared/lib/features";
import { cn } from "@/shared/lib/cn";

const card = "rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-xs)]";

const ABOUT: Record<Preset, string> = {
	mvp: "The guide: the study types, step by step with their documentation, skills, tools and examples from past studies; the past studies. The owners edit, create and delete the methods; the analysts request a skill or suggest a change on a step. The conversation happens in Claude.",
	vision: "The MVP, plus the studies (steps, files, team), their corpora and the Explorer, and Ask Martine.",
};

// What the prototype shows: the MVP or the vision, with a preset or feature by
// feature. Kept in this browser, with the rest of the demo.
export function AdminView() {
	const { has, setFeature, applyPreset } = useMartine();
	const toast = useToast();
	const preset = presetOf(has);

	return (
		<>
			<TopBand>
				<div className="font-[family-name:var(--font-heading)] text-[23px] font-medium">Admin</div>
				<div className="text-sm text-[var(--color-ink-muted)]">What the prototype shows: the MVP, the vision, or a mix</div>
			</TopBand>
			<div className="mx-auto flex max-w-[1240px] flex-col gap-5 px-6 py-7 [&>*]:max-w-[820px]">
				<section aria-labelledby="presets" className="flex flex-col gap-3">
					<h2 id="presets" className="m-0 font-[family-name:var(--font-body)] text-[17px] font-semibold">
						Show
					</h2>
					<div className="grid gap-3 sm:grid-cols-2">
						{(Object.keys(PRESETS) as Preset[]).map((p) => (
							<button
								key={p}
								onClick={() => {
									applyPreset(p);
									toast(`The prototype now shows the ${PRESET_LABEL[p]}`);
								}}
								aria-pressed={preset === p}
								className={cn(
									`${card} flex flex-col items-start gap-1 px-5 py-4 text-left`,
									preset === p ? "border-[var(--color-accent)] ring-1 ring-[var(--color-accent)]" : "hover:border-[var(--color-border-hover)]",
								)}
							>
								<span className="text-[16px] font-semibold">{PRESET_LABEL[p]}</span>
								<span className="text-sm text-[var(--color-ink-secondary)]">{ABOUT[p]}</span>
							</button>
						))}
					</div>
					{!preset && <p className="m-0 text-sm text-[var(--color-ink-muted)]">Custom: a mix of the two, set below.</p>}
				</section>

				<section aria-labelledby="features" className={`${card} flex flex-col`}>
					<h2 id="features" className="m-0 border-b border-[var(--color-border)] px-5 py-3.5 font-[family-name:var(--font-body)] text-[17px] font-semibold">
						Beyond the MVP
					</h2>
					<ul className="m-0 list-none p-0">
						{FEATURES.map((f) => {
							const blocked = "needs" in f && !has[f.needs];
							return (
								<li key={f.id} className="flex items-start gap-4 border-b border-[var(--color-border)] px-5 py-3.5 last:border-b-0">
									<span className="min-w-0 flex-1">
										<span className="block text-[15px] font-semibold">{f.label}</span>
										<span className="block text-sm text-[var(--color-ink-secondary)]">{f.about}</span>
										{blocked && <span className="block text-[13px] text-[var(--color-ink-muted)]">Needs {FEATURES.find((x) => x.id === f.needs)?.label}.</span>}
									</span>
									<button
										role="switch"
										aria-checked={has[f.id]}
										aria-label={f.label}
										disabled={blocked}
										onClick={() => setFeature(f.id, !has[f.id])}
										className={cn("relative mt-1 h-6 w-11 shrink-0 rounded-full transition-colors disabled:opacity-40", has[f.id] ? "bg-[var(--color-accent)]" : "bg-[var(--color-border-active)]")}
									>
										<span className={cn("absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-[left]", has[f.id] ? "left-[22px]" : "left-0.5")} />
									</button>
								</li>
							);
						})}
					</ul>
				</section>
				<p className="m-0 text-sm text-[var(--color-ink-muted)]">Kept in this browser, with the rest of the demo. In Claude, Martine opens on the MVP unless Claude is asked for the vision.</p>
			</div>
		</>
	);
}
