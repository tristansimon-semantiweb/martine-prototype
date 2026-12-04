"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MineToggle } from "@/shared/components/ui/MineToggle";
import { TopBand } from "@/shared/components/layout/TopBand";
import { FamilyPill } from "@/shared/components/ui/Family";
import { useToast } from "@/shared/components/ui/Toast";
import { useMartine } from "@/shared/hooks/useMartine";
import { allMethods, personById, studyTypeDefinition } from "@/shared/lib/data";
import { Modal } from "@/shared/components/ui/Modal";
import type { MethodIndexEntry } from "@/shared/lib/types";
import { plural } from "@/shared/lib/format";
import { cn } from "@/shared/lib/cn";
import type { Family } from "@/shared/lib/types";

const FAMILIES: (Family | "All")[] = ["All", "SML", "Monitoring", "Trends"];

// One row per method: counts come from the method files. A 0 in Skills is
// highlighted: that is where a skill would save the most time.
export function MethodsView() {
	const { suggestions, drafts, studies, me, role, addMethod, has } = useMartine();
	const toast = useToast();
	const [creating, setCreating] = useState(false);
	const list = allMethods();
	const router = useRouter();
	const [family, setFamily] = useState<Family | "All">("All");
	const [query, setQuery] = useState("");
	const [mine, setMine] = useState(false);
	// Mine: the study types you own, and those your studies are run with.
	const myName = personById(me)?.name;
	const usedByMe = new Set((has.studies ? studies : []).filter((s) => s.team.some((t) => t.person === me)).map((s) => s.method.id));
	const isMine = (m: MethodIndexEntry) => (myName !== undefined && m.owner === myName) || usedByMe.has(m.id);

	const rows = list.filter((m) => !mine || isMine(m)).filter((m) => family === "All" || m.family === family).filter((m) => !query.trim() || m.name.toLowerCase().includes(query.trim().toLowerCase()));

	return (
		<>
			<TopBand>
				<div className="font-[family-name:var(--font-heading)] text-[23px] font-medium">Study types</div>
				<div className="text-sm text-[var(--color-ink-muted)]">Each study type has its method; every new study starts from it</div>
			</TopBand>
			<div className="mx-auto flex max-w-[1240px] flex-col gap-4 px-6 py-7">
				<div className="flex flex-wrap items-center gap-3">
					<MineToggle mine={mine} onChange={setMine} all={list.length} minecount={list.filter(isMine).length} allLabel="All study types" label="Whose study types" />
					<div role="group" aria-label="Family" className="flex flex-wrap gap-1">
						{FAMILIES.map((f) => (
							<button
								key={f}
								onClick={() => setFamily(f)}
								aria-pressed={family === f}
								className={cn(
									"rounded-[var(--radius-sm)] px-3 py-1 text-[15px] font-semibold",
									family === f ? "bg-[var(--color-accent-dim)] text-[var(--color-accent)]" : "hover:bg-[var(--color-hover)]",
								)}
							>
								{f}
							</button>
						))}
					</div>
					<input
						type="search"
						value={query}
						onChange={(e) => setQuery(e.target.value)}
						aria-label="Search study types"
						placeholder="Search study types"
						className="rr-input max-w-[260px] flex-1"
					/>
					{role === "method_owner" ? (
						<button onClick={() => setCreating(true)} className="ml-auto rounded-[var(--radius)] bg-[var(--color-accent)] px-4 py-2.5 text-sm font-semibold text-white hover:opacity-90">
							New study type
						</button>
					) : (
						<span className="ml-auto text-sm text-[var(--color-ink-muted)]">Method owners create and delete study types</span>
					)}
				</div>

				<div className="overflow-x-auto rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-xs)]">
					<table className="w-full min-w-[720px] border-collapse text-[15px]">
						<thead>
							<tr className="border-b border-[var(--color-border)] text-left text-[13px] text-[var(--color-ink-muted)]">
								<th className="px-5 py-3 font-semibold">Study type</th>
								<th className="px-3 py-3 font-semibold">Owner</th>
								<th className="px-3 py-3 text-right font-semibold">Phases</th>
								<th className="px-3 py-3 text-right font-semibold">Tasks</th>
								<th className="px-3 py-3 text-right font-semibold">Skills</th>
								<th className="px-5 py-3 font-semibold">Status</th>
							</tr>
						</thead>
						<tbody>
							{rows.map((m) => {
								const pending = suggestions.filter((s) => s.method === m.id && s.status === "pending").length;
								const draft = drafts[m.id];
								const imported = m.status === "published";
								return (
									<tr
										key={m.id}
										onClick={() => router.push(`/study-types/${m.id}/method`)}
										className="cursor-pointer border-b border-[var(--color-border)] last:border-b-0 hover:bg-[var(--color-hover)]"
									>
										<td className="px-5 py-3.5">
											<div className="flex flex-wrap items-center gap-2">
												<Link href={`/study-types/${m.id}/method`} className="font-semibold text-[var(--color-ink)] no-underline hover:text-[var(--color-accent)]">
													{m.name}
												</Link>
												<FamilyPill family={m.family} />
											</div>
											<p className="m-0 mt-0.5 line-clamp-2 max-w-[520px] text-[13px] text-[var(--color-ink-muted)]">
												{studyTypeDefinition(m.id)?.question ?? studyTypeDefinition(m.id)?.definition ?? "[definition to write]"}
											</p>
										</td>
										<td className={cn("px-3 py-3.5", !m.owner && "text-[var(--color-ink-muted)]")}>{m.owner ?? "To name"}</td>
										<td className="px-3 py-3.5 text-right">{imported ? m.phases : ""}</td>
										<td className="px-3 py-3.5 text-right">{imported ? m.tasks : ""}</td>
										<td className="px-3 py-3.5 text-right">
											{imported &&
												(m.skills === 0 ? (
													<span className="rounded-[var(--radius-sm)] bg-[var(--color-attention-bg)] px-2 py-0.5 font-semibold text-[var(--color-attention)]">0</span>
												) : (
													m.skills
												))}
										</td>
										<td className="px-5 py-3.5">
											{imported ? (
												<span className="flex flex-wrap items-center gap-2">
													v{m.version}
													{pending > 0 && (
														<span className="rounded-[var(--radius-xl)] bg-[var(--color-accent-dim)] px-2 py-0.5 text-xs font-semibold text-[var(--color-accent)]">
															{plural(pending, "suggestion")}
														</span>
													)}
													{draft?.saved && <span className="text-sm text-[var(--color-ink-muted)]">draft v{draft.version}</span>}
												</span>
											) : (
												<span className="text-[var(--color-ink-muted)]">{m.status === "draft" ? "Draft" : "To document"}</span>
											)}
										</td>
									</tr>
								);
							})}
							{rows.length === 0 && (
								<tr>
									<td colSpan={6} className="px-5 py-6 text-[var(--color-ink-muted)]">
										{mine ? (has.studies ? "None of your studies runs on a study type of this family, and you own none." : "You own no study type of this family.") : "No study type matches these filters."}
									</td>
								</tr>
							)}
						</tbody>
					</table>
				</div>
				<p className="m-0 text-sm text-[var(--color-ink-muted)]">
					Phases, tasks and skills come from each study type’s method. A 0 in Skills shows where a skill would save the most time.
				</p>
			</div>
			<NewStudyType
				open={creating}
				onClose={() => setCreating(false)}
				onCreate={(name, fam) => {
					const id = addMethod(name, fam);
					setCreating(false);
					toast(`“${name}” created: write its method, phase by phase`);
					router.push(`/study-types/${id}/method`);
				}}
			/>
		</>
	);
}

