import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import ArticlePage from '../../components/insights/article-page';
import JsonLd from '../../components/seo/json-ld';
import {
	getAllPostRoutes,
	getInsightsPosts,
	getPostBySlug,
} from '../../data/posts';
import { siteName, siteUrl } from '../../lib/site-config';

interface PageProps {
	params: Promise<{ slug: string }>;
}

export const dynamicParams = false;

export async function generateStaticParams() {
	const routes = await getAllPostRoutes();
	// A static export fails outright on an empty list. With no posts yet, emit one
	// placeholder; it resolves to notFound() and is not linked or in the sitemap.
	if (routes.length === 0) return [{ slug: '_' }];
	return routes.map(({ slug }) => ({ slug }));
}

// Every slug belongs to exactly one language; the page renders that translation.
async function loadPost(slug: string) {
	const routes = await getAllPostRoutes();
	const route = routes.find((candidate) => candidate.slug === slug);
	if (!route) return null;
	const post = await getPostBySlug(slug, route.language);
	return post ? { post, language: route.language } : null;
}

export async function generateMetadata({
	params,
}: PageProps): Promise<Metadata> {
	const { slug } = await params;
	const loaded = await loadPost(slug);
	if (!loaded) {
		return {
			title: 'Not Found',
			robots: { index: false },
		};
	}
	const { post, language } = loaded;
	const alternateLanguage = language === 'en' ? 'vi' : 'en';
	return {
		title: post.title,
		description: post.excerpt,
		alternates: {
			canonical: `${siteUrl}/insights/${post.slug}`,
			languages: {
				[language]: `${siteUrl}/insights/${post.slug}`,
				...(post.alternateSlug
					? {
							[alternateLanguage]: `${siteUrl}/insights/${post.alternateSlug}`,
						}
					: {}),
			},
		},
		openGraph: {
			type: 'article',
			title: post.title,
			description: post.excerpt,
			url: `/insights/${post.slug}`,
			locale: language === 'vi' ? 'vi_VN' : 'en_US',
			publishedTime: post.publishedAt,
			modifiedTime: post.updatedAt,
			authors: [siteName],
			images: post.image ? [post.image] : undefined,
		},
		twitter: {
			card: post.image ? 'summary_large_image' : 'summary',
			title: post.title,
			description: post.excerpt,
		},
	};
}

export default async function Page({ params }: PageProps) {
	const { slug } = await params;
	const loaded = await loadPost(slug);

	if (!loaded) {
		notFound();
	}
	const { post, language } = loaded;

	const allPosts = await getInsightsPosts(language);
	const index = allPosts.findIndex((p) => p.slug === slug);
	const next = index > 0 ? allPosts[index - 1] : null;
	const prev =
		index >= 0 && index < allPosts.length - 1 ? allPosts[index + 1] : null;
	const others = allPosts.filter((p) => p.slug !== slug);
	const ordered = [
		...others.filter((p) => p.category === post.category),
		...others.filter((p) => p.category !== post.category),
	];
	const withoutNeighbours = ordered.filter(
		(p) => p.slug !== prev?.slug && p.slug !== next?.slug,
	);
	const relatedPosts = (
		withoutNeighbours.length >= 3 ? withoutNeighbours : ordered
	).slice(0, 3);

	const postUrl = `${siteUrl}/insights/${post.slug}`;

	return (
		<>
			<JsonLd
				data={{
					'@context': 'https://schema.org',
					'@type': 'BlogPosting',
					headline: post.title,
					description: post.excerpt,
					...(post.image ? { image: post.image } : {}),
					datePublished: post.publishedAt,
					dateModified: post.updatedAt,
					inLanguage: language,
					author: {
						'@type': 'Person',
						name: siteName,
						url: siteUrl,
					},
					mainEntityOfPage: postUrl,
				}}
			/>
			<JsonLd
				data={{
					'@context': 'https://schema.org',
					'@type': 'BreadcrumbList',
					itemListElement: [
						{
							'@type': 'ListItem',
							position: 1,
							name: 'Home',
							item: siteUrl,
						},
						{
							'@type': 'ListItem',
							position: 2,
							name: 'Insights',
							item: `${siteUrl}/insights`,
						},
						{
							'@type': 'ListItem',
							position: 3,
							name: post.title,
							item: postUrl,
						},
					],
				}}
			/>
			<ArticlePage
				post={post}
				prev={prev}
				next={next}
				relatedPosts={relatedPosts}
			/>
		</>
	);
}
