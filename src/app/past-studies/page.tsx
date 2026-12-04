import { Suspense } from "react";
import { PastStudiesView } from "@/features/past-studies/PastStudiesView";

// PastStudiesView reads ?study= (a past study opened from the guide), hence the Suspense boundary.
export default function Page() {
	return (
		<Suspense>
			<PastStudiesView />
		</Suspense>
	);
}
