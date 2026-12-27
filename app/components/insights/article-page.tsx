'use client';

import classNames from 'classnames';
import { useReducedMotion } from 'motion/react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { memo, type Ref, useEffect, useRef, useState } from 'react';
import type { SitePost } from '../../data/posts';
import { categoryLabel, getSiteCopy } from '../../data/site-copy';
import { merryWeather } from '../../fonts';
import { runPostScript } from '../../lib/post-script';
import { coverFit } from '../../lib/site-config';
import { useLanguage } from '../i18n/language-provider';
import Footer from '../site/footer';
import PageShell from '../site/page-shell';
import PostCard from '../site/post-card';

// The post HTML lives in its own memoized component: the article re-renders on
// every active-heading change, and without this React rewrote the body's
// innerHTML each time, which restarted the post's CSS animations.
const PostBody = memo(function PostBody({
	id,
	styles,
	body,
	full,
	ref,
}: {
	id: string;
	styles?: string;
	body: string;
	full: boolean;
	ref: Ref<HTMLDivElement>;
}) {
	return (
		<div
			ref={ref}
			data-blog-post={id}
			// .post-body puts a post on the site's own type; a full-layout post has its own.
			className={
				full ? undefined : 'post-body [&_h2]:scroll-mt-24 [&_h3]:scroll-mt-24'
			}
		>
			{styles && <style dangerouslySetInnerHTML={{ __html: styles }} />}
			<div dangerouslySetInnerHTML={{ __html: body }} />
		</div>
	);
});

interface ArticlePageProps {
	post: SitePost;
	prev: SitePost | null;
	next: SitePost | null;
	relatedPosts: SitePost[];
}

const gradients = [
	'from-amber-400/80 to-orange-500/80',
	'from-emerald-400/80 to-teal-500/80',
	'from-violet-400/80 to-purple-500/80',
	'from-sky-400/80 to-blue-500/80',
	'from-rose-400/80 to-pink-500/80',
];

function formatPostDate(value: string, locale: 'en' | 'vi') {
	return new Intl.DateTimeFormat(locale === 'vi' ? 'vi-VN' : 'en-US', {
		// The build runs in UTC; one fixed zone keeps server and browser on the same day.
		timeZone: 'Asia/Ho_Chi_Minh',
		weekday: 'long',
		month: 'long',
		day: 'numeric',
		year: 'numeric',
	}).format(new Date(value));
}

function gradientIndexForSlug(slug: string) {
	let hash = 0;
	for (const char of slug) {
		hash = (hash * 31 + char.charCodeAt(0)) | 0;
	}
	return Math.abs(hash) % gradients.length;
}

