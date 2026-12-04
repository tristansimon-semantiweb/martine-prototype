"use client";

import { useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { ExternalLink, Lock } from "lucide-react";
import { TopBand } from "@/shared/components/layout/TopBand";
import { Sheet } from "@/shared/components/ui/Sheet";
import { FamilyPill } from "@/shared/components/ui/Family";
import { useToast } from "@/shared/components/ui/Toast";
import { methodEntry, methodFile, phaseId, personById } from "@/shared/lib/data";
import { pastSource, pastStudies, type PastStudy } from "@/shared/lib/guide";
import { cn } from "@/shared/lib/cn";

const card = "overflow-x-auto rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-xs)]";
const monthYear = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString("en-GB", { month: "short", year: "numeric" });

// The study repository: what was delivered, with its documents by step of the
// method. Read only: it is the shared Drive, indexed. The guide (Start a
// study, Ask Martine) points here for similar studies and examples.
export function PastStudiesView() {
	const pathname = usePathname();
	const open = useSearchParams().get("study");
	const [client, setClient] = useState("all");
	const [type, setType] = useState("all");
	const [q, setQ] = useState("");
	// Native History API, as Steps: no server round trip.
	const go = (id: string | null) => window.history.replaceState(null, "", id ? `${pathname}?study=${encodeURIComponent(id)}` : pathname);

	const clients = [...new Set(pastStudies.map((s) => s.client))].sort();
	const types = [...new Set(pastStudies.map((s) => s.method))];
	const rows = pastStudies
		.filter((s) => (client === "all" || s.client === client) && (type === "all" || s.method === type) && (!q.trim() || `${s.title} ${s.client} ${s.brand}`.toLowerCase().includes(q.trim().toLowerCase())))
		.sort((a, b) => b.delivered.localeCompare(a.delivered));
	const select = "rr-input w-auto min-w-[150px] py-2";

	return (
		<>
			<TopBand>
				<div className="font-[family-name:var(--font-heading)] text-[23px] font-medium">Past studies</div>
				<div className="text-sm text-[var(--color-ink-muted)]">What was delivered, with its documents step by step. From {pastSource}.</div>
			</TopBand>
			<div className="mx-auto flex max-w-[1240px] flex-col gap-4 px-6 py-7">
				<div className="flex flex-wrap items-center gap-3">
					<input type="search" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search past studies" placeholder="Study, client or brand" className="rr-input max-w-[260px] flex-1" />
					<select value={client} onChange={(e) => setClient(e.target.value)} aria-label="Client" className={select}>
						<option value="all">All clients</option>
						{clients.map((c) => (
							<option key={c}>{c}</option>
						))}
					</select>
					<select value={type} onChange={(e) => setType(e.target.value)} aria-label="Study type" className={select}>
						<option value="all">All study types</option>
						{types.map((t) => (
							<option key={t} value={t}>
								{methodEntry(t)?.name ?? t}
							</option>
						))}
					</select>
				</div>
				<div className={card}>
					<table className="w-full min-w-[760px] border-collapse text-[15px]">
						<thead>
							<tr className="border-b border-[var(--color-border)] text-left text-[13px] text-[var(--color-ink-muted)]">
								<th className="px-5 py-3 font-semibold">Study</th>
								<th className="px-3 py-3 font-semibold">Client</th>
								<th className="px-3 py-3 font-semibold">Study type</th>
								<th className="px-3 py-3 font-semibold">Markets</th>
								<th className="px-3 py-3 font-semibold">Delivered</th>
								<th className="px-5 py-3 text-right font-semibold">Documents</th>
							</tr>
						</thead>
						<tbody>
							{rows.map((s) => {
								const m = methodEntry(s.method);
								return (
									<tr key={s.id} onClick={() => go(s.id)} className="cursor-pointer border-b border-[var(--color-border)] last:border-b-0 hover:bg-[var(--color-hover)]">
										<td className="px-5 py-3">
											<button onClick={() => go(s.id)} className="text-left font-semibold hover:text-[var(--color-accent)]">
												{s.title}
											</button>
											{s.brand !== s.client && <div className="text-[13px] text-[var(--color-ink-muted)]">{s.brand}</div>}
										</td>
										<td className="px-3 py-3">{s.client}</td>
										<td className="px-3 py-3">
											<span className="flex items-center gap-2">
												{m?.name ?? s.method} {m && <FamilyPill family={m.family} />}
											</span>
										</td>
										<td className="px-3 py-3 text-sm text-[var(--color-ink-secondary)]">{s.markets.join(", ")}</td>
										<td className="whitespace-nowrap px-3 py-3 text-sm">{monthYear(s.delivered)}</td>
										<td className="px-5 py-3 text-right">{s.docs.length}</td>
									</tr>
								);
							})}
							{rows.length === 0 && (
								<tr>
									<td colSpan={6} className="px-5 py-6 text-[var(--color-ink-muted)]">
										No past study matches.
									</td>
								</tr>
							)}
						</tbody>
					</table>
				</div>
				<p className="m-0 text-sm text-[var(--color-ink-muted)]">Fictional studies for the prototype. Client documents are for that client’s studies; from another client, reuse the method documents only.</p>
			</div>
			<PastStudySheet study={pastStudies.find((s) => s.id === open) ?? null} onClose={() => go(null)} />
		</>
	);
}

function PastStudySheet({ study, onClose }: { study: PastStudy | null; onClose: () => void }) {
	const toast = useToast();
	const m = study ? methodEntry(study.method) : undefined;
	const phases = study ? (methodFile(study.method)?.phases ?? []) : [];
	const steps = phases.filter((p) => study?.docs.some((d) => d.phase === phaseId(p)));
	return (
		<Sheet
			open={Boolean(study)}
			onClose={onClose}
			width={560}
			label="Past study"
			header={
				study && (
					<>
						<div className="text-sm text-[var(--color-ink-muted)]">
							{m?.name ?? study.method}, {study.client}, delivered {monthYear(study.delivered)}
						</div>
						<h2 className="mt-0.5 font-[family-name:var(--font-heading)] text-[26px] font-medium leading-tight">{study.title}</h2>
					</>
				)
			}
		>
			{study && (
				<div className="flex flex-col gap-5 text-[15px]">
					<dl className="m-0 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
						<dt className="text-[var(--color-ink-muted)]">Brand</dt>
						<dd className="m-0">{study.brand}</dd>
						<dt className="text-[var(--color-ink-muted)]">Markets</dt>
						<dd className="m-0">{study.markets.join(", ")}</dd>
						<dt className="text-[var(--color-ink-muted)]">Lead</dt>
						<dd className="m-0">{personById(study.lead)?.name ?? study.lead}</dd>
					</dl>
					<button onClick={() => toast("Opens the study’s folder in Google Drive: its address stays out of the prototype")} className="inline-flex items-center gap-1.5 self-start text-sm font-semibold text-[var(--color-accent)]">
						Open the folder in Drive <ExternalLink size={13} aria-hidden />
					</button>
					{steps.map((p) => (
						<section key={phaseId(p)} className="flex flex-col gap-1.5">
							<h3 className="m-0 text-[13px] font-semibold uppercase tracking-wide text-[var(--color-ink-muted)]">
								Step {p.phase}, {p.name}
							</h3>
							{study.docs
								.filter((d) => d.phase === phaseId(p))
								.map((d) => (
									<div key={d.name} className="flex items-center gap-3 rounded-[var(--radius-md)] border border-[var(--color-border)] px-3 py-2">
										<span className="min-w-0 flex-1">
											<span className="block font-semibold">{d.name}</span>
											<span className="block text-[12px] text-[var(--color-ink-muted)]">{d.type}</span>
										</span>
										<span
											className={cn("inline-flex items-center gap-1 rounded-[var(--radius-xl)] px-2 py-0.5 text-[12px] font-semibold", d.kind === "method" ? "bg-[var(--color-accent-dim)] text-[var(--color-accent)]" : "bg-[var(--color-elevated)] text-[var(--color-ink-secondary)]")}
											title={d.kind === "method" ? "Reusable on any study" : `${study.client}’s own material: for its studies only`}
										>
											{d.kind === "client" && <Lock size={11} aria-hidden />}
											{d.kind === "method" ? "Method" : "Client"}
										</span>
									</div>
								))}
						</section>
					))}
				</div>
			)}
		</Sheet>
	);
}
