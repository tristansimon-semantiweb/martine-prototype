"use client";

import Link from "next/link";
import { BookOpen, ChevronRight, ExternalLink, Play, Puzzle, Wrench } from "lucide-react";
import { useHelp } from "@/shared/hooks/useHelp";
import { skillById } from "@/shared/lib/data";
import { toolById } from "@/shared/lib/tools";
import { methodWalkthroughUrl } from "@/shared/lib/martineContext";
import type { MethodPhaseView } from "./methodModel";

const col = "flex min-w-0 flex-col gap-1.5";
const h = "m-0 flex items-center gap-1.5 font-[family-name:var(--font-body)] text-[12px] font-semibold uppercase tracking-wide text-[var(--color-ink-muted)]";

// What the analyst needs at this step, in one place: the documentation its
// tasks call for (best practices, guides), its skills and its tools, each a
// link to open. A step with no documentation says so: the owner sees where it
// is missing.
export function StepResources({ methodId, phase }: { methodId: string; phase: MethodPhaseView }) {
	const help = useHelp();
	const docs = [...new Map(phase.tasks.flatMap((t) => help.forTask(methodId, t.key, t.task)).map((d) => [d.id, d])).values()];
	const skills = [...new Set(phase.tasks.flatMap((t) => t.task.skills))];
	const tools = [...new Set(phase.tasks.flatMap((t) => t.task.tool_ids))].filter((t) => t !== "claude");

	return (
		<section aria-labelledby="needs-h" className="flex flex-col gap-3 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] px-6 py-5 shadow-[var(--shadow-xs)]">
			<div className="flex flex-wrap items-center gap-3">
				<h3 id="needs-h" className="m-0 flex-1 font-[family-name:var(--font-body)] text-lg font-semibold">
					What you need at this step
				</h3>
				<a
					href={methodWalkthroughUrl(methodId, phase)}
					target="_blank"
					rel="noopener noreferrer"
					className="inline-flex items-center gap-1.5 rounded-[var(--radius)] bg-[var(--color-accent)] px-3.5 py-2 text-sm font-semibold text-white no-underline hover:opacity-90"
				>
					<Play size={12} aria-hidden className="fill-current" /> Walk me through in Claude <ExternalLink size={12} aria-hidden />
				</a>
			</div>
			<div className="grid gap-5 md:grid-cols-3">
				<div className={col}>
					<h4 className={h}>Best practices and docs</h4>
					{docs.map((d) => (
						<Item key={d.id} href={`/documentation?doc=${encodeURIComponent(d.id)}`} icon={<BookOpen size={14} aria-hidden />} label={d.title} meta={d.url ? d.kind : `${d.kind}, no link yet`} />
					))}
					{docs.length === 0 && <span className="rounded-[var(--radius-sm)] bg-[var(--color-attention-bg)] px-2 py-1 text-[13px] text-[var(--color-attention)]">No documentation for this step yet</span>}
				</div>
				<div className={col}>
					<h4 className={h}>Skills</h4>
					{skills.map((sk) => (
						<Item key={sk} href={`/skills/${sk}`} icon={<Puzzle size={14} aria-hidden />} label={skillById(sk)?.label ?? sk} meta="Runs in Claude" />
					))}
					{skills.length === 0 && <span className="text-sm text-[var(--color-ink-muted)]">No skill: by hand</span>}
				</div>
				<div className={col}>
					<h4 className={h}>Tools</h4>
					{tools.map((t) => (
						<Item key={t} href={`/tools/${t}`} icon={<Wrench size={14} aria-hidden />} label={toolById(t)?.label ?? t} meta={toolById(t)?.kind} />
					))}
					{tools.length === 0 && <span className="text-sm text-[var(--color-ink-muted)]">No tool named</span>}
				</div>
			</div>
		</section>
	);
}

// One resource: a row that reads as a link (icon, name in the accent colour,
// what it is, an arrow), lit on hover.
function Item({ href, icon, label, meta }: { href: string; icon: React.ReactNode; label: string; meta?: string }) {
	return (
		<Link
			href={href}
			className="group flex items-center gap-2.5 rounded-[var(--radius)] border border-[var(--color-border)] px-3 py-2 text-[var(--color-ink)] no-underline transition-colors hover:border-[var(--color-accent)] hover:bg-[var(--color-accent-dim)]"
		>
			<span className="shrink-0 text-[var(--color-accent)]">{icon}</span>
			<span className="min-w-0 flex-1">
				<span className="line-clamp-2 block text-sm font-semibold leading-snug text-[var(--color-accent)]">{label}</span>
				{meta && <span className="block truncate text-[12px] text-[var(--color-ink-muted)]">{meta}</span>}
			</span>
			<ChevronRight size={14} aria-hidden className="shrink-0 text-[var(--color-ink-muted)] transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--color-accent)]" />
		</Link>
	);
}
