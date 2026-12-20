'use client';

import classNames from 'classnames';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { getSiteCopy } from '../../data/site-copy';
import { useLanguage } from '../i18n/language-provider';
import LanguageSwitch from '../i18n/language-switch';
import { XIcon } from '../layouts/icons/x-icon';
import ThemeSwitch from '../layouts/theme-switch/theme-switch';

interface NavigationItem {
	label: string;
	href: string;
}

function MenuIcon() {
	return (
		<svg
			aria-hidden='true'
			viewBox='0 0 24 24'
			fill='none'
			stroke='currentColor'
			strokeLinecap='round'
			strokeLinejoin='round'
			strokeWidth='1.8'
			className='h-5 w-5'
		>
			<path d='M4 6h16' />
			<path d='M4 12h16' />
			<path d='M4 18h16' />
		</svg>
	);
}

function NavItem({
	item,
	active,
	onClick,
	navigate,
}: {
	item: NavigationItem;
	active?: boolean;
	onClick?: () => void;
	navigate: (href: string) => void;
}) {
	const isRouteLink = item.href === '/' || item.href === '/insights';

	return (
		<Link
			href={item.href}
			onClick={(event) => {
				if (onClick) {
					onClick();
				}

				if (!isRouteLink) {
					return;
				}

				event.preventDefault();
				navigate(item.href);
			}}
			aria-current={active ? 'page' : undefined}
			data-skip-splash-cursor
			className={classNames(
				'rounded-full px-4 py-2 text-sm leading-none transition-colors',
				active
					? 'bg-black text-white dark:bg-white dark:text-black'
					: 'text-black/65 hover:bg-black/5 hover:text-black dark:text-white/70 dark:hover:bg-white/10 dark:hover:text-white',
			)}
		>
			{item.label}
		</Link>
	);
}

