/**
 * YouTube playback dressed in the site's own controls. The IFrame API is only
 * loaded once the visitor presses play.
 */
import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Captions, Maximize, Pause, Play, Volume2, VolumeX } from "lucide-react";
import { timecode } from "@/lib/church";
import type { Chapter } from "@shared/schema";

interface YTPlayer {
  playVideo(): void;
  pauseVideo(): void;
  seekTo(seconds: number, allowSeekAhead: boolean): void;
  getCurrentTime(): number;
  getDuration(): number;
  setPlaybackRate(rate: number): void;
  mute(): void;
  unMute(): void;
  loadModule(name: string): void;
  unloadModule(name: string): void;
  destroy(): void;
}

declare global {
  interface Window {
    YT?: { Player: new (el: HTMLElement, options: unknown) => YTPlayer };
    onYouTubeIframeAPIReady?: () => void;
  }
}

let apiPromise: Promise<void> | null = null;

function loadApi(): Promise<void> {
  if (window.YT?.Player) return Promise.resolve();
  apiPromise ??= new Promise((resolve, reject) => {
    const previous = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      previous?.();
      resolve();
    };
    const script = document.createElement("script");
    script.src = "https://www.youtube.com/iframe_api";
    script.onerror = () => {
      apiPromise = null;
      reject(new Error("YouTube could not be loaded"));
    };
    document.head.appendChild(script);
  });
  return apiPromise;
}

const RATES = [1, 1.25, 1.5, 2, 0.75];

export interface PlayerHandle {
  seek(seconds: number): void;
}

interface Props {
  videoId: string;
  title: string;
  poster: string;
  startSec?: number;
  endSec?: number | null;
  chapters?: Chapter[];
}

