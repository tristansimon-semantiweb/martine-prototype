"use client";

import Link from "next/link";
import { TopBand } from "@/shared/components/layout/TopBand";
import { PillTabs } from "@/shared/components/layout/PillTabs";
import { useMartine } from "@/shared/hooks/useMartine";
import { isRemovedMethod, methodEntry } from "@/shared/lib/data";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { Modal } from "@/shared/components/ui/Modal";
import { useToast } from "@/shared/components/ui/Toast";
import { FamilyPill } from "@/shared/components/ui/Family";

// A study type's header and its tabs, as a study has its own: Overview (what
// the study type is) and Method (its phases and tasks, laid out like Steps).
export function MethodFrame({ id, children }: { id: string; children: React.ReactNode }) {
	const { drafts, role, removeMethod, restoreMethod } = useMartine();
	const toast = useToast();
	const router = useRouter();
	const [deleting, setDeleting] = useState(false);
	const m = methodEntry(id);

	if (!m || isRemovedMethod(id)) {
		return (
			<>
				<TopBand>
					<div className="font-[family-name:var(--font-heading)] text-[23px] font-medium">{m ? `${m.name}: deleted` : "Study type not found"}</div>
				</TopBand>
				<div className="mx-auto max-w-[1240px] [&>*]:max-w-[820px] px-6 py-10">
					{m && role === "method_owner" && (
						<button onClick={() => restoreMethod(id)} className="mb-2 block font-semibold text-[var(--color-accent)]">
							Restore it
						</button>
					)}
					<Link href="/study-types">Back to the study types</Link>
				</div>
			</>
		);
	}

	const draft = drafts[id];
	const base = `/study-types/${id}`;
	return (
		<>
			<TopBand>
				<div className="text-sm text-[var(--color-ink-muted)]">
					<Link href="/study-types" className="text-[var(--color-ink-muted)]">
						Study types
					</Link>{" "}
					/ {m.name}
				</div>
				<div className="flex flex-wrap items-center gap-x-3 gap-y-1">
					<span className="font-[family-name:var(--font-heading)] text-[23px] font-medium">{m.name}</span>
					<FamilyPill family={m.family} />
					<span className="text-sm text-[var(--color-ink-muted)]">
						{m.version ? `method v${m.version}${draft ? `, draft v${draft.version}${draft.saved ? " saved" : ""}` : ""}` : m.status === "draft" ? "draft, not published" : "method to document"}
						{m.owner && `, owned by ${m.owner}`}
					</span>
				</div>
			</TopBand>
			<PillTabs
				label="Study type tabs"
				items={[
					{ href: base, label: "Overview" },
					{ href: `${base}/method`, label: "Method" },
				]}
				aside={
					role === "method_owner" ? (
						<button onClick={() => setDeleting(true)} className="inline-flex items-center gap-1 text-[var(--color-ink-muted)] hover:text-[var(--color-negative)]">
							<Trash2 size={14} aria-hidden /> Delete this study type
						</button>
					) : null
				}
			/>
			<Modal open={deleting} onClose={() => setDeleting(false)} title={`Delete “${m.name}”?`}>
				<div className="flex flex-col gap-3 text-sm">
					<p className="m-0 text-[var(--color-ink-secondary)]">It leaves the study types and the analysts no longer see it. Studies already run on it keep their version.</p>
					<button
						onClick={() => {
							removeMethod(id);
							setDeleting(false);
							router.push("/study-types");
							toast(`“${m.name}” deleted`, { label: "Undo", onClick: () => restoreMethod(id) });
						}}
						className="self-start rounded-[var(--radius)] bg-[var(--color-negative)] px-4 py-2 font-semibold text-white"
					>
						Delete the study type
					</button>
				</div>
			</Modal>
			{children}
		</>
	);
}
