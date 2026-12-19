import React, { useState } from 'react';
import { Music, Pause, Play, Volume2, VolumeX, Waves } from 'lucide-react';
import { TropicalSoundscape } from '../audio/TropicalSoundscape';

interface MusicPlayerProps {
  soundscape: TropicalSoundscape;
  isPlaying: boolean;
  onTogglePlay: () => void;
}

export const MusicPlayer: React.FC<MusicPlayerProps> = ({
  soundscape,
  isPlaying,
  onTogglePlay,
}) => {
  const [expanded, setExpanded] = useState(false);
  const [oceanOn, setOceanOn] = useState(true);
  const [melodyOn, setMelodyOn] = useState(true);

  const handleToggleOcean = () => {
    const active = soundscape.toggleOceanSurf();
    setOceanOn(active);
  };

  const handleToggleMelody = () => {
    const active = soundscape.toggleMusicLayer();
    setMelodyOn(active);
  };

  return (
    <aside className={`music-dock ${isPlaying ? 'is-playing' : ''}`} aria-label="Wedding Background Music">
      {expanded && (
        <div className="music-drawer">
          <div className="music-drawer-head">
            <span className="music-tag">Soundtrack</span>
            <strong>Guanacaste Twilight Suite</strong>
            <small>Acoustic Island Harp &amp; Pacific Surf</small>
          </div>
          <div className="music-layer-toggles">
            <button
              type="button"
              className={`layer-btn ${melodyOn ? 'is-on' : ''}`}
              onClick={handleToggleMelody}
            >
              <Music size={14} />
              <span>Acoustic Chords</span>
            </button>
            <button
              type="button"
              className={`layer-btn ${oceanOn ? 'is-on' : ''}`}
              onClick={handleToggleOcean}
            >
              <Waves size={14} />
              <span>Ocean Surf</span>
            </button>
          </div>
        </div>
      )}

      <div className="music-pill">
        <button
          type="button"
          className="music-play-btn"
          onClick={onTogglePlay}
          aria-label={isPlaying ? 'Pause wedding background music' : 'Play wedding background music'}
        >
          {isPlaying ? <Pause size={16} /> : <Play size={16} />}
        </button>

        <button
          type="button"
          className="music-meta-btn"
          onClick={() => setExpanded((prev) => !prev)}
          aria-expanded={expanded}
        >
          <span className="music-bars" aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
          </span>
          <span className="music-title-text">
            {isPlaying ? 'Island Music · Playing' : 'Play Coastal Music'}
          </span>
          {isPlaying ? <Volume2 size={14} /> : <VolumeX size={14} />}
        </button>
      </div>
    </aside>
  );
};
