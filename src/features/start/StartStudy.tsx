"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Compass } from "lucide-react";
import { Modal } from "@/shared/components/ui/Modal";
import { FamilyPill } from "@/shared/components/ui/Family";
import { useMartine } from "@/shared/hooks/useMartine";
import { allMethods, methodFile, phaseId, studyTypeDefinition } from "@/shared/lib/data";
import { plural } from "@/shared/lib/format";
import { cn } from "@/shared/lib/cn";
import type { Family } from "@/shared/lib/types";

// The teams, by the family of studies they run.
const TEAMS: { id: Family; about: string }[] = [
	{ id: "SML", about: "Social media listening: brand and category audits, personas, topics" },
	{ id: "Monitoring", about: "Recurring reports, dashboards, monitoring" },
	{ id: "Trends", about: "Trend reports, ingredients, makeup trends" },
];

// Start a study: which team you are in (asked once, remembered), then which
// study you are starting; Martine opens its method on the first step, with
// what that step needs.
export function StartStudyButton({ compact, className }: { compact?: boolean; className?: string }) {
	const [open, setOpen] = useState(false);
	return (
		<>
			<button
				onClick={() => setOpen(true)}
				title={compact ? "Start a study" : undefined}
				className={cn(
					"inline-flex items-center justify-center gap-2 rounded-[var(--radius)] bg-[var(--color-accent)] text-sm font-semibold text-white hover:opacity-90",
					compact ? "h-9 w-9" : "px-4 py-2.5",
					className,
				)}
			>
				<Compass size={16} aria-hidden className="shrink-0" />
				{compact ? <span className="sr-only">Start a study</span> : "Start a study"}
			</button>
			{open && <StartStudy onClose={() => setOpen(false)} />}
		</>
	);
}

function StartStudy({ onClose }: { onClose: () => void }) {
	const { myTeam, setMyTeam } = useMartine();
	const router = useRouter();
	const [team, setTeam] = useState<Family | null>(myTeam ?? null);
	const types = team ? allMethods().filter((m) => m.family === team) : [];

	const go = (id: string) => {
		const first = methodFile(id)?.phases[0];
		onClose();
		router.push(`/study-types/${id}/method${first ? `?phase=${encodeURIComponent(phaseId(first))}` : ""}`);
	};

	return (
		<Modal open onClose={onClose} wide title={team ? "Which study are you starting?" : "Which team are you in?"}>
			{!team ? (
				<div className="flex flex-col gap-2">
					{TEAMS.map((t) => (
						<button
							key={t.id}
							onClick={() => {
								setTeam(t.id);
								setMyTeam(t.id);
							}}
							className="group flex items-center gap-3 rounded-[var(--radius-md)] border border-[var(--color-border)] px-4 py-3 text-left hover:border-[var(--color-accent)] hover:bg-[var(--color-accent-dim)]"
						>
							<span className="min-w-0 flex-1">
								<span className="flex items-center gap-2 text-[16px] font-semibold">
									{t.id}
								</span>
								<span className="block text-sm text-[var(--color-ink-secondary)]">{t.about}</span>
							</span>
							<span className="text-[13px] text-[var(--color-ink-muted)]">{plural(allMethods().filter((m) => m.family === t.id).length, "study type")}</span>
							<ArrowRight size={16} aria-hidden className="text-[var(--color-ink-muted)] group-hover:text-[var(--color-accent)]" />
						</button>
					))}
				</div>
			) : (
				<div className="flex flex-col gap-3">
					<div className="flex items-center gap-2 text-sm text-[var(--color-ink-muted)]">
						Team <FamilyPill family={team} />
						<button onClick={() => setTeam(null)} className="inline-flex items-center gap-1 font-semibold text-[var(--color-accent)]">
							<ArrowLeft size={13} aria-hidden /> Change
						</button>
					</div>
					<div className="flex flex-col gap-2">
						{types.map((m) => {
							const def = studyTypeDefinition(m.id);
							const steps = methodFile(m.id)?.phases.filter((p) => !p.optional).length ?? 0;
							return (
								<button
									key={m.id}
									onClick={() => go(m.id)}
									className="group flex items-center gap-3 rounded-[var(--radius-md)] border border-[var(--color-border)] px-4 py-3 text-left hover:border-[var(--color-accent)] hover:bg-[var(--color-accent-dim)]"
								>
									<span className="min-w-0 flex-1">
										<span className="block text-[15px] font-semibold text-[var(--color-accent)]">{m.name}</span>
										<span className="line-clamp-2 block text-sm text-[var(--color-ink-secondary)]">{def?.question ?? def?.definition ?? "[definition to write]"}</span>
									</span>
									<span className="shrink-0 text-[13px] text-[var(--color-ink-muted)]">{steps ? plural(steps, "step") : "to document"}</span>
									<ArrowRight size={16} aria-hidden className="shrink-0 text-[var(--color-ink-muted)] group-hover:text-[var(--color-accent)]" />
								</button>
							);
						})}
					</div>
				</div>
			)}
		</Modal>
	);
}
