"use client";

import Link from "next/link";
import { BookOpen, ExternalLink, FolderOpen, Lock, Play, Puzzle, Wrench } from "lucide-react";
import { useHelp } from "@/shared/hooks/useHelp";
import { skillById } from "@/shared/lib/data";
import { toolById } from "@/shared/lib/tools";
import { pastStudies } from "@/shared/lib/guide";
import { methodWalkthroughUrl } from "@/shared/lib/martineContext";
import type { MethodPhaseView } from "./methodModel";

const col = "flex min-w-0 flex-col gap-1.5";
const h = "m-0 flex items-center gap-1.5 font-[family-name:var(--font-body)] text-[12px] font-semibold uppercase tracking-wide text-[var(--color-ink-muted)]";
const monthYear = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString("en-GB", { month: "short", year: "numeric" });

// What the analyst needs at this step, in one place: the documentation its
// tasks call for (best practices, guides), the skills, the tools,
// and what past studies of this type produced at this step. A step with no
// documentation says so: the owner sees where it is missing.
export function StepResources({ methodId, phase }: { methodId: string; phase: MethodPhaseView }) {
	const help = useHelp();
	const docs = [...new Map(phase.tasks.flatMap((t) => help.forTask(methodId, t.key, t.task)).map((d) => [d.id, d])).values()];
	const skills = [...new Set(phase.tasks.flatMap((t) => t.task.skills))];
	const tools = [...new Set(phase.tasks.flatMap((t) => t.task.tool_ids))].filter((t) => t !== "claude");
	const examples = pastStudies.filter((s) => s.method === methodId).flatMap((s) => s.docs.filter((d) => d.phase === phase.id).map((doc) => ({ s, doc })));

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
			<div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
				<div className={col}>
					<h4 className={h}>
						<BookOpen size={13} aria-hidden /> Best practices and docs
					</h4>
					{docs.map((d) => (
						<Link key={d.id} href={`/documentation?doc=${encodeURIComponent(d.id)}`} className="text-sm font-semibold">
							{d.title} <span className="font-normal text-[var(--color-ink-muted)]">{d.kind.toLowerCase()}</span>
						</Link>
					))}
					{docs.length === 0 && <span className="rounded-[var(--radius-sm)] bg-[var(--color-attention-bg)] px-2 py-1 text-[13px] text-[var(--color-attention)]">No documentation for this step yet</span>}
				</div>
				<div className={col}>
					<h4 className={h}>
						<Puzzle size={12} aria-hidden /> Skills
					</h4>
					{skills.map((sk) => (
						<Link key={sk} href={`/skills/${sk}`} className="text-sm font-semibold">
							{skillById(sk)?.label ?? sk}
						</Link>
					))}
					{skills.length === 0 && <span className="text-sm text-[var(--color-ink-muted)]">No skill: by hand</span>}
				</div>
				<div className={col}>
					<h4 className={h}>
						<Wrench size={12} aria-hidden /> Tools
					</h4>
					{tools.map((t) => (
						<Link key={t} href={`/tools/${t}`} className="text-sm font-semibold">
							{toolById(t)?.label ?? t}
						</Link>
					))}
					{tools.length === 0 && <span className="text-sm text-[var(--color-ink-muted)]">No tool named</span>}
				</div>
				<div className={col}>
					<h4 className={h}>
						<FolderOpen size={13} aria-hidden /> From past studies
					</h4>
					{examples.map(({ s, doc }) => (
						<Link key={`${s.id}-${doc.name}`} href={`/past-studies?study=${encodeURIComponent(s.id)}`} className="text-sm" title={doc.kind === "client" ? `${s.client}’s own material: for its studies only` : "Reusable on any study"}>
							<span className="font-semibold">{doc.name}</span>{" "}
							<span className="inline-flex items-center gap-1 text-[var(--color-ink-muted)]">
								{doc.kind === "client" && <Lock size={10} aria-hidden />}
								{s.client}, {monthYear(s.delivered)}
							</span>
						</Link>
					))}
					{examples.length === 0 && <span className="text-sm text-[var(--color-ink-muted)]">Nothing in the repository for this step yet</span>}
				</div>
			</div>
		</section>
	);
}
