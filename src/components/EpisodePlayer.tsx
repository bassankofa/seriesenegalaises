import React, { useEffect, useRef, useState } from 'react';
import {
  Heart,
  Maximize2,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { EpisodeItem, SeriesItem } from '../types';
import { ResilientImage } from './ResilientImage';

interface EpisodePlayerProps {
  series: SeriesItem;
  episode: EpisodeItem;
  onLikeEpisode: (episodeId: string) => void;
  onViewEpisode: (episodeId: string) => void;
}

function formatTime(totalSeconds: number): string {
  const sec = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const EpisodePlayer: React.FC<EpisodePlayerProps> = ({
  series,
  episode,
  onLikeEpisode,
  onViewEpisode,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const pulseTimerRef = useRef<number | null>(null);
  const countedViewForId = useRef<string | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);

  const hasNativeVideo = Boolean(episode.videoUrl && episode.videoUrl.trim().length > 0);
  const duration = episode.durationSeconds || 1800;

  useEffect(() => {
    setIsPlaying(false);
    setCurrentTime(0);
    if (pulseTimerRef.current) {
      window.clearInterval(pulseTimerRef.current);
      pulseTimerRef.current = null;
    }
  }, [episode.id]);

  // Simulated stream clock when episode has no external MP4 URL
  useEffect(() => {
    if (hasNativeVideo || !isPlaying) return;
    const timer = window.setInterval(() => {
      setCurrentTime((prev) => (prev + 1 >= duration ? 0 : prev + 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [hasNativeVideo, isPlaying, duration]);

  // Gentle optional West-African pentatonic kora-inspired tone when unmuted on canvas player
  useEffect(() => {
    if (hasNativeVideo || !isPlaying || isMuted) {
      if (pulseTimerRef.current) {
        window.clearInterval(pulseTimerRef.current);
        pulseTimerRef.current = null;
      }
      return;
    }

    const notes = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25];
    let step = 0;

    const playPluck = () => {
      try {
        if (!audioCtxRef.current) {
          audioCtxRef.current = new AudioContext();
        }
        const ctx = audioCtxRef.current;
        if (ctx.state === 'suspended') {
          void ctx.resume();
        }
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.value = notes[step % notes.length];
        step += 1;

        gain.gain.setValueAtTime(0.001, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.05, ctx.currentTime + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.75);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.8);
      } catch {
        // Ignore audio context restriction errors
      }
    };

    playPluck();
    pulseTimerRef.current = window.setInterval(playPluck, 900);

    return () => {
      if (pulseTimerRef.current) {
        window.clearInterval(pulseTimerRef.current);
        pulseTimerRef.current = null;
      }
    };
  }, [hasNativeVideo, isPlaying, isMuted]);

  const registerPlay = () => {
    if (countedViewForId.current !== episode.id) {
      countedViewForId.current = episode.id;
      onViewEpisode(episode.id);
    }
  };

  const togglePlay = () => {
    if (hasNativeVideo && videoRef.current) {
      if (videoRef.current.paused) {
        void videoRef.current.play();
        setIsPlaying(true);
        registerPlay();
      } else {
        videoRef.current.pause();
        setIsPlaying(false);
      }
      return;
    }

    const nextState = !isPlaying;
    setIsPlaying(nextState);
    if (nextState) {
      registerPlay();
    }
  };

  const seekBy = (delta: number) => {
    if (hasNativeVideo && videoRef.current) {
      videoRef.current.currentTime = Math.max(
        0,
        Math.min(videoRef.current.duration || duration, videoRef.current.currentTime + delta)
      );
      return;
    }
    setCurrentTime((prev) => Math.max(0, Math.min(duration, prev + delta)));
  };

  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (document.fullscreenElement) {
      void document.exitFullscreen();
    } else {
      void containerRef.current.requestFullscreen();
    }
  };

  const progressPercent = Math.min(100, (currentTime / duration) * 100);

  return (
    <div className="space-y-4">
      <div
        ref={containerRef}
        className="relative aspect-video w-full overflow-hidden rounded-2xl border border-white/10 bg-black shadow-2xl"
      >
        {hasNativeVideo ? (
          <video
            ref={videoRef}
            src={episode.videoUrl}
            poster={series.backdropUrl || series.posterUrl}
            muted={isMuted}
            onTimeUpdate={() => {
              if (videoRef.current) {
                setCurrentTime(videoRef.current.currentTime);
              }
            }}
            onPlay={() => {
              setIsPlaying(true);
              registerPlay();
            }}
            onPause={() => setIsPlaying(false)}
            className="h-full w-full object-cover"
            playsInline
          />
        ) : (
          <div className="relative h-full w-full overflow-hidden">
            <ResilientImage
              src={series.backdropUrl || series.posterUrl}
              alt={`${series.title} — ${episode.title}`}
              fallbackTitle={series.title}
              className={`h-full w-full object-cover transition-transform duration-[2500ms] ease-out ${
                isPlaying ? 'scale-105' : 'scale-100'
              }`}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-black/40" />

            <div className="absolute inset-x-0 bottom-20 px-6 text-center">
              <p className="mx-auto max-w-2xl rounded-lg bg-black/75 px-4 py-2 text-sm font-medium text-[#F5F3EE] backdrop-blur-sm sm:text-base">
                {episode.subtitleSample}
              </p>
            </div>
          </div>
        )}

        {!isPlaying && (
          <button
            type="button"
            onClick={togglePlay}
            aria-label={`Lire ${episode.title}`}
            className="absolute inset-0 flex items-center justify-center bg-black/25 transition-colors hover:bg-black/15"
          >
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-amber-500 text-zinc-950 shadow-xl transition-transform hover:scale-105">
              <Play className="ml-1 h-7 w-7 fill-current" />
            </span>
          </button>
        )}

        {/* Controls Bar */}
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/95 via-black/80 to-transparent px-4 pb-3 pt-8">
          <input
            type="range"
            min={0}
            max={duration}
            value={currentTime}
            onChange={(e) => {
              const target = Number(e.target.value);
              setCurrentTime(target);
              if (hasNativeVideo && videoRef.current) {
                videoRef.current.currentTime = target;
              }
            }}
            aria-label="Progression de l’épisode"
            className="h-1.5 w-full cursor-pointer accent-amber-500"
            style={{
              background: `linear-gradient(to right, #F59E0B ${progressPercent}%, rgba(255,255,255,0.2) ${progressPercent}%)`,
            }}
          />

          <div className="mt-2 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1 sm:gap-2">
              <button
                type="button"
                onClick={togglePlay}
                aria-label={isPlaying ? 'Mettre en pause' : 'Lire'}
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-white hover:bg-white/10"
              >
                {isPlaying ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}
              </button>

              <button
                type="button"
                onClick={() => seekBy(-10)}
                aria-label="Reculer de 10 secondes"
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-zinc-300 hover:bg-white/10 hover:text-white"
              >
                <RotateCcw className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => seekBy(10)}
                aria-label="Avancer de 10 secondes"
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-zinc-300 hover:bg-white/10 hover:text-white"
              >
                <RotateCw className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => setIsMuted((m) => !m)}
                aria-label={isMuted ? 'Activer le son' : 'Couper le son'}
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-zinc-300 hover:bg-white/10 hover:text-white"
              >
                {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4 text-amber-400" />}
              </button>

              <span className="ml-1 text-xs font-medium text-zinc-300 tabular-nums">
                {formatTime(currentTime)} / {formatTime(duration)}
              </span>
            </div>

            <button
              type="button"
              onClick={toggleFullscreen}
              aria-label="Plein écran"
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-zinc-300 hover:bg-white/10 hover:text-white"
            >
              <Maximize2 className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Episode Metadata & Action Row */}
      <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-5 sm:flex-row sm:items-start">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-amber-400 tabular-nums">
            <span>{series.title}</span>
            <span aria-hidden="true">·</span>
            <span>Saison {episode.season}</span>
            <span aria-hidden="true">·</span>
            <span>Épisode {episode.episodeNumber}</span>
          </div>
          <h2 className="text-xl font-bold tracking-tight text-[#F5F3EE] sm:text-2xl">
            {episode.title}
          </h2>
          <p className="max-w-3xl text-sm leading-relaxed text-zinc-300">{episode.synopsis}</p>
          <div className="flex flex-wrap items-center gap-2 pt-1 text-xs text-zinc-400 tabular-nums">
            <span>{series.genre}</span>
            <span aria-hidden="true">·</span>
            <span>{series.language}</span>
            <span aria-hidden="true">·</span>
            <span>{episode.views.toLocaleString('fr-FR')} vues</span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onLikeEpisode(episode.id)}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-sm font-semibold text-[#F5F3EE] transition-colors hover:border-amber-500/40 hover:bg-amber-500/10 whitespace-nowrap shrink-0"
        >
          <Heart className="h-4 w-4 text-amber-400" aria-hidden="true" />
          <span className="tabular-nums">J’aime ({episode.likes.toLocaleString('fr-FR')})</span>
        </button>
      </div>
    </div>
  );
};