// A new study type: its name and family. Its method starts empty; the owner
// writes it phase by phase in the Method tab, then publishes it.
function NewStudyType({ open, onClose, onCreate }: { open: boolean; onClose: () => void; onCreate: (name: string, family: Family) => void }) {
	const [name, setName] = useState("");
	const [family, setFamily] = useState<Family>("SML");
	return (
		<Modal open={open} onClose={onClose} title="New study type">
			<form
				onSubmit={(e) => {
					e.preventDefault();
					if (!name.trim()) return;
					onCreate(name.trim(), family);
					setName("");
				}}
				className="flex flex-col gap-3 text-sm"
			>
				<input autoFocus value={name} onChange={(e) => setName(e.target.value)} aria-label="Name" placeholder="Name, e.g. Packaging test" className="rr-input" />
				<div role="group" aria-label="Family" className="flex gap-1">
					{FAMILIES.filter((f): f is Family => f !== "All").map((f) => (
						<button
							key={f}
							type="button"
							onClick={() => setFamily(f)}
							aria-pressed={family === f}
							className={cn("rounded-[var(--radius-sm)] px-3 py-1 font-semibold", family === f ? "bg-[var(--color-accent-dim)] text-[var(--color-accent)]" : "hover:bg-[var(--color-hover)]")}
						>
							{f}
						</button>
					))}
				</div>
				<button type="submit" disabled={!name.trim()} className="self-start rounded-[var(--radius)] bg-[var(--color-accent)] px-4 py-2 font-semibold text-white disabled:opacity-40">
					Create the study type
				</button>
			</form>
		</Modal>
	);
}
