'use client';

import { useReducedMotion } from 'motion/react';
import { type ReactNode, useEffect, useState } from 'react';
import ParticleNetwork from '../particle-network';
import SplashCursor from '../splash-cursor';
import TopbarNav from './topbar-nav';

interface PageShellProps {
	children: ReactNode;
	splashCursorSize?: 'default' | 'small';
	particleCount?: number;
	article?: boolean;
}

export default function PageShell({
	children,
	splashCursorSize = 'default',
	particleCount,
	article = false,
}: PageShellProps) {
	const splashProps =
		splashCursorSize === 'small'
			? {
					SPLAT_RADIUS: 0.03,
					SPLAT_FORCE: 3600,
				}
			: { SPLAT_RADIUS: 0.08, SPLAT_FORCE: 3600 };
	const splashPerf = {
		SIM_RESOLUTION: 64,
		DYE_RESOLUTION: 512,
		PRESSURE_ITERATIONS: 10,
	};

	const reduceMotion = useReducedMotion();
	// Decided after mount so the server render and the first client render match.
	const [touchOnly, setTouchOnly] = useState<boolean | null>(null);

	useEffect(() => {
		setTouchOnly(window.matchMedia('(hover: none)').matches);
	}, []);

	const mounted = touchOnly !== null;
	const showParticles = mounted && reduceMotion !== true && !article;
	const showSplash =
		mounted && reduceMotion !== true && !article && touchOnly === false;

	// SplashCursor always wraps the page, so toggling the effect never remounts it.
	return (
		// overflow-clip, not hidden: hidden makes a scroll container, which stops
		// position: sticky inside the page from sticking.
		<main className='relative min-h-svh overflow-clip'>
			{article ? <TopbarNav hideOnScroll /> : <TopbarNav />}
			<SplashCursor
				disabled={!showSplash}
				containerClassName='min-h-svh w-screen'
				usePrimaryColors={true}
				COLOR_UPDATE_SPEED={6}
				{...splashProps}
				{...splashPerf}
			>
				{showParticles && <ParticleNetwork particleCount={particleCount} />}
				<div className='relative z-10 min-h-svh'>{children}</div>
			</SplashCursor>
		</main>
	);
}
