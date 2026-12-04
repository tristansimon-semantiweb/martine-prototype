"use client";

import Link from "next/link";
import { BookOpen, ExternalLink, Play, Puzzle, Wrench } from "lucide-react";
import { useHelp } from "@/shared/hooks/useHelp";
import { skillById } from "@/shared/lib/data";
import { toolById } from "@/shared/lib/tools";
import { methodWalkthroughUrl } from "@/shared/lib/martineContext";
import type { MethodPhaseView } from "./methodModel";

const chip =
	"inline-flex items-center gap-1 rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 py-1 text-[12px] font-semibold text-[var(--color-accent)] no-underline hover:border-[var(--color-accent)] hover:bg-[var(--color-accent-dim)]";

// What the analyst needs at this step, in a few lines: its guides, skills and
// tools, each a chip to open, and Walk me through in Claude. Kept short so the
// tasks stay in view; each task shows its own on its row.
export function StepResources({ methodId, phase }: { methodId: string; phase: MethodPhaseView }) {
	const help = useHelp();
	const docs = [...new Map(phase.tasks.flatMap((t) => help.forTask(methodId, t.key, t.task)).map((d) => [d.id, d])).values()];
	const skills = [...new Set(phase.tasks.flatMap((t) => t.task.skills))];
	const tools = [...new Set(phase.tasks.flatMap((t) => t.task.tool_ids))].filter((t) => t !== "claude");
	const rows = [
		{
			label: "Guides",
			empty: <span className="rounded-[var(--radius-sm)] bg-[var(--color-attention-bg)] px-2 py-0.5 text-[12px] text-[var(--color-attention)]">No documentation for this step yet</span>,
			items: docs.map((d) => (
				<Link key={d.id} href={`/documentation?doc=${encodeURIComponent(d.id)}`} className={chip} title={d.about}>
					<BookOpen size={11} aria-hidden /> {d.title}
					{!d.url && <span className="font-normal text-[var(--color-ink-muted)]">(no link yet)</span>}
				</Link>
			)),
		},
		{
			label: "Skills",
			empty: <span className="text-[12px] text-[var(--color-ink-muted)]">None: by hand</span>,
			items: skills.map((sk) => (
				<Link key={sk} href={`/skills/${sk}`} className={chip}>
					<Puzzle size={11} aria-hidden /> {skillById(sk)?.label ?? sk}
				</Link>
			)),
		},
		{
			label: "Tools",
			empty: <span className="text-[12px] text-[var(--color-ink-muted)]">None named</span>,
			items: tools.map((t) => (
				<Link key={t} href={`/tools/${t}`} className={chip}>
					<Wrench size={11} aria-hidden /> {toolById(t)?.label ?? t}
				</Link>
			)),
		},
	];

	return (
		<section aria-labelledby="needs-h" className="flex flex-col gap-2.5 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] px-6 py-4 shadow-[var(--shadow-xs)]">
			<div className="flex flex-wrap items-center gap-3">
				<h3 id="needs-h" className="m-0 flex-1 font-[family-name:var(--font-body)] text-[15px] font-semibold">
					What you need at this step
				</h3>
				<a
					href={methodWalkthroughUrl(methodId, phase)}
					target="_blank"
					rel="noopener noreferrer"
					className="inline-flex items-center gap-1.5 rounded-[var(--radius)] bg-[var(--color-accent)] px-3 py-1.5 text-[13px] font-semibold text-white no-underline hover:opacity-90"
				>
					<Play size={11} aria-hidden className="fill-current" /> Walk me through in Claude <ExternalLink size={11} aria-hidden />
				</a>
			</div>
			<dl className="m-0 flex flex-col gap-1.5">
				{rows.map((r) => (
					<div key={r.label} className="flex items-start gap-3">
						<dt className="w-[56px] shrink-0 pt-1 text-[12px] font-semibold text-[var(--color-ink-muted)]">{r.label}</dt>
						<dd className="m-0 flex min-w-0 flex-1 flex-wrap gap-1.5">{r.items.length ? r.items : r.empty}</dd>
					</div>
				))}
			</dl>
		</section>
	);
}
