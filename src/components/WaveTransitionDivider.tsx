import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

interface WaveTransitionDividerProps {
  variant?: 'turquoise-to-sand' | 'sand-to-palm' | 'palm-to-sunset';
  onCrestCross?: () => void;
}

export const WaveTransitionDivider: React.FC<WaveTransitionDividerProps> = ({
  variant = 'turquoise-to-sand',
  onCrestCross,
}) => {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const backWaveRef = useRef<SVGPathElement | null>(null);
  const frontWaveRef = useRef<SVGPathElement | null>(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    const back = backWaveRef.current;
    const front = frontWaveRef.current;
    if (!wrap || !back || !front) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        back,
        { xPercent: -6 },
        {
          xPercent: 6,
          ease: 'none',
          scrollTrigger: {
            trigger: wrap,
            start: 'top bottom',
            end: 'bottom top',
            scrub: 0.8,
          },
        }
      );

      gsap.fromTo(
        front,
        { xPercent: 5 },
        {
          xPercent: -7,
          ease: 'none',
          scrollTrigger: {
            trigger: wrap,
            start: 'top bottom',
            end: 'bottom top',
            scrub: 0.6,
            onEnter: () => onCrestCross?.(),
            onEnterBack: () => onCrestCross?.(),
          },
        }
      );
    }, wrap);

    return () => ctx.revert();
  }, [onCrestCross]);

  const colors =
    variant === 'turquoise-to-sand'
      ? { back: 'rgba(31, 157, 155, 0.42)', front: 'rgba(235, 215, 181, 0.92)', foam: '#FAF4E8' }
      : variant === 'sand-to-palm'
        ? { back: 'rgba(239, 142, 121, 0.34)', front: 'rgba(49, 92, 72, 0.35)', foam: '#EBD7B5' }
        : { back: 'rgba(232, 163, 109, 0.45)', front: 'rgba(239, 142, 121, 0.55)', foam: '#FFF3E0' };

  return (
    <div ref={wrapRef} className="wave-transition" aria-hidden="true">
      <svg viewBox="0 0 1440 130" preserveAspectRatio="none" className="wave-transition-svg">
        <path
          ref={backWaveRef}
          d="M-120,64 C160,12 380,112 720,56 C1060,0 1260,104 1560,48 L1560,135 L-120,135 Z"
          fill={colors.back}
        />
        <path
          ref={frontWaveRef}
          d="M-120,84 C190,126 420,24 760,78 C1080,126 1300,32 1560,72 L1560,135 L-120,135 Z"
          fill={colors.front}
        />
        <path
          d="M-40,84 C230,118 460,28 760,78 C1060,124 1280,36 1480,72"
          fill="none"
          stroke={colors.foam}
          strokeWidth="2.2"
          strokeOpacity="0.65"
        />
      </svg>
    </div>
  );
};
