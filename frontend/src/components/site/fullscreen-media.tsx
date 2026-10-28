'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface VideoSource { src: string; type: string }
export interface MediaVariant { sources: VideoSource[]; poster: string }

interface Props {
  /** Used on wide screens (and as the default). */
  landscape: MediaVariant;
  /** Used when the viewport is taller than it is wide (phones, portrait tablets). */
  portrait?: MediaVariant;
  /** `cover` fills the box and crops; `contain` keeps the whole artwork visible. */
  fit?: 'cover' | 'contain';
  /** Placement of the pause/play button. */
  controlClassName?: string;
  /** Pause button colours for dark or light backgrounds. */
  controlTone?: 'light' | 'dark';
  /**
   * Shown instead of the media when the animation files are not present. They are kept private (not in git), so a fresh
   * clone or a server that has not received them yet must still render a sensible page rather than a broken image.
   */
  fallback?: React.ReactNode;
}

type NetworkInformation = { saveData?: boolean; effectiveType?: string };

/**
 * Full-bleed looping animation that is cheap by default:
 *  - the small poster image is part of the server HTML, so it paints instantly (this is the LCP element);
 *  - the video is mounted only after hydration, and NOT at all for reduced-motion, data-saver or 2G users
 *    (they get the poster plus a Play button);
 *  - the right file is chosen for the screen shape (desktop 16:9 vs portrait phone), webm first, mp4 for older Safari/iOS;
 *  - a pause/play control is always available (WCAG 2.2.2: auto-playing motion longer than 5s must be pausable).
 * The media itself is decorative: the page text carries the meaning, so it is hidden from assistive technology.
 */
export function FullscreenMedia({ landscape, portrait, fit = 'cover', controlClassName, controlTone = 'light', fallback }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const posterRef = useRef<HTMLImageElement>(null);
  const [posterFailed, setPosterFailed] = useState(false);

  // A server-rendered <img> can fail before React attaches onError, so also check once mounted
  useEffect(() => {
    const img = posterRef.current;
    if (img && img.complete && img.naturalWidth === 0) setPosterFailed(true);
  }, []);
  const [isPortrait, setIsPortrait] = useState(false);
  const [wantVideo, setWantVideo] = useState(false);
  const [ready, setReady] = useState(false);
  const [paused, setPaused] = useState(false);

  // Screen shape: follows rotation / window resize
  useEffect(() => {
    const mq = window.matchMedia('(orientation: portrait)');
    const update = () => setIsPortrait(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  // Decide once, after hydration, whether to autoplay
  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const conn = (navigator as Navigator & { connection?: NetworkInformation }).connection;
    const saveData = !!conn?.saveData;
    const slow = /(^|-)2g$/.test(conn?.effectiveType ?? '');
    if (reduce || saveData || slow) {
      setPaused(true); // poster only; the button lets the visitor opt in
      return;
    }
    setWantVideo(true);
  }, []);

  const variant = isPortrait && portrait ? portrait : landscape;
  useEffect(() => setReady(false), [variant.poster]);

  const toggle = useCallback(() => {
    if (!wantVideo) { setWantVideo(true); setPaused(false); return; }
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) void v.play().catch(() => setPaused(true));
    else v.pause();
  }, [wantVideo]);

  const fitClass = fit === 'cover' ? 'object-cover' : 'object-contain';
  const tone = controlTone === 'light' ? 'bg-black/55 text-white hover:bg-black/75' : 'bg-white/90 text-apex-obsidian ring-1 ring-black/10 hover:bg-white';

  return (
    <div className="absolute inset-0 overflow-hidden" aria-hidden={false}>
      <picture>
        {portrait && <source media="(orientation: portrait)" srcSet={portrait.poster} type="image/webp" />}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img ref={posterRef} src={landscape.poster} alt="" aria-hidden="true" fetchPriority="high" decoding="async" onError={() => setPosterFailed(true)} className={cn('absolute inset-0 h-full w-full', fitClass, posterFailed && 'hidden')} />
      </picture>

      {posterFailed && fallback && <div aria-hidden="true" className="absolute inset-0 z-10 flex items-center justify-center p-6 text-center">{fallback}</div>}

      {wantVideo && !posterFailed && (
        <video
          key={variant.poster}
          ref={videoRef}
          className={cn('absolute inset-0 h-full w-full transition-opacity duration-500', fitClass, ready ? 'opacity-100' : 'opacity-0')}
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          aria-hidden="true"
          tabIndex={-1}
          disablePictureInPicture
          disableRemotePlayback
          onPlaying={() => { setReady(true); setPaused(false); }}
          onPause={() => setPaused(true)}
          onPlay={() => setPaused(false)}
          onError={() => setReady(false)}
        >
          {variant.sources.map((s) => <source key={s.src} src={s.src} type={s.type} />)}
        </video>
      )}

      {!posterFailed && <button
        type="button"
        onClick={toggle}
        aria-pressed={paused}
        aria-label={paused ? 'Play background animation' : 'Pause background animation'}
        className={cn('absolute z-20 inline-flex h-11 w-11 items-center justify-center rounded-full backdrop-blur transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-apex-gold', tone, controlClassName ?? 'right-4 top-4')}
      >
        {paused ? <Play className="h-5 w-5" aria-hidden /> : <Pause className="h-5 w-5" aria-hidden />}
      </button>}
    </div>
  );
}
