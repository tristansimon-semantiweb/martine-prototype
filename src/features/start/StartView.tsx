"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, FolderOpen, Lock, MessageCircle, Play, Wrench } from "lucide-react";
import { TopBand } from "@/shared/components/layout/TopBand";
import { FamilyPill } from "@/shared/components/ui/Family";
import { useAskMartine } from "@/features/ask-martine/AskMartineProvider";
import { methodsIndex, phaseId, skillById, studyPhases } from "@/shared/lib/data";
import { toolById } from "@/shared/lib/tools";
import { readClient, readType, similarStudies, stepResources } from "@/shared/lib/guide";
import { plural } from "@/shared/lib/format";

const card = "rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-xs)]";
const h2 = "m-0 flex items-center gap-2 font-[family-name:var(--font-body)] text-[13px] font-semibold uppercase tracking-wide text-[var(--color-ink-muted)]";
const monthYear = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString("en-GB", { month: "long", year: "numeric" });

const EXAMPLES = ["A trend report on hair skinification for Maison Arlette, France and UK", "A brand audit for Lumen Café against its competitors", "An ingredients tracker, wave 3"];

// Home of the MVP: the analyst says what they are starting; Martine answers
// with how to run it (the method), where to start (the first step and its
// resources) and the past studies to look at. Ask Martine takes it from there.
export function StartView() {
	const [text, setText] = useState("");
	const [asked, setAsked] = useState("");
	const { ask, openChat } = useAskMartine();

	return (
		<>
			<TopBand>
				<div className="font-[family-name:var(--font-heading)] text-[23px] font-medium">Start a study</div>
				<div className="text-sm text-[var(--color-ink-muted)]">How to run it, where to start, and what was done before</div>
			</TopBand>
			<div className="mx-auto flex max-w-[1240px] flex-col gap-5 px-6 py-7 [&>*]:max-w-[920px]">
				<form
					onSubmit={(e) => {
						e.preventDefault();
						if (text.trim()) setAsked(text.trim());
					}}
					className={`${card} flex flex-col gap-3 px-6 py-5`}
				>
					<label htmlFor="start" className="font-[family-name:var(--font-heading)] text-[24px] font-medium leading-tight">
						What study are you starting?
					</label>
					<textarea
						id="start"
						rows={2}
						value={text}
						onChange={(e) => setText(e.target.value)}
						onKeyDown={(e) => {
							if (e.key === "Enter" && !e.shiftKey) {
								e.preventDefault();
								if (text.trim()) setAsked(text.trim());
							}
						}}
						placeholder="The study type, the client or brand, the theme… or paste the brief"
						className="rr-input resize-y text-[15px]"
					/>
					<div className="flex flex-wrap items-center gap-2">
						{EXAMPLES.map((x) => (
							<button
								key={x}
								type="button"
								onClick={() => {
									setText(x);
									setAsked(x);
								}}
								className="rounded-[var(--radius-xl)] border border-[var(--color-border)] px-3 py-1 text-[13px] text-[var(--color-ink-secondary)] hover:border-[var(--color-accent)] hover:text-[var(--color-accent)]"
							>
								{x}
							</button>
						))}
						<button type="submit" disabled={!text.trim()} className="ml-auto rounded-[var(--radius)] bg-[var(--color-accent)] px-4 py-2 text-sm font-semibold text-white disabled:opacity-40">
							Guide me
						</button>
					</div>
				</form>

				{asked ? (
					<Answer
						key={asked}
						text={asked}
						onAsk={() => {
							ask(asked, null);
							openChat();
						}}
					/>
				) : (
					<Popular />
				)}
			</div>
		</>
	);
}

