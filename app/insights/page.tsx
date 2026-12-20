import InsightsLayout from '../components/insights/insights-layout';
import JsonLd from '../components/seo/json-ld';
import { getInsightsPosts } from '../data/posts';
import { siteName, siteUrl } from '../lib/site-config';

export default async function Page() {
	const [en, vi] = await Promise.all([
		getInsightsPosts('en'),
		getInsightsPosts('vi'),
	]);

	return (
		<>
			<InsightsLayout posts={{ en, vi }} />
			<JsonLd
				data={{
					'@context': 'https://schema.org',
					'@type': 'Blog',
					name: `Insights | ${siteName}`,
					url: `${siteUrl}/insights`,
					description:
						'Notes on engineering, automation workflows, and the decisions behind building RotexAI.',
				}}
			/>
		</>
	);
}
