import { Suspense } from "react";
import { DocumentationView } from "@/features/documentation/DocumentationView";

// DocumentationView reads ?doc= (a guide pointed at from Ask Martine), hence the Suspense boundary.
export default function Page() {
	return (
		<Suspense>
			<DocumentationView />
		</Suspense>
	);
}