export default function ArticlePage({
	post,
	prev,
	next,
	relatedPosts,
}: ArticlePageProps) {
	const router = useRouter();
	const { language, setLanguage } = useLanguage();
	const copy = getSiteCopy(language);
	const reduceMotion = useReducedMotion();
	const gradientIndex = gradientIndexForSlug(post.slug);
	const toc = post.toc ?? [];
	const articleRef = useRef<HTMLDivElement>(null);
	const barRef = useRef<HTMLDivElement>(null);
	const [activeId, setActiveId] = useState<string | null>(null);

	// Each post is a static page in one language. The link decides: on arrival the
	// site takes the post's language, so a shared link never opens a translation.
	// Only the reader switching language on the page moves them to the other slug.
	const seen = useRef<{ slug: string; language: string } | null>(null);
	useEffect(() => {
		const before = seen.current;
		seen.current = { slug: post.slug, language };
		if (before?.slug !== post.slug) {
			// Also when they already match: the saved language is read just after this.
			setLanguage(post.language);
		} else if (
			before.language !== language &&
			language !== post.language &&
			post.alternateSlug
		) {
			router.replace(`/insights/${post.alternateSlug}`);
		}
	}, [
		language,
		setLanguage,
		post.slug,
		post.language,
		post.alternateSlug,
		router,
	]);

	// One rAF-batched scroll handler: the progress bar is written straight to the
	// element, and the active TOC heading is the last one past the top 30% of the
	// viewport. Measured on every scroll (not an IntersectionObserver), so it stays
	// right after Next restores or resets the scroll position on navigation.
	useEffect(() => {
		const ids = toc.map((item) => item.id);
		let frame = 0;
		const update = () => {
			frame = 0;
			const el = articleRef.current;
			const bar = barRef.current;
			if (!el) return;
			if (bar) {
				const rect = el.getBoundingClientRect();
				let p = 0;
				if (rect.top < window.innerHeight && rect.height > 0) {
					p = (window.innerHeight - rect.top) / rect.height;
				}
				if (rect.bottom <= window.innerHeight) p = 1;
				bar.style.transform = `scaleX(${Math.min(1, Math.max(0, p))})`;
			}
			const line = window.innerHeight * 0.3;
			let current: string | null = null;
			// Looked up each time: after a client-side navigation the body HTML can be
			// re-inserted, which would leave elements captured earlier detached.
			for (const id of ids) {
				const heading = el.querySelector(`#${CSS.escape(id)}`);
				if (heading && heading.getBoundingClientRect().top <= line)
					current = id;
			}
			setActiveId(current);
		};
		const schedule = () => {
			if (!frame) frame = requestAnimationFrame(update);
		};
		update();
		window.addEventListener('scroll', schedule, { passive: true });
		window.addEventListener('resize', schedule);
		return () => {
			window.removeEventListener('scroll', schedule);
			window.removeEventListener('resize', schedule);
			if (frame) cancelAnimationFrame(frame);
		};
	}, [toc]);

	// The post's own script.js, if it has one. Re-run when the body HTML changes,
	// because the elements it was holding are gone.
	const { script, body } = post;
	useEffect(() => {
		const root = articleRef.current;
		if (!root || !script || !body) return;
		return runPostScript(root, script, post.language);
	}, [script, body, post.language]);

	const jump = (event: React.MouseEvent, id: string) => {
		event.preventDefault();
		document.getElementById(id)?.scrollIntoView({
			behavior: reduceMotion ? 'auto' : 'smooth',
			block: 'start',
		});
		history.replaceState(null, '', `#${id}`);
		setActiveId(id);
	};

	const category = post.category ? categoryLabel(language, post.category) : '';

	const tocLinks = (className: (level: number, id: string) => string) =>
		toc.map((item) => (
			<li key={item.id}>
				<a
					href={`#${item.id}`}
					onClick={(e) => jump(e, item.id)}
					className={className(item.level, item.id)}
					data-skip-splash-cursor
				>
					{item.text}
				</a>
			</li>
		));

	const progressBar = (
		<div
			ref={barRef}
			aria-hidden='true'
			className='fixed top-0 right-0 left-0 z-[60] h-[3px] origin-left bg-primary-500'
			style={{ transform: 'scaleX(0)' }}
		/>
	);

	const tags = post.tags.length > 0 && (
		<ul className='mt-4 flex flex-wrap gap-2'>
			{post.tags.map((tag) => (
				<li
					key={tag}
					className='rounded-full border border-black/10 px-3 py-1 text-xs text-black/55 dark:border-white/15 dark:text-white/50'
				>
					{tag}
				</li>
			))}
		</ul>
	);

	const neighbours = (
		<div className='mt-16 grid gap-6 border-t border-black/8 pt-8 sm:grid-cols-2 dark:border-white/8'>
			{prev ? (
				<Link
					href={`/insights/${prev.slug}`}
					className='group block'
					data-skip-splash-cursor
				>
					<span className='text-xs uppercase tracking-[0.2em] text-black/40 dark:text-white/40'>
						← {copy.insights.older}
					</span>
					<span className='mt-2 block font-medium transition-colors group-hover:text-primary-500'>
						{prev.title}
					</span>
				</Link>
			) : (
				<div />
			)}
			{next ? (
				<Link
					href={`/insights/${next.slug}`}
					className='group block text-right'
					data-skip-splash-cursor
				>
					<span className='text-xs uppercase tracking-[0.2em] text-black/40 dark:text-white/40'>
						{copy.insights.newer} →
					</span>
					<span className='mt-2 block font-medium transition-colors group-hover:text-primary-500'>
						{next.title}
					</span>
				</Link>
			) : (
				<div />
			)}
		</div>
	);

	const related = relatedPosts.length > 0 && (
		<div className='mt-16 border-t border-black/8 pt-10 dark:border-white/8'>
			<p className='mb-6 text-xs uppercase tracking-[0.28em] text-black/40 dark:text-white/40'>
				{copy.insights.relatedLabel}
			</p>
			<div className='grid gap-6 sm:grid-cols-2 lg:grid-cols-3'>
				{relatedPosts.map((related, i) => (
					<PostCard
						key={related.slug}
						post={related}
						index={i}
						locale={language}
						href={`/insights/${related.slug}`}
					/>
				))}
			</div>
		</div>
	);

	if (post.layout === 'full' && post.body) {
		return (
			<PageShell article>
				{progressBar}
				<PostBody
					ref={articleRef}
					id={post.id}
					styles={post.styles}
					body={post.body}
					full
				/>
				<div className='mx-auto max-w-6xl px-6 pt-16 pb-16 sm:px-8 lg:px-16'>
					<p className='text-sm text-black/50 dark:text-white/45'>
						<Link
							href='/insights'
							className='transition-colors hover:text-primary-500'
							data-skip-splash-cursor
						>
							← {copy.insights.backLabel}
						</Link>
						{' · '}
						{formatPostDate(post.publishedAt, language)} ·{' '}
						{copy.insights.readingTime(post.readingMinutes ?? 1)}
					</p>
					{tags}
					{neighbours}
					{related}
				</div>
				<Footer />
			</PageShell>
		);
	}

	return (
		<PageShell article>
			{progressBar}
			<div className='mx-auto max-w-6xl px-6 pt-28 pb-16 sm:px-8 lg:px-16'>
				<div className='xl:grid xl:grid-cols-[minmax(0,1fr)_14rem] xl:gap-12'>
					<div className='min-w-0 max-w-3xl'>
						<nav className='mb-6 text-sm text-black/50 dark:text-white/45'>
							<Link
								href='/insights'
								className='transition-colors hover:text-primary-500'
								data-skip-splash-cursor
							>
								← {copy.insights.backLabel}
							</Link>
							{category && (
								<>
									{' / '}
									<span>{category}</span>
								</>
							)}
						</nav>

						{post.image ? (
							<div className='mb-8 aspect-[2/1] max-h-[22rem] w-full overflow-hidden rounded-2xl'>
								<img
									src={post.image}
									fetchPriority='high'
									alt={post.title}
									className={classNames(
										'h-full w-full',
										coverFit[post.id] === 'contain'
											? 'bg-white object-contain'
											: 'object-cover',
									)}
								/>
							</div>
						) : (
							<div
								className={`mb-8 h-20 w-full rounded-2xl bg-gradient-to-br sm:h-28 ${gradients[gradientIndex]}`}
							/>
						)}

						<header className='mb-8'>
							<h1
								className={classNames(
									merryWeather.className,
									'text-3xl leading-tight sm:text-4xl lg:text-5xl',
								)}
							>
								{post.title}
							</h1>
							<p className='mt-4 text-sm text-black/50 dark:text-white/45'>
								{formatPostDate(post.publishedAt, language)} ·{' '}
								{copy.insights.readingTime(post.readingMinutes ?? 1)}
							</p>
							{tags}
						</header>

						{toc.length >= 2 && (
							<details className='mb-8 rounded-xl border border-black/10 px-4 py-3 text-sm xl:hidden dark:border-white/15'>
								<summary
									className='cursor-pointer font-medium'
									data-skip-splash-cursor
								>
									{copy.insights.onThisPage}
								</summary>
								<ul className='mt-3 space-y-2'>
									{tocLinks((level) =>
										classNames(
											'block text-black/60 hover:text-primary-500 dark:text-white/55',
											level === 3 && 'pl-3',
										),
									)}
								</ul>
							</details>
						)}

						{post.body ? (
							<PostBody
								ref={articleRef}
								id={post.id}
								styles={post.styles}
								body={post.body}
								full={false}
							/>
						) : (
							<div ref={articleRef}>
								<p className='text-lg leading-8 text-black/60 dark:text-white/55'>
									{post.excerpt}
								</p>
							</div>
						)}

						{neighbours}
					</div>

					{toc.length >= 2 && (
						<aside className='hidden xl:block'>
							<nav className='sticky top-24 self-start'>
								<p className='mb-3 text-xs uppercase tracking-[0.28em] text-black/40 dark:text-white/40'>
									{copy.insights.onThisPage}
								</p>
								<ul className='space-y-2 text-sm'>
									{tocLinks((level, id) =>
										classNames(
											'block border-l-2 py-0.5 pl-3 transition-colors',
											level === 3 && 'pl-6',
											activeId === id
												? 'border-primary-500 text-primary-500'
												: 'border-transparent text-black/55 hover:text-primary-500 dark:text-white/50',
										),
									)}
								</ul>
							</nav>
						</aside>
					)}
				</div>

				{related}
			</div>
			<Footer />
		</PageShell>
	);
}
