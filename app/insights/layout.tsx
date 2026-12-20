import type { Metadata } from 'next';
import type { ReactNode } from 'react';

const insightsDescription =
	'Notes on engineering, automation workflows, and the decisions behind building RotexAI.';

export const metadata: Metadata = {
	title: 'Insights',
	description: insightsDescription,
	alternates: {
		canonical: '/insights',
	},
	openGraph: {
		type: 'website',
		title: 'Insights',
		description: insightsDescription,
		url: '/insights',
	},
};

export default function Layout({ children }: { children: ReactNode }) {
	return children;
}
