import React, { useEffect, useState } from 'react';
import { WEDDING_CONFIG } from '../data/weddingData';

interface TimeLeft {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

function calculateRemaining(targetIso: string): TimeLeft {
  const target = new Date(targetIso).getTime();
  const now = Date.now();
  const diff = Math.max(0, target - now);

  return {
    days: Math.floor(diff / (1000 * 60 * 60 * 24)),
    hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
    minutes: Math.floor((diff / (1000 * 60)) % 60),
    seconds: Math.floor((diff / 1000) % 60),
  };
}

export const CountdownSection: React.FC = () => {
  const [timeLeft, setTimeLeft] = useState<TimeLeft>(() =>
    calculateRemaining(WEDDING_CONFIG.ceremonyIso)
  );

  useEffect(() => {
    const timer = window.setInterval(() => {
      setTimeLeft(calculateRemaining(WEDDING_CONFIG.ceremonyIso));
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const units = [
    { label: 'Days', value: String(timeLeft.days).padStart(3, '0') },
    { label: 'Hours', value: String(timeLeft.hours).padStart(2, '0') },
    { label: 'Minutes', value: String(timeLeft.minutes).padStart(2, '0') },
    { label: 'Seconds', value: String(timeLeft.seconds).padStart(2, '0') },
  ];

  return (
    <section id="countdown" className="section-block countdown-section" aria-labelledby="countdown-heading">
      <div className="container">
        <div className="countdown-arch reveal-up">
          <p className="eyebrow eyebrow-sunset">Counting Every Tide</p>
          <h2 id="countdown-heading" className="section-title">
            Until We Meet Under the Palms
          </h2>
          <p className="countdown-date-line">
            Saturday, {WEDDING_CONFIG.dateDisplay} · 5:15 PM CST · {WEDDING_CONFIG.destinationShort}
          </p>

          <div className="countdown-grid" role="timer" aria-live="polite">
            {units.map((u) => (
              <div key={u.label} className="countdown-cell">
                <span className="countdown-num">{u.value}</span>
                <span className="countdown-label">{u.label}</span>
              </div>
            ))}
          </div>

          <a href="#rsvp" className="btn-primary countdown-cta">
            Confirm Your Attendance
          </a>
        </div>
      </div>
    </section>
  );
};