export const SermonPlayer = forwardRef<PlayerHandle, Props>(function SermonPlayer(
  { videoId, title, poster, startSec = 0, endSec, chapters = [] },
  ref,
) {
  const frameRef = useRef<HTMLDivElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<YTPlayer | null>(null);
  const pendingSeek = useRef<number | null>(null);

  const [started, setStarted] = useState(false);
  const [ready, setReady] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(startSec);
  const [duration, setDuration] = useState(endSec ?? 0);
  const [rate, setRate] = useState(1);
  const [muted, setMuted] = useState(false);
  const [captions, setCaptions] = useState(false);
  const [failed, setFailed] = useState(false);

  const end = endSec ?? duration;
  const span = Math.max(1, end - startSec);
  const progress = Math.min(1, Math.max(0, (time - startSec) / span));
  const current = [...chapters].reverse().find((c) => c.time <= time + 0.5);

  useEffect(() => {
    if (!started || !hostRef.current) return;
    let cancelled = false;
    const mount = document.createElement("div");
    hostRef.current.appendChild(mount);

    loadApi()
      .then(() => {
        if (cancelled || !window.YT) return;
        playerRef.current = new window.YT.Player(mount, {
          videoId,
          width: "100%",
          height: "100%",
          playerVars: {
            autoplay: 1,
            controls: 0,
            rel: 0,
            playsinline: 1,
            modestbranding: 1,
            start: Math.floor(pendingSeek.current ?? startSec),
            ...(endSec ? { end: endSec } : {}),
          },
          events: {
            onReady: () => {
              setReady(true);
              const total = playerRef.current?.getDuration() ?? 0;
              if (total) setDuration(endSec ?? total);
            },
            onStateChange: (e: { data: number }) => setPlaying(e.data === 1),
            onError: () => setFailed(true),
          },
        });
      })
      .catch(() => setFailed(true));

    return () => {
      cancelled = true;
      playerRef.current?.destroy();
      playerRef.current = null;
      hostRef.current?.replaceChildren();
      setReady(false);
      setPlaying(false);
    };
  }, [started, videoId, startSec, endSec]);

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => setTime(playerRef.current?.getCurrentTime() ?? 0), 500);
    return () => window.clearInterval(timer);
  }, [playing]);

  const seek = useCallback((seconds: number) => {
    setTime(seconds);
    if (playerRef.current && ready) {
      playerRef.current.seekTo(seconds, true);
      playerRef.current.playVideo();
    } else {
      pendingSeek.current = seconds;
      setStarted(true);
    }
  }, [ready]);

  useImperativeHandle(
    ref,
    () => ({
      seek(seconds: number) {
        frameRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
        seek(seconds);
      },
    }),
    [seek],
  );

  const toggle = () => {
    if (!started) return setStarted(true);
    if (!ready) return;
    if (playing) playerRef.current?.pauseVideo();
    else playerRef.current?.playVideo();
  };

  const cycleRate = () => {
    const next = RATES[(RATES.indexOf(rate) + 1) % RATES.length];
    setRate(next);
    playerRef.current?.setPlaybackRate(next);
  };

  const control = "serif italic text-sm bg-transparent border-0 p-0 cursor-pointer text-inherit disabled:opacity-40";

  return (
    <div ref={frameRef} className="relative aspect-video min-[861px]:aspect-[16/8] overflow-hidden bg-[#0C0A09] text-[#F3EBE2]">
      <div ref={hostRef} className="absolute inset-0 [&_iframe]:w-full [&_iframe]:h-full [&_iframe]:pointer-events-none" />
      {(!started || !ready) && <img src={poster} alt="" className="absolute inset-0 w-full h-full object-cover" />}
      <button type="button" onClick={toggle} aria-label={playing ? "Pause" : `Play ${title}`} className="absolute inset-0 w-full bg-transparent border-0 cursor-pointer">
        {!playing && (
          <motion.span
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            whileHover={{ scale: 1.08 }}
            className="absolute left-1/2 top-1/2 -ml-9 -mt-9 w-[72px] h-[72px] rounded-full bg-[rgba(243,235,226,0.94)] text-[#0C0A09] flex items-center justify-center"
          >
            <Play size={24} fill="currentColor" strokeWidth={0} />
          </motion.span>
        )}
      </button>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-b from-transparent from-55% to-[rgba(12,10,9,0.9)]" />

      {current && (
        <div className="pointer-events-none absolute left-5 top-[18px] eyebrow [text-shadow:0_1px_8px_rgba(0,0,0,0.9)]">
          Now · {timecode(current.time)}
          <br />
          <span className="serif italic normal-case tracking-normal text-[15px]">{current.title}</span>
        </div>
      )}
      {failed && (
        <p className="absolute inset-x-5 top-5 m-0 text-sm">
          This video could not be played here.{" "}
          <a className="underline" href={`https://youtu.be/${videoId}`} target="_blank" rel="noreferrer">
            Watch on YouTube
          </a>
        </p>
      )}

      <div className="absolute inset-x-5 bottom-4 flex flex-col gap-3">
        <div className="relative h-[18px] flex items-center">
          <div className="absolute inset-x-0 h-0.5 bg-[rgba(243,235,226,0.25)]" />
          <div className="absolute left-0 h-0.5 bg-[#F0561D]" style={{ width: `${progress * 100}%` }} />
          <input
            type="range"
            aria-label="Seek"
            min={startSec}
            max={Math.max(startSec + 1, end)}
            value={Math.floor(time)}
            disabled={!end}
            onChange={(e) => seek(Number(e.target.value))}
            className="absolute inset-0 w-full opacity-0 cursor-pointer"
          />
          {end > 0 &&
            chapters
              .filter((c) => c.time >= startSec && c.time <= end)
              .map((c) => (
                <button
                  key={c.time}
                  type="button"
                  title={c.title}
                  aria-label={`Jump to ${c.title}`}
                  onClick={() => seek(c.time)}
                  className="absolute top-0 w-[18px] h-[18px] -ml-[9px] flex items-center justify-center bg-transparent border-0 p-0 cursor-pointer"
                  style={{ left: `${((c.time - startSec) / span) * 100}%` }}
                >
                  <span className="w-0.5 h-2.5 bg-[#F3EBE2]" />
                </button>
              ))}
        </div>
        <div className="flex justify-between items-center text-xs gap-3">
          <div className="flex items-center gap-4">
            <button type="button" onClick={toggle} aria-label={playing ? "Pause" : "Play"} className="w-11 h-11 rounded-full border-0 bg-[#F3EBE2] text-[#0C0A09] flex items-center justify-center cursor-pointer">
              {playing ? <Pause size={16} fill="currentColor" strokeWidth={0} /> : <Play size={16} fill="currentColor" strokeWidth={0} />}
            </button>
            <span className="tabular-nums">
              {timecode(time - startSec)}
              {end > 0 && ` / ${timecode(span)}`}
            </span>
          </div>
          <div className="flex items-center gap-[18px]">
            <button type="button" className={control} disabled={!ready} onClick={cycleRate} aria-label="Playback speed">
              ({rate}×)
            </button>
            <button
              type="button"
              className={control}
              disabled={!ready}
              aria-pressed={captions}
              onClick={() => {
                if (captions) playerRef.current?.unloadModule("captions");
                else playerRef.current?.loadModule("captions");
                setCaptions(!captions);
              }}
            >
              <span className="hide-sm">({captions ? "captions on" : "captions"})</span>
              <span className="show-sm"><Captions size={18} /></span>
            </button>
            <button
              type="button"
              className={control}
              disabled={!ready}
              aria-label={muted ? "Unmute" : "Mute"}
              onClick={() => {
                if (muted) playerRef.current?.unMute();
                else playerRef.current?.mute();
                setMuted(!muted);
              }}
            >
              {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
            </button>
            <button type="button" className={control} aria-label="Full screen" onClick={() => (document.fullscreenElement ? document.exitFullscreen() : frameRef.current?.requestFullscreen?.())}>
              <Maximize size={18} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
});
