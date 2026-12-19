import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  Calendar,
  CalendarPlus,
  Check,
  ChevronDown,
  Clock,
  Copy,
  Heart,
  KeyRound,
  MapPin,
  Menu,
  Plane,
  RotateCcw,
  Shirt,
  Sparkles,
  Sun,
  Volume2,
  X,
} from 'lucide-react';
import { TropicalOceanEngine } from './three/TropicalOceanEngine';
import { TropicalSoundscape } from './audio/TropicalSoundscape';
import {
  LOVE_STORY,
  TRAVEL_ACCOMMODATIONS,
  TRAVEL_TIPS,
  WEDDING_CONFIG,
  WEDDING_EVENTS,
} from './data/weddingData';
import { WaveTransitionDivider } from './components/WaveTransitionDivider';
import { CountdownSection } from './components/CountdownSection';
import { GallerySection } from './components/GallerySection';
import { DestinationMap3D } from './components/DestinationMap3D';
import { RsvpSection } from './components/RsvpSection';
import { MusicPlayer } from './components/MusicPlayer';

gsap.registerPlugin(ScrollTrigger);

type IntroPhase = 'ocean' | 'approach' | 'card' | 'revealed' | 'complete';

export const App: React.FC = () => {
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<TropicalOceanEngine | null>(null);
  const pageRef = useRef<HTMLDivElement | null>(null);

  const soundscape = useMemo(() => new TropicalSoundscape(), []);
  const [musicPlaying, setMusicPlaying] = useState(false);

  const [introPhase, setIntroPhase] = useState<IntroPhase>('ocean');
  const [navVisible, setNavVisible] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [eventFilter, setEventFilter] = useState<'All' | 'Friday' | 'Saturday' | 'Sunday'>('All');
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  // Initialize Three.js Ocean + Intro Scene + GSAP ScrollTrigger Choreography
  useEffect(() => {
    const host = canvasHostRef.current;
    const page = pageRef.current;
    if (!host || !page) return;

    const engine = new TropicalOceanEngine(host, {
      onPhaseChange: (phase) => {
        setIntroPhase(phase);
      },
    });
    engineRef.current = engine;

    const ctx = gsap.context(() => {
      // Master scroll tracker driving depth-based camera movement & closing sunset lighting
      ScrollTrigger.create({
        trigger: page,
        start: 'top top',
        end: 'bottom bottom',
        scrub: true,
        onUpdate: (self) => {
          const scrollPos = self.scroll();
          engine.setScrollProgress(self.progress);
          setNavVisible(scrollPos > 140);
          // If visitor begins scrolling during the cinematic intro, smoothly unlock & blend into scroll mode
          if (scrollPos > 36) {
            engine.skipIntro();
          }
        },
      });

      // Reveal editorial blocks softly on scroll
      gsap.utils.toArray<HTMLElement>('.reveal-up').forEach((el) => {
        gsap.fromTo(
          el,
          { opacity: 0, y: 34 },
          {
            opacity: 1,
            y: 0,
            duration: 0.9,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: el,
              start: 'top 86%',
              once: true,
            },
          }
        );
      });
    }, page);

    return () => {
      ctx.revert();
      engine.dispose();
      engineRef.current = null;
      soundscape.dispose();
    };
  }, [soundscape]);

  const handleToggleMusic = useCallback(async () => {
    const playing = await soundscape.toggle();
    setMusicPlaying(playing);
  }, [soundscape]);

  const handleEnableMusic = useCallback(async () => {
    if (!soundscape.playing) {
      await soundscape.play();
      setMusicPlaying(true);
    }
  }, [soundscape]);

  const handleSkipIntro = () => {
    engineRef.current?.skipIntro();
    setIntroPhase('complete');
  };

  const handleReplayIntro = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setTimeout(() => {
      engineRef.current?.playIntro();
    }, 350);
  };

  const handleWaveCrestCross = useCallback(() => {
    engineRef.current?.triggerWaveImpulse(0.72);
  }, []);

  const handleCopyCode = (code: string) => {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2200);
  };

  const handleDownloadIcs = () => {
    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//CamilaAndJulian//ParadiseFoundWedding//EN',
      'BEGIN:VEVENT',
      'UID:camila-julian-20270612@paradise-found',
      'DTSTAMP:20261219T000000Z',
      'DTSTART:20270612T231500Z',
      'DTEND:20270613T060000Z',
      'SUMMARY:Camila & Julian Wedding — Paradise Found',
      'LOCATION:Casa del Mar Sanctuary, Playa Conchal, Guanacaste, Costa Rica',
      'DESCRIPTION:Tropical Black Tie beach ceremony at 5:15 PM CST followed by reception under the palms at Palapa del Mar.',
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');

    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'Camila-and-Julian-Wedding-2027.ics';
    link.click();
    URL.revokeObjectURL(url);
  };

  const visibleEvents =
    eventFilter === 'All'
      ? WEDDING_EVENTS
      : WEDDING_EVENTS.filter((e) => e.day === eventFilter);

  const introStatusText =
    introPhase === 'ocean'
      ? 'Sailing above the Guanacaste turquoise swells…'
      : introPhase === 'approach'
        ? 'A tropical coral bloom drifts along the coastal breeze…'
        : introPhase === 'card'
          ? 'Arriving at Playa Conchal shore…'
          : 'Your invitation awaits…';

  const introRevealed = introPhase === 'revealed' || introPhase === 'complete';

  return (
    <div ref={pageRef} className="wedding-app">
      {/* Persistent Full-Screen 3D Ocean, Palms, Flowers, Sunset & Beach Card Canvas */}
      <div ref={canvasHostRef} id="ocean-canvas-host" aria-hidden="true" />

      {/* Top Glassmorphic Wedding Navigation */}
      <header className={`site-header ${navVisible ? 'is-scrolled' : ''}`}>
        <div className="nav-inner">
          <a href="#hero" className="nav-brand" aria-label="Camila and Julian Wedding Home">
            <span className="monogram-badge">{WEDDING_CONFIG.monogram}</span>
            <span className="brand-text">Paradise Found</span>
          </a>

          <nav className="nav-links" aria-label="Primary wedding navigation">
            <a href="#invitation">Invitation</a>
            <a href="#story">Our Story</a>
            <a href="#events">Events</a>
            <a href="#gallery">Gallery</a>
            <a href="#venue">Venue &amp; Map</a>
            <a href="#travel">Travel</a>
            <a href="#rsvp" className="nav-rsvp-pill">
              RSVP
            </a>
          </nav>

          <div className="nav-actions">
            <button
              type="button"
              className="nav-replay-btn"
              onClick={handleReplayIntro}
              title="Replay 3D Ocean Intro"
            >
              <RotateCcw size={14} />
              <span>3D Intro</span>
            </button>
            <button
              type="button"
              className="nav-mobile-toggle"
              aria-label="Open navigation menu"
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen((v) => !v)}
            >
              {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="mobile-nav-drawer">
            <a href="#invitation" onClick={() => setMobileMenuOpen(false)}>Invitation</a>
            <a href="#story" onClick={() => setMobileMenuOpen(false)}>Our Story</a>
            <a href="#events" onClick={() => setMobileMenuOpen(false)}>Weekend Events</a>
            <a href="#countdown" onClick={() => setMobileMenuOpen(false)}>Countdown</a>
            <a href="#gallery" onClick={() => setMobileMenuOpen(false)}>Photo Gallery</a>
            <a href="#venue" onClick={() => setMobileMenuOpen(false)}>Venue &amp; 3D Map</a>
            <a href="#travel" onClick={() => setMobileMenuOpen(false)}>Accommodation &amp; Travel</a>
            <a href="#rsvp" className="btn-primary" onClick={() => setMobileMenuOpen(false)}>
              RSVP Now
            </a>
          </div>
        )}
      </header>

      <main>
        {/* SECTION 1: CINEMATIC BEACH HERO & 3D INTRO OVERLAY */}
        <section id="hero" className="hero-stage" aria-label="Cinematic Ocean Wedding Hero">
          {!introRevealed && (
            <div className="intro-hud">
              <div className="intro-caption-pill">
                <Sparkles size={14} />
                <span>{introStatusText}</span>
              </div>
              <div className="intro-hud-controls">
                {!musicPlaying && (
                  <button type="button" className="hud-ghost-btn" onClick={handleEnableMusic}>
                    <Volume2 size={14} />
                    <span>Sound On</span>
                  </button>
                )}
                <button type="button" className="hud-ghost-btn" onClick={handleSkipIntro}>
                  Skip Intro
                </button>
              </div>
            </div>
          )}

          <div className={`hero-overlay ${introRevealed ? 'is-visible' : ''}`}>
            <div className="hero-header-badge">
              <span>{WEDDING_CONFIG.themeTitle}</span>
              <span className="dot-sep">·</span>
              <span>{WEDDING_CONFIG.themeSubtitle}</span>
            </div>

            <div className="hero-bottom-dock">
              <div className="hero-title-glass">
                <p className="hero-meta">
                  {WEDDING_CONFIG.dateDisplay} · {WEDDING_CONFIG.destinationShort}
                </p>
                <h1 className="hero-couple-name">{WEDDING_CONFIG.coupleNames}</h1>
                <p className="hero-subnote">
                  Tap the 3D invitation on the shoreline to open or close, or scroll beneath the waves to explore our weekend.
                </p>
                <div className="hero-cta-row">
                  <a href="#invitation" className="btn-primary">
                    <span>Open Invitation</span>
                    <ChevronDown size={16} />
                  </a>
                  <a href="#rsvp" className="btn-secondary">
                    RSVP by {WEDDING_CONFIG.rsvpDeadline}
                  </a>
                  {!musicPlaying && (
                    <button
                      type="button"
                      className="btn-sound-chip"
                      onClick={handleEnableMusic}
                    >
                      <Volume2 size={15} />
                      <span>Play Ocean Music</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        <WaveTransitionDivider variant="turquoise-to-sand" onCrestCross={handleWaveCrestCross} />

        {/* SECTION 2: COUPLE INVITATION */}
        <section id="invitation" className="section-block invitation-section" aria-labelledby="invitation-heading">
          <div className="container">
            <article className="invitation-suite reveal-up">
              <div className="suite-border-inner">
                <div className="suite-palm-emblem" aria-hidden="true">
                  <Sun size={22} />
                </div>
                <p className="eyebrow">Together With Their Families</p>
                <h2 id="invitation-heading" className="suite-names">
                  <span>{WEDDING_CONFIG.partnerOne}</span>
                  <em>&amp;</em>
                  <span>{WEDDING_CONFIG.partnerTwo}</span>
                </h2>
                <p className="suite-theme-tag">
                  Paradise Found — Our Forever Begins Here
                </p>
                <p className="suite-body">
                  Joyfully invite you to share in a sunlit weekend of vows by the Pacific surf, candlelit coastal dining beneath coconut palms, and dancing under the Guanacaste stars.
                </p>

                <div className="suite-details-row">
                  <div className="suite-detail-item">
                    <Calendar size={18} />
                    <strong>Saturday, {WEDDING_CONFIG.dateDisplay}</strong>
                    <span>Ceremony at 5:15 PM · Reception Follows</span>
                  </div>
                  <div className="suite-detail-item">
                    <MapPin size={18} />
                    <strong>Casa del Mar Sanctuary</strong>
                    <span>Playa Conchal · Guanacaste, Costa Rica</span>
                  </div>
                  <div className="suite-detail-item">
                    <Shirt size={18} />
                    <strong>{WEDDING_CONFIG.dressCodeTitle}</strong>
                    <span>Silk, fine linen &amp; sand-friendly footwear</span>
                  </div>
                </div>

                <div className="suite-actions">
                  <a href="#rsvp" className="btn-primary">
                    Kindly RSVP Online
                  </a>
                  <button type="button" className="btn-secondary" onClick={handleDownloadIcs}>
                    <CalendarPlus size={16} />
                    <span>Add to Calendar</span>
                  </button>
                </div>
              </div>
            </article>
          </div>
        </section>

        {/* SECTION 3: LOVE STORY */}
        <section id="story" className="section-block story-section" aria-labelledby="story-heading">
          <div className="container">
            <div className="section-head reveal-up">
              <p className="eyebrow">From Lisbon to the Pacific Shore</p>
              <h2 id="story-heading" className="section-title">
                Our Love Story
              </h2>
              <p className="section-lead">
                Six years, four time zones, and countless ocean horizons that carried us straight to Playa Conchal.
              </p>
            </div>

            <div className="story-timeline">
              {LOVE_STORY.map((chapter, idx) => (
                <article key={chapter.id} className="story-card reveal-up">
                  <div className="story-index">0{idx + 1}</div>
                  <div className="story-meta">
                    <span className="story-year">{chapter.year}</span>
                    <span className="story-loc">{chapter.location}</span>
                  </div>
                  <h3>{chapter.title}</h3>
                  <p className="story-narrative">{chapter.narrative}</p>
                  <blockquote className="story-quote">{chapter.quote}</blockquote>
                </article>
              ))}
            </div>
          </div>
        </section>

        <WaveTransitionDivider variant="sand-to-palm" onCrestCross={handleWaveCrestCross} />

        {/* SECTION 4: BEACH WEDDING EVENTS */}
        <section id="events" className="section-block events-section" aria-labelledby="events-heading">
          <div className="container">
            <div className="section-head reveal-up">
              <p className="eyebrow">Three Days Beneath the Palms</p>
              <h2 id="events-heading" className="section-title">
                Beach Wedding Events
              </h2>
              <p className="section-lead">
                Every gathering unfolds steps from the turquoise water. Filter by day to plan your weekend wardrobe and shuttle timings.
              </p>

              <div className="filter-pills" role="tablist" aria-label="Filter wedding weekend events by day">
                {(['All', 'Friday', 'Saturday', 'Sunday'] as const).map((day) => (
                  <button
                    key={day}
                    type="button"
                    role="tab"
                    aria-selected={eventFilter === day}
                    className={`filter-pill ${eventFilter === day ? 'is-active' : ''}`}
                    onClick={() => setEventFilter(day)}
                  >
                    {day === 'All' ? 'Full Weekend' : day}
                  </button>
                ))}
              </div>
            </div>

            <div className="events-grid">
              {visibleEvents.map((ev) => (
                <article key={ev.id} className={`event-card accent-${ev.accentColor} reveal-up`}>
                  <div className="event-day-ribbon">
                    <span>{ev.day}</span>
                    <small>{ev.date}</small>
                  </div>

                  <h3>{ev.title}</h3>
                  <p className="event-subtitle">{ev.subtitle}</p>

                  <div className="event-meta-list">
                    <div>
                      <Clock size={15} />
                      <span>{ev.time}</span>
                    </div>
                    <div>
                      <MapPin size={15} />
                      <span>{ev.location}</span>
                    </div>
                    <div>
                      <Shirt size={15} />
                      <span>{ev.attire}</span>
                    </div>
                  </div>

                  <p className="event-desc">{ev.description}</p>

                  <ul className="event-highlights">
                    {ev.highlights.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>

                  <div className="event-shuttle-note">
                    <strong>Guest Shuttle:</strong> {ev.shuttle}
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* SECTION 5: COUNTDOWN */}
        <CountdownSection />

        {/* SECTION 6: PHOTO GALLERY */}
        <GallerySection />

        <WaveTransitionDivider variant="turquoise-to-sand" onCrestCross={handleWaveCrestCross} />

        {/* SECTION 7: VENUE AND LOCATION + INTERACTIVE 3D DESTINATION MAP */}
        <section id="venue" className="section-block venue-section" aria-labelledby="venue-heading">
          <div className="container">
            <div className="section-head reveal-up">
              <p className="eyebrow">Playa Conchal · Guanacaste Peninsula</p>
              <h2 id="venue-heading" className="section-title">
                Venue &amp; Interactive 3D Coastline Map
              </h2>
              <p className="section-lead">
                Explore the coastal elevation of Casa del Mar Sanctuary, our ceremony shore, cliffside welcome terrace, guest villas, and the scenic shuttle route from Liberia Airport.
              </p>
            </div>

            <div className="reveal-up">
              <DestinationMap3D />
            </div>

            <div className="venue-highlights-strip reveal-up">
              <div className="venue-mini-card">
                <Sun size={20} />
                <div>
                  <strong>Sunset Vows Alignment</strong>
                  <p>Playa Conchal faces west across the Pacific—guaranteeing golden sunset light behind our floral arch at 5:54 PM.</p>
                </div>
              </div>
              <div className="venue-mini-card">
                <Sparkles size={20} />
                <div>
                  <strong>Crushed Shell Shoreline</strong>
                  <p>Instead of volcanic dust, Playa Conchal’s beach is silky white-beige crushed seashell sand that stays cool barefoot.</p>
                </div>
              </div>
              <div className="venue-mini-card">
                <Heart size={20} />
                <div>
                  <strong>Private Sanctuary Access</strong>
                  <p>All wedding spaces are reserved exclusively for Camila &amp; Julian’s guests with private buggies connecting every terrace.</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 8: ACCOMMODATION AND TRAVEL INFORMATION */}
        <section id="travel" className="section-block travel-section" aria-labelledby="travel-heading">
          <div className="container">
            <div className="section-head reveal-up">
              <p className="eyebrow">Wedding Guest Lodging &amp; Arrival Guide</p>
              <h2 id="travel-heading" className="section-title">
                Accommodation &amp; Travel Information
              </h2>
              <p className="section-lead">
                We have arranged dedicated wedding guest villa blocks and complimentary private airport transfers exclusively for our wedding celebration guests.
              </p>
            </div>

            <div className="travel-blocks-grid">
              {TRAVEL_ACCOMMODATIONS.map((stay) => (
                <article key={stay.id} className="travel-card reveal-up">
                  <span className="travel-tag">{stay.tag}</span>
                  <h3>{stay.name}</h3>
                  <p className="travel-dist">
                    <MapPin size={14} /> {stay.distance}
                  </p>
                  <p className="travel-desc">{stay.description}</p>
                  <ul className="travel-amenities">
                    {stay.amenities.map((am) => (
                      <li key={am}>{am}</li>
                    ))}
                  </ul>
                  <div className="travel-code-bar">
                    <div>
                      <small>Wedding Guest Block Code</small>
                      <strong>
                        <KeyRound size={14} /> {stay.code}
                      </strong>
                    </div>
                    <button
                      type="button"
                      className="copy-code-btn"
                      onClick={() => handleCopyCode(stay.code)}
                    >
                      {copiedCode === stay.code ? <Check size={15} /> : <Copy size={15} />}
                      <span>{copiedCode === stay.code ? 'Copied' : 'Copy Code'}</span>
                    </button>
                  </div>
                  <p className="travel-rate-note">{stay.rateNote}</p>
                </article>
              ))}
            </div>

            <div className="travel-tips-grid reveal-up">
              {TRAVEL_TIPS.map((tip) => (
                <div key={tip.title} className="travel-tip-card">
                  <h4>
                    <Plane size={15} />
                    <span>{tip.title}</span>
                  </h4>
                  <p>{tip.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* SECTION 9: RSVP */}
        <RsvpSection />

        <WaveTransitionDivider variant="palm-to-sunset" onCrestCross={handleWaveCrestCross} />

        {/* SECTION 11: CLOSING SUNSET SCENE */}
        <section id="closing-sunset" className="closing-sunset-stage" aria-label="Closing Sunset Scene">
          <div className="container">
            <div className="closing-sunset-card reveal-up">
              <p className="eyebrow eyebrow-sunset">June 12, 2027 · Playa Conchal</p>
              <h2 className="closing-title">
                Our Forever Begins Here
              </h2>
              <p className="closing-names">Camila &amp; Julian</p>
              <p className="closing-copy">
                As the Pacific sun dips beneath the palms, we cannot wait to welcome you barefoot on the sand with chilled champagne, warm ocean air, and a night we will remember forever.
              </p>

              <div className="closing-actions">
                <a href="#rsvp" className="btn-primary">
                  Confirm Your RSVP
                </a>
                <button type="button" className="btn-secondary" onClick={handleReplayIntro}>
                  <RotateCcw size={15} />
                  <span>Replay 3D Ocean Intro</span>
                </button>
                <button type="button" className="btn-sound-chip" onClick={handleToggleMusic}>
                  <Volume2 size={15} />
                  <span>{musicPlaying ? 'Pause Coastal Music' : 'Listen to Sunset Theme'}</span>
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="wedding-footer">
        <p>
          Camila Reyes &amp; Julian Mercer · Paradise Found · Playa Conchal, Guanacaste, Costa Rica ·{' '}
          <a href={`mailto:${WEDDING_CONFIG.conciergeEmail}`}>{WEDDING_CONFIG.conciergeEmail}</a>
        </p>
      </footer>

      {/* SECTION 10: FLOATING BACKGROUND MUSIC DOCK */}
      <MusicPlayer
        soundscape={soundscape}
        isPlaying={musicPlaying}
        onTogglePlay={handleToggleMusic}
      />
    </div>
  );
};

export default App;