function Answer({ text, onAsk }: { text: string; onAsk: () => void }) {
	const type = readType(text);
	const client = readClient(text);
	const similar = similarStudies(type?.id ?? null, client);
	const phases = type ? studyPhases(type.id) : [];
	const first = phases[0];
	const res = type && first ? stepResources(type.id, first, client) : null;

	return (
		<div className="flex flex-col gap-4">
			<section aria-labelledby="how" className={`${card} flex flex-col gap-2 px-6 py-5`}>
				<h2 id="how" className={h2}>
					<BookOpen size={14} aria-hidden /> How to run it
				</h2>
				{type ? (
					<div className="flex flex-wrap items-center gap-x-4 gap-y-2">
						<span className="min-w-0 flex-1">
							<span className="flex flex-wrap items-center gap-2 text-[20px] font-semibold">
								{type.name} <FamilyPill family={type.family} />
							</span>
							<span className="block text-sm text-[var(--color-ink-secondary)]">
								{type.version ? `Method v${type.version}, ${plural(phases.length, "step")}` : "Method to document"}
								{type.owner && `, owned by ${type.owner}`}
								{client && `. For ${client}.`}
							</span>
						</span>
						<Link href={`/study-types/${type.id}/method`} className="inline-flex items-center gap-1.5 rounded-[var(--radius)] bg-[var(--color-accent)] px-4 py-2 text-sm font-semibold text-white no-underline hover:opacity-90">
							Open the guide <ArrowRight size={14} aria-hidden />
						</Link>
					</div>
				) : (
					<p className="m-0 text-[15px] text-[var(--color-ink-secondary)]">
						I could not tell the study type. Name it (a trend report, a brand audit, a monthly report…), or <Link href="/study-types">pick one in Study types</Link>.
					</p>
				)}
			</section>

			{type && first && res && (
				<section aria-labelledby="where" className={`${card} flex flex-col gap-3 px-6 py-5`}>
					<h2 id="where" className={h2}>
						<Play size={13} aria-hidden /> Where to start
					</h2>
					<div className="flex flex-wrap items-baseline gap-x-3">
						<span className="text-[17px] font-semibold">
							Step {first.phase}, {first.name}
						</span>
						<span className="text-sm text-[var(--color-ink-muted)]">{plural(first.tasks.length, "task")}</span>
						<Link href={`/study-types/${type.id}/method?phase=${encodeURIComponent(phaseId(first))}`} className="ml-auto text-sm font-semibold">
							Open the step
						</Link>
					</div>
					<ul className="m-0 flex list-none flex-col gap-1 p-0 text-sm">
						{res.docs.map((d) => (
							<li key={d.id} className="flex items-center gap-2">
								<BookOpen size={13} aria-hidden className="text-[var(--color-accent)]" />
								<Link href={`/documentation?doc=${encodeURIComponent(d.id)}`}>{d.title}</Link>
								<span className="text-[var(--color-ink-muted)]">{d.kind}</span>
							</li>
						))}
						{res.skills.map((s) => (
							<li key={s} className="flex items-center gap-2">
								<Play size={12} aria-hidden className="fill-current text-[var(--color-accent)]" />
								<Link href={`/skills/${s}`}>{skillById(s)?.label ?? s}</Link>
								<span className="text-[var(--color-ink-muted)]">skill, runs in Claude</span>
							</li>
						))}
						{res.tools.map((t) => (
							<li key={t} className="flex items-center gap-2">
								<Wrench size={12} aria-hidden className="text-[var(--color-ink-muted)]" />
								<Link href={`/tools/${t}`}>{toolById(t)?.label ?? t}</Link>
							</li>
						))}
						{res.docs.length + res.skills.length + res.tools.length === 0 && <li className="text-[var(--color-ink-muted)]">No documentation, skill or tool linked to this step yet.</li>}
					</ul>
				</section>
			)}

			<section aria-labelledby="past" className={`${card} flex flex-col gap-2 px-6 py-5`}>
				<h2 id="past" className={h2}>
					<FolderOpen size={14} aria-hidden /> Past studies to look at
				</h2>
				{similar.length ? (
					<ul className="m-0 flex list-none flex-col p-0">
						{similar.map((s) => (
							<li key={s.study.id} className="border-t border-[var(--color-border)] first:border-t-0">
								<Link href={`/past-studies?study=${encodeURIComponent(s.study.id)}`} className="-mx-2 flex flex-wrap items-center gap-x-3 gap-y-0.5 rounded-[var(--radius-sm)] px-2 py-2.5 text-[var(--color-ink)] no-underline hover:bg-[var(--color-hover)]">
									<span className="font-semibold">{s.study.title}</span>
									<span className="text-sm text-[var(--color-ink-muted)]">
										{s.study.client}, {monthYear(s.study.delivered)}
									</span>
									<span className="ml-auto inline-flex items-center gap-1 text-[13px] text-[var(--color-ink-secondary)]">
										{!s.sameClient && <Lock size={11} aria-hidden />}
										{s.why}
										{!s.sameClient && ": method documents only"}
									</span>
								</Link>
							</li>
						))}
					</ul>
				) : (
					<p className="m-0 text-sm text-[var(--color-ink-muted)]">No past study in the repository for this client or this study type yet.</p>
				)}
			</section>

			<button onClick={onAsk} className="inline-flex items-center gap-1.5 self-start text-sm font-semibold text-[var(--color-accent)]">
				<MessageCircle size={14} aria-hidden /> Ask Martine more about it
			</button>
		</div>
	);
}

// Before a question: the study types most run, to go straight to a guide.
function Popular() {
	const list = methodsIndex.filter((m) => m.status === "published").slice(0, 6);
	return (
		<section aria-labelledby="popular" className="flex flex-col gap-2">
			<h2 id="popular" className={h2}>
				Or go straight to a guide
			</h2>
			<div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
				{list.map((m) => (
					<Link key={m.id} href={`/study-types/${m.id}/method`} className={`${card} flex flex-col gap-1 px-4 py-3 text-[var(--color-ink)] no-underline hover:border-[var(--color-border-hover)]`}>
						<span className="flex items-center gap-2 font-semibold">
							{m.name} <FamilyPill family={m.family} />
						</span>
						<span className="text-[13px] text-[var(--color-ink-muted)]">
							{plural(m.phases ?? 0, "step")}, {plural(m.skills ?? 0, "skill")}
						</span>
					</Link>
				))}
			</div>
		</section>
	);
}
