"use client";

import Link from "next/link";
import { TopBand } from "./TopBand";

// A page of the vision while the prototype shows the MVP: says so, and where
// to turn it on.
export function VisionOnly({ what }: { what: string }) {
	return (
		<>
			<TopBand>
				<div className="font-[family-name:var(--font-heading)] text-[23px] font-medium">{what}: part of the vision</div>
			</TopBand>
			<div className="mx-auto max-w-[1240px] px-6 py-8 [&>*]:max-w-[820px]">
				<div className="flex flex-col items-start gap-2 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] px-6 py-5">
					<p className="m-0 text-[15px] text-[var(--color-ink-secondary)]">The prototype shows the MVP: the methods, which their owners edit, and the requests from the analysts. {what} come with the vision.</p>
					<div className="flex gap-4 text-sm font-semibold">
						<Link href="/admin">Show the vision in Admin</Link>
						<Link href="/study-types">Go to the study types</Link>
					</div>
				</div>
			</div>
		</>
	);
}
