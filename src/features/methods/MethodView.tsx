"use client";

import { useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { useMartine } from "@/shared/hooks/useMartine";
import { useToast } from "@/shared/components/ui/Toast";
import { Sheet } from "@/shared/components/ui/Sheet";
import { AddRow, CanDo, RemoveButton, RenameButton, RenameField } from "@/shared/components/ui/Editing";
import { methodEntry, skillById } from "@/shared/lib/data";
import { costedDays, plural } from "@/shared/lib/format";
import { useHelp } from "@/shared/hooks/useHelp";
import { cn } from "@/shared/lib/cn";
import { ArrowLeft, ArrowRight, BookOpen, ChevronRight, Play, Wrench } from "lucide-react";
import Link from "next/link";
import { toolById } from "@/shared/lib/tools";
import { methodTaskClaudeUrl } from "@/shared/lib/martineContext";
import { taskMeta } from "@/features/phase/PhaseParts";
import { methodPhases, removedPhases, type MethodPhaseView } from "./methodModel";
import { EditableTask, PhaseSuggestions, nextVersion } from "./MethodTask";
import { CatalogDrawer, type Tab } from "./CatalogDrawer";
import { StepResources } from "./StepResources";

const card = "rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-xs)]";
const prop = "text-[11px] font-semibold uppercase tracking-wide text-[var(--color-ink-muted)]";

// A study type's method, laid out like a study's Steps: the phases in a column
// on the left, the open phase on the rest of the page with its tasks as rows;
// a task's detail opens beside it (in edit mode for the method owner), with the
// catalog over it to add a skill, a tool or a document. The URL holds the open
// phase (?phase=), task (&task=) and catalog (&add=&tab=).
export function MethodView({ id }: { id: string }) {
	const { suggestions, drafts, role, addMethodPhase, renameMethodPhase, removeMethodPhase, restoreMethodPhase, setLastStep } = useMartine();
	const toast = useToast();
	const pathname = usePathname();
	const params = useSearchParams();
	const m = methodEntry(id);

	const draft = drafts[id];
	const phases = methodPhases(id, draft, suggestions);
	const isOwner = role === "method_owner";
	// The owner opens on a phase with a suggestion to review; anyone else, at the start.
	const open = phases.find((p) => p.id === params.get("phase")) ?? (isOwner ? phases.find((p) => p.suggestions.length) : undefined) ?? phases[0];
	const taskKey = params.get("task");
	const addKey = params.get("add");
	const tabParam = params.get("tab");
	const tab: Tab = tabParam === "Tools" || tabParam === "Documents" ? tabParam : "Skills";
	// Native History API: no server round trip (see StepsView).
	const go = (q: Record<string, string | null>) => {
		const next = new URLSearchParams();
		for (const [k, v] of Object.entries(q)) if (v) next.set(k, v);
		window.history.replaceState(null, "", next.size ? `${pathname}?${next}` : pathname);
	};
	// The phase opened by default goes into the address, so it stays open when
	// what chose it changes (a suggestion accepted).
	const openId = open?.id;
	const pinned = params.get("phase");
	useEffect(() => {
		if (!pinned && openId) window.history.replaceState(null, "", `${window.location.pathname}?phase=${encodeURIComponent(openId)}`);
	}, [pinned, openId]);
	// The last step opened, for Resume in the sidebar.
	useEffect(() => {
		if (openId) setLastStep(id, openId);
	}, [id, openId, setLastStep]);

	if (!m) return null;
	if (!open) {
		return (
			<div className="mx-auto max-w-[1240px] [&>*]:max-w-[820px] px-6 py-8">
				<div className={`${card} flex flex-col gap-3 border-dashed px-6 py-6 text-[var(--color-ink-secondary)]`}>
					<p className="m-0">This method is not written yet. Its phases and tasks show here once it is.</p>
					{isOwner && <AddRow label="Add the first phase" placeholder="Name of the phase, e.g. Kick-off" onAdd={(v) => addMethodPhase(id, m.version, v)} />}
				</div>
			</div>
		);
	}

	const removed = removedPhases(id, draft);
	return (
		<div className="mx-auto grid max-w-[1240px] items-start gap-7 px-6 py-7 lg:grid-cols-[260px_minmax(0,1fr)]">
			<nav aria-label="Phases of the method" className={`${card} flex flex-col gap-2 p-2.5 lg:sticky lg:top-6`}>
				<div className="px-2 pt-1">
					<div className="text-sm font-semibold">Phases</div>
					<div className="text-[13px] text-[var(--color-ink-muted)]">{plural(phases.length, "phase")}</div>
				</div>
				<ol aria-label="Phases" className="m-0 flex list-none flex-col gap-0.5 p-0">
					{phases.map((p) => (
						<PhaseItem
							key={p.id}
							phase={p}
							active={p.id === open.id}
							canEdit={isOwner}
							onOpen={() => go({ phase: p.id })}
							onRename={(name) => renameMethodPhase(id, m.version, p.id, name)}
							onRemove={() => {
								const added = removeMethodPhase(id, m.version, p.id);
								toast("Phase removed in the draft", { label: "Undo", onClick: () => restoreMethodPhase(id, m.version, p.id, added) });
							}}
						/>
					))}
				</ol>
				{isOwner && <AddRow label="Add a phase" placeholder="Name of the phase" onAdd={(v) => addMethodPhase(id, m.version, v)} />}
				{removed.length > 0 && (
					<div className="flex flex-col gap-1 px-2 pb-1 text-[13px] text-[var(--color-ink-muted)]">
						Removed in the draft:
						{removed.map((r) => (
							<span key={r.id} className="flex items-center gap-1.5">
								<span className="min-w-0 flex-1 truncate line-through">{r.label}</span>
								{isOwner && (
									<button onClick={() => restoreMethodPhase(id, m.version, r.id)} className="font-semibold text-[var(--color-accent)] hover:underline">
										Restore
									</button>
								)}
							</span>
						))}
					</div>
				)}
			</nav>

			<MethodPhasePage
				key={open.id}
				methodId={id}
				phase={open}
				isOwner={isOwner}
				onOpenTask={(k) => go({ phase: open.id, task: k })}
				// Previous and next: the steps every study runs, optional ones aside.
				position={{
					total: phases.filter((p) => !p.optional).length,
					prev: phases.slice(0, phases.indexOf(open)).filter((p) => !p.optional).pop(),
					next: phases.slice(phases.indexOf(open) + 1).find((p) => !p.optional),
				}}
				onGo={(p) => {
					go({ phase: p });
					window.scrollTo({ top: 0 });
					document.querySelector("main")?.scrollTo({ top: 0 });
				}}
			/>

			<Sheet
				open={Boolean(taskKey && open.tasks.some((t) => t.key === taskKey))}
				onClose={() => go({ phase: open.id })}
				width={600}
				level={1}
				label="Task"
				header={
					(() => {
						const v = open.tasks.find((t) => t.key === taskKey);
						return v ? (
							<>
								<div className="text-sm text-[var(--color-ink-muted)]">
									Task {v.key}
									{taskMeta(v.task) && `, ${taskMeta(v.task)}`}
								</div>
								<h2 className="mt-0.5 font-[family-name:var(--font-heading)] text-[26px] font-medium leading-tight">{v.task.task}</h2>
							</>
						) : null;
					})()
				}
			>
				{(() => {
					const v = open.tasks.find((t) => t.key === taskKey);
					return v ? <EditableTask key={v.key} methodId={id} view={v} isOwner={isOwner} onAdd={(t) => go({ phase: open.id, task: v.key, add: v.key, tab: t })} /> : null;
				})()}
			</Sheet>
			<CatalogDrawer key={`${addKey}-${tab}`} methodId={id} phase={open} taskKey={addKey} initialTab={tab} level={2} onClose={() => go({ phase: open.id, task: taskKey })} />
		</div>
	);
}

// A phase in the column: its number and name; new in the draft or waiting
// suggestions show beside it. The owner renames or removes it on hover.
function PhaseItem({
	phase: p,
	active,
	canEdit,
	onOpen,
	onRename,
	onRemove,
}: {
	phase: MethodPhaseView;
	active: boolean;
	canEdit: boolean;
	onOpen: () => void;
	onRename: (name: string) => void;
	onRemove: () => void;
}) {
	const [renaming, setRenaming] = useState(false);
	if (renaming) {
		return (
			<li className="px-1 py-0.5">
				<RenameField value={p.name} label={`New name for the phase “${p.name}”`} onSave={onRename} onDone={() => setRenaming(false)} />
			</li>
		);
	}
	return (
		<li className={cn("group flex items-center rounded-[var(--radius-sm)]", active ? "bg-[var(--color-accent-dim)]" : "hover:bg-[var(--color-hover)]")}>
			<button
				onClick={onOpen}
				aria-current={active ? "step" : undefined}
				className={cn("flex min-w-0 flex-1 items-start gap-2 px-2 py-1.5 text-left text-sm", active && "font-semibold text-[var(--color-accent)]")}
			>
				<span aria-hidden className="mt-px flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border border-[var(--color-border-active)] text-[10px] text-[var(--color-ink-muted)]">
					{p.isNew ? "+" : p.id.replace(/bis$/, "b")}
				</span>
				<span className="min-w-0 flex-1 leading-snug">
					{p.name}
					{p.optional && <span className="ml-1.5 text-[11px] font-normal text-[var(--color-ink-muted)]">optional</span>}
				</span>
				{canEdit && p.suggestions.length > 0 && (
					<span aria-hidden title={plural(p.suggestions.length, "suggestion")} className="mt-px rounded-[var(--radius-xl)] bg-[var(--color-accent)] px-1.5 text-[10px] font-bold text-white">
						{p.suggestions.length}
					</span>
				)}
			</button>
			{canEdit && (
				<span className="flex w-0 shrink-0 overflow-hidden focus-within:w-auto group-hover:w-auto">
					<RenameButton label={`Rename the phase “${p.name}”`} onClick={() => setRenaming(true)} className="h-6 w-6" />
					<RemoveButton label={`Remove the phase “${p.name}”`} onClick={onRemove} />
				</span>
			)}
		</li>
	);
}

// The open phase, as a study's phase page: its header with its properties and
// Save to draft (owner), the suggestions waiting on it, then its tasks as rows.
// The step's number as the method writes it ("2 bis"), not its id ("2bis").
const num = (p: MethodPhaseView) => p.label.split(". ")[0];

function MethodPhasePage({
	methodId,
	phase,
	isOwner,
	onOpenTask,
	position,
	onGo,
}: {
	methodId: string;
	phase: MethodPhaseView;
	isOwner: boolean;
	onOpenTask: (key: string) => void;
	position?: { total: number; prev?: MethodPhaseView; next?: MethodPhaseView };
	onGo: (phase: string) => void;
}) {
	const { drafts, saveDraft, addMethodTask } = useMartine();
	const docsFor = useHelp().forTask;
	const toast = useToast();
	const m = methodEntry(methodId);
	const draft = drafts[methodId];
	const draftVersion = draft?.version ?? nextVersion(m?.version ?? null);

	// What the step delivers and when it is done: from its tasks (outputs and
	// checks; in the steps format, what each step is for and its points of attention).
	const delivers = [...new Set(phase.tasks.map((t) => t.task.output || t.task.what || "").filter(Boolean))];
	const doneWhen = [...new Set(phase.tasks.flatMap((t) => (t.task.check ? [t.task.check] : (t.task.watch_out ?? "").split("\n"))).map((x) => x.trim()).filter(Boolean))];
	const list = (items: string[], more: string) => (
		<ul className="m-0 flex list-none flex-col gap-1 p-0">
			{items.slice(0, 4).map((x) => (
				<li key={x} className="flex gap-2 text-[15px] leading-snug">
					<span aria-hidden className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--color-accent)]" />
					{x}
				</li>
			))}
			{items.length > 4 && <li className="text-sm text-[var(--color-ink-muted)]">and {items.length - 4} more {more}</li>}
		</ul>
	);

	return (
		<article aria-labelledby="phase-title" className="flex min-w-0 flex-col gap-4">
			<section aria-label="This step" className={`${card} flex flex-col gap-4 px-6 py-5`}>
				<header className="flex flex-wrap items-start gap-x-4 gap-y-3">
					<div className="min-w-0 flex-1">
						<div className="text-sm text-[var(--color-ink-muted)]">
							Step {num(phase)}
							{position && ` of ${position.total}`}
							{phase.days && `, planned ${costedDays(phase.days)}`}
						</div>
						<h2 id="phase-title" className="m-0 mt-0.5 font-[family-name:var(--font-heading)] text-[28px] font-medium leading-tight">
							{phase.name}
						</h2>
					</div>
					{isOwner && (
						<button
							onClick={() => {
								saveDraft(methodId, m?.version ?? null);
								toast(`Saved to draft v${draftVersion}`);
							}}
							className="rounded-[var(--radius)] bg-[var(--color-accent)] px-4 py-2.5 text-sm font-semibold text-white hover:opacity-90"
						>
							Save to draft v{draftVersion}
						</button>
					)}
				</header>
				{(delivers.length > 0 || doneWhen.length > 0) && (
					<div className="grid gap-5 md:grid-cols-2">
						<div className="flex flex-col gap-2">
							<h3 className={`${prop} font-[family-name:var(--font-body)]`}>What you deliver</h3>
							{delivers.length ? list(delivers, "in the tasks") : <span className="text-sm text-[var(--color-ink-muted)]">Not written in the method</span>}
						</div>
						<div className="flex flex-col gap-2">
							<h3 className={`${prop} font-[family-name:var(--font-body)]`}>Done when</h3>
							{doneWhen.length ? list(doneWhen, "checks in the tasks") : <span className="text-sm text-[var(--color-ink-muted)]">No check written in the method</span>}
						</div>
					</div>
				)}
				{isOwner && (
					<p className="m-0 text-[13px] text-[var(--color-ink-muted)]">
						Method v{m?.version ?? "draft"}, {draft ? `draft v${draft.version}${draft.saved ? " saved" : " not saved"}` : "no draft yet"}.
					</p>
				)}
				{isOwner && <PhaseSuggestions methodId={methodId} phase={phase} isOwner={isOwner} />}
			</section>

			<StepResources methodId={methodId} phase={phase} />

			<section aria-labelledby="tasks-h" className={card}>
				<h3 id="tasks-h" className="m-0 flex items-baseline gap-2 border-b border-[var(--color-border)] px-6 py-3.5 font-[family-name:var(--font-body)] text-lg font-semibold">
					Tasks <span className="text-sm font-normal text-[var(--color-ink-muted)]">{phase.tasks.length}, in order</span>
				</h3>
				{phase.tasks.length === 0 ? (
					<p className="m-0 px-6 py-4 text-sm text-[var(--color-ink-muted)]">No task in this phase yet.</p>
				) : (
					<ol aria-label="Tasks" className="m-0 list-none p-0">
						{phase.tasks.map((t, i) => {
							const summary = t.task.what || t.task.how.split(/\n|(?<=\.)\s/)[0];
							const help = docsFor(methodId, t.key, t.task);
							const tools = t.task.tool_ids.filter((x) => x !== "claude");
							return (
								<li key={t.key} className="border-b border-[var(--color-border)] last:border-b-0">
									{/* The row opens the task; its resources, at the moment they are needed, open on their own. */}
									<div onClick={() => onOpenTask(t.key)} className="flex cursor-pointer gap-4 px-6 py-4 hover:bg-[var(--color-hover)]">
										<span aria-hidden className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[var(--color-border-active)] text-[13px] font-semibold text-[var(--color-ink-secondary)]">
											{i + 1}
										</span>
										<span className="min-w-0 flex-1">
											<button onClick={() => onOpenTask(t.key)} aria-label={`${t.task.task}: details`} className="text-left">
												<span className="flex flex-wrap items-baseline gap-x-2">
													<span className="text-[16px] font-semibold">{t.task.task}</span>
													{t.isNew && <span className="text-[12px] text-[var(--color-attention)]">new in draft</span>}
													{t.edited && <span className="text-[12px] text-[var(--color-attention)]">edited in draft</span>}
												</span>
												{summary && <span className="mt-0.5 line-clamp-2 block text-sm text-[var(--color-ink-secondary)]">{summary}</span>}
											</button>
											{(help.length > 0 || t.task.skills.length > 0 || tools.length > 0) && (
												<span onClick={(e) => e.stopPropagation()} className="mt-2 flex flex-wrap items-center gap-1.5">
													{t.task.skills.map((sk) => (
														<a
															key={sk}
															href={methodTaskClaudeUrl(methodId, phase, t.key, t.task.task, sk)}
															target="_blank"
															rel="noopener noreferrer"
															className="inline-flex items-center gap-1 rounded-[var(--radius)] bg-[var(--color-accent)] px-2.5 py-1 text-[12px] font-semibold text-white no-underline hover:opacity-90"
														>
															<Play size={10} aria-hidden className="fill-current" /> Run in Claude: {skillById(sk)?.label ?? sk}
														</a>
													))}
													{help.map((d) => (
														<Link
															key={d.id}
															href={`/documentation?doc=${encodeURIComponent(d.id)}`}
															className="inline-flex items-center gap-1 rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 py-1 text-[12px] font-semibold text-[var(--color-accent)] no-underline hover:border-[var(--color-accent)]"
														>
															<BookOpen size={11} aria-hidden /> {d.title}
															{!d.url && <span className="font-normal text-[var(--color-ink-muted)]">(no link yet)</span>}
														</Link>
													))}
													{tools.map((x) => (
														<Link
															key={x}
															href={`/tools/${x}`}
															className="inline-flex items-center gap-1 rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 py-1 text-[12px] font-semibold text-[var(--color-ink)] no-underline hover:border-[var(--color-accent)]"
														>
															<Wrench size={11} aria-hidden /> {toolById(x)?.label ?? x}
														</Link>
													))}
												</span>
											)}
										</span>
										<ChevronRight size={16} aria-hidden className="mt-1 shrink-0 text-[var(--color-ink-muted)]" />
									</div>
								</li>
							);
						})}
					</ol>
				)}
				<div className="flex flex-col gap-3 border-t border-[var(--color-border)] bg-[var(--color-canvas)]/50 px-6 py-3.5">
					{isOwner && <AddRow label="Add a task to this phase" placeholder="Name of the task" onAdd={(v) => addMethodTask(methodId, m?.version ?? null, phase.id, v)} />}
					{isOwner ? (
						<CanDo
							can="You edit this method: open a task to change its text, its skills, tools and documents; add, rename or remove phases and tasks."
							locked={`Your changes go to draft v${draftVersion}; studies in progress keep v${m?.version} until you publish.`}
						/>
					) : (
						<CanDo can="Open a task to run it, read its guides, request a skill or suggest a change." locked={`${m?.owner ?? "The method owner"} edits the method.`} />
					)}
				</div>
			</section>

			{position && (position.prev || position.next) && (
				<nav aria-label="Steps" className="flex flex-wrap items-center gap-3">
					{position.prev && (
						<button onClick={() => onGo(position.prev!.id)} className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--color-ink-secondary)] hover:text-[var(--color-accent)]">
							<ArrowLeft size={14} aria-hidden /> Step {num(position.prev)}, {position.prev.name}
						</button>
					)}
					{position.next && (
						<button
							onClick={() => onGo(position.next!.id)}
							className="ml-auto inline-flex items-center gap-1.5 rounded-[var(--radius)] border border-[var(--color-accent)] bg-[var(--color-surface)] px-4 py-2 text-sm font-semibold text-[var(--color-accent)] hover:bg-[var(--color-accent-dim)]"
						>
							Next: step {num(position.next)}, {position.next.name} <ArrowRight size={14} aria-hidden />
						</button>
					)}
				</nav>
			)}
		</article>
	);
}