export default function TopbarNav({
	hideOnScroll = false,
}: {
	hideOnScroll?: boolean;
}) {
	const pathname = usePathname();
	const router = useRouter();
	const { language } = useLanguage();
	const [isOpen, setIsOpen] = useState(false);
	const [activeHref, setActiveHref] = useState('/');
	const [scrolledHidden, setScrolledHidden] = useState(false);
	const copy = getSiteCopy(language);

	const isInsightsRoute = useMemo(
		() => pathname.startsWith('/insights'),
		[pathname],
	);
	const navigationItems = useMemo<NavigationItem[]>(
		() => [
			{ label: copy.nav.home, href: '/' },
			{ label: copy.nav.about, href: '/#about' },
			{ label: copy.nav.featured, href: '/#featured' },
			{ label: copy.nav.latest, href: '/#latest' },
			{ label: copy.nav.contact, href: '/#contact' },
			{ label: copy.nav.insight, href: '/insights' },
		],
		[copy],
	);

	useEffect(() => {
		if (isInsightsRoute) {
			setActiveHref('/insights');
			return;
		}

		const sections = [
			{ href: '/', id: 'hello' },
			{ href: '/#about', id: 'about' },
			{ href: '/#featured', id: 'featured' },
			{ href: '/#latest', id: 'latest' },
			{ href: '/#contact', id: 'contact' },
		];

		const updateActiveSection = () => {
			if (
				window.innerHeight + window.scrollY >=
				document.body.offsetHeight - 50
			) {
				setActiveHref(sections[sections.length - 1].href);
				return;
			}

			const threshold = Math.max(120, window.innerHeight * 0.28);
			let nextHref = '/';

			for (const section of sections) {
				const element = document.getElementById(section.id);
				if (!element) {
					continue;
				}

				const rect = element.getBoundingClientRect();
				if (rect.top <= threshold) {
					nextHref = section.href;
				}
			}

			setActiveHref(nextHref);
		};

		updateActiveSection();
		window.addEventListener('scroll', updateActiveSection, { passive: true });
		window.addEventListener('resize', updateActiveSection);

		return () => {
			window.removeEventListener('scroll', updateActiveSection);
			window.removeEventListener('resize', updateActiveSection);
		};
	}, [isInsightsRoute]);

	useEffect(() => {
		if (!hideOnScroll) {
			setScrolledHidden(false);
			return;
		}

		let lastY = window.scrollY;
		let anchorY = lastY;
		let goingDown = false;
		let frame = 0;

		const update = () => {
			frame = 0;
			const y = window.scrollY;
			if (y <= 80) {
				setScrolledHidden(false);
				anchorY = y;
			} else if (y < lastY) {
				goingDown = false;
				anchorY = y;
				setScrolledHidden(false);
			} else if (y > lastY) {
				if (!goingDown) {
					goingDown = true;
					anchorY = lastY;
				}
				if (y - anchorY > 8) {
					setScrolledHidden(true);
				}
			}
			lastY = y;
		};

		const onScroll = () => {
			if (!frame) {
				frame = requestAnimationFrame(update);
			}
		};

		window.addEventListener('scroll', onScroll, { passive: true });
		return () => {
			window.removeEventListener('scroll', onScroll);
			if (frame) {
				cancelAnimationFrame(frame);
			}
		};
	}, [hideOnScroll]);

	const hidden = hideOnScroll && scrolledHidden && !isOpen;

	const navigate = (href: string) => {
		if (href === pathname) {
			if (href === '/' && window.scrollY > 0) {
				window.scrollTo({ top: 0, behavior: 'smooth' });
			}
			return;
		}

		const direction = href === '/' ? 'backward' : 'forward';
		const root = document.documentElement;

		if (
			typeof document === 'undefined' ||
			!('startViewTransition' in document)
		) {
			router.push(href);
			return;
		}

		root.dataset.pageTransition = direction;
		const transition = document.startViewTransition(() => {
			router.push(href);
		});

		void transition.finished.finally(() => {
			delete root.dataset.pageTransition;
		});
	};

	return (
		<>
			<div
				data-topbar-pill
				data-hidden={hidden ? '' : undefined}
				className='fixed left-1/2 top-4 z-50 hidden -translate-x-1/2 transition-transform duration-200 motion-reduce:transition-none data-[hidden]:-translate-y-[150%] lg:block'
			>
				<nav className='flex items-center gap-1 rounded-full border border-black/10 bg-white/95 px-2 py-2 shadow-lg shadow-black/5 dark:border-white/10 dark:bg-black/90 dark:shadow-black/30'>
					{navigationItems.map((item) => (
						<NavItem
							key={item.label}
							item={item}
							active={activeHref === item.href}
							navigate={navigate}
						/>
					))}
				</nav>
			</div>

			<div className='fixed inset-x-4 top-4 z-50 flex items-center justify-between gap-3 lg:hidden'>
				<button
					type='button'
					aria-label={copy.controls.navOpenLabel}
					aria-expanded={isOpen}
					onClick={() => setIsOpen((value) => !value)}
					data-hidden={hidden ? '' : undefined}
					className='inline-flex h-11 w-11 items-center justify-center rounded-full border border-black/10 bg-white/95 text-black shadow-lg shadow-black/5 transition-[color,transform] duration-200 motion-reduce:transition-none data-[hidden]:-translate-y-[200%] hover:text-primary-500 dark:border-white/10 dark:bg-black/90 dark:text-white dark:shadow-black/30'
					data-skip-splash-cursor
				>
					{isOpen ? <XIcon className='h-5 w-5' /> : <MenuIcon />}
				</button>
				<div className='flex items-center gap-2'>
					<LanguageSwitch />
					<ThemeSwitch />
				</div>
			</div>

			{isOpen ? (
				<div className='fixed inset-0 z-40 bg-black/60 p-4 backdrop-blur-sm lg:hidden'>
					<div className='mx-auto mt-16 max-w-md rounded-[2rem] border border-white/10 bg-black px-5 py-6 text-white shadow-2xl shadow-black/35'>
						<p className='text-xs uppercase tracking-[0.35em] text-white/35'>
							{copy.drawer.title}
						</p>
						<nav className='flex flex-col gap-2'>
							{navigationItems.map((item) => (
								<NavItem
									key={item.label}
									item={item}
									active={activeHref === item.href}
									onClick={() => setIsOpen(false)}
									navigate={navigate}
								/>
							))}
						</nav>
					</div>
				</div>
			) : null}
		</>
	);
}
