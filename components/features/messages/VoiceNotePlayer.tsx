"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { FiPlay, FiPause, FiLoader, FiRotateCw } from "react-icons/fi";

interface VoiceNotePlayerProps {
  src: string;
  durationSeconds: number;
  variant?: "dark" | "light";
  className?: string;
  /**
   * Called when the audio can't be loaded. Voice URLs are short-lived signed links, so the usual fix is
   * to refetch the messages (e.g. queryClient.invalidateQueries) which returns a fresh `src`.
   */
  onLoadError?: () => void;
}

const formatClock = (secs: number) => {
  const s = Math.max(0, Math.floor(secs));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r.toString().padStart(2, "0")}`;
};

/**
 * MediaRecorder files (webm/ogg) report duration = Infinity until the browser has scanned them, which breaks
 * seeking. Jumping far past the end forces it to compute the real duration. Always resolves (timeout), so it can
 * never leave the player stuck.
 */
const ensureSeekable = (audio: HTMLAudioElement) =>
  new Promise<void>((resolve) => {
    if (Number.isFinite(audio.duration) && audio.duration > 0) return resolve();
    const done = () => {
      audio.removeEventListener("durationchange", onChange);
      clearTimeout(timer);
      try {
        audio.currentTime = 0;
      } catch {
        /* ignore */
      }
      resolve();
    };
    const onChange = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) done();
    };
    const timer = setTimeout(done, 1500);
    audio.addEventListener("durationchange", onChange);
    try {
      audio.currentTime = 1e101;
    } catch {
      done();
    }
  });

const PLAYBACK_SPEEDS = [1, 1.5, 2] as const;
type PlaybackSpeed = (typeof PLAYBACK_SPEEDS)[number];

const formatSpeed = (speed: PlaybackSpeed) =>
  speed === 1 ? "1x" : speed === 1.5 ? "1.5x" : "2x";

// Only one voice note plays at a time
let activeAudio: HTMLAudioElement | null = null;

type Status = "idle" | "loading" | "ready" | "error";

export default function VoiceNotePlayer({
  src,
  durationSeconds,
  variant = "dark",
  className = "",
  onLoadError,
}: VoiceNotePlayerProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [status, setStatus] = useState<Status>("idle");
  const [speed, setSpeed] = useState<PlaybackSpeed>(1);
  const [realDuration, setRealDuration] = useState(0);
  const reportedRef = useRef(false); // tell the parent about a bad source once per src

  const isLight = variant === "light";
  const barBg = isLight ? "bg-slate-200" : "bg-white/15";
  const barFill = isLight ? "bg-[#204F99]" : "bg-primary-green";
  const btnBg = isLight ? "bg-[#204F99] text-white" : "bg-primary-green text-white";
  const textMuted = isLight ? "text-slate-500" : "text-white/75";
  const speedChipBg = isLight
    ? "bg-[#204F99]/10 text-[#204F99] hover:bg-[#204F99]/20"
    : "bg-white/10 text-white/80 hover:bg-white/20";

  // Reset whenever the source changes (including a refreshed signed URL)
  useEffect(() => {
    setIsPlaying(false);
    setCurrentTime(0);
    setStatus("idle");
    setSpeed(1);
    setRealDuration(0);
    reportedRef.current = false;
  }, [src]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.playbackRate = speed;
    if ("preservesPitch" in audio) {
      (audio as HTMLAudioElement & { preservesPitch: boolean }).preservesPitch = true;
    }
  }, [speed, src, status]);

  // Stop playback if the component unmounts (e.g. switching chats)
  useEffect(() => {
    const audio = audioRef.current;
    return () => {
      audio?.pause();
      if (activeAudio === audio) activeAudio = null;
    };
  }, []);

  const cycleSpeed = () => {
    setSpeed((prev) => PLAYBACK_SPEEDS[(PLAYBACK_SPEEDS.indexOf(prev) + 1) % PLAYBACK_SPEEDS.length]);
  };

  const fail = useCallback(() => {
    setStatus("error");
    setIsPlaying(false);
    if (!reportedRef.current) {
      reportedRef.current = true;
      onLoadError?.();
    }
  }, [onLoadError]);

  // play() must be called synchronously inside the click so Safari/iOS allow it - never await before it.
  const togglePlay = () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (!audio.paused) {
      audio.pause();
      return;
    }

    if (activeAudio && activeAudio !== audio) activeAudio.pause();
    activeAudio = audio;

    if (status === "error") {
      audio.load(); // retry the (possibly refreshed) source
    }
    setStatus((s) => (s === "ready" ? s : "loading"));

    audio
      .play()
      .then(() => setStatus("ready"))
      .catch((err) => {
        if (err?.name === "AbortError") return; // interrupted by another play/pause - not a failure
        fail();
      });
  };

  const total = realDuration || durationSeconds || 0;

  const seekTo = async (clientX: number, rect: DOMRect) => {
    const audio = audioRef.current;
    if (!audio || !total || status === "error") return;
    const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    await ensureSeekable(audio);
    const target = ratio * (Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : total);
    try {
      audio.currentTime = target;
      setCurrentTime(target);
    } catch {
      /* not seekable yet */
    }
  };

  const progressRatio = total > 0 ? Math.min(1, currentTime / total) : 0;
  const hasError = status === "error";

  return (
    <div className={`flex items-center gap-3 min-w-0 sm:min-w-[200px] ${className}`}>
      <button
        type="button"
        onClick={togglePlay}
        className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 shadow-sm active:scale-95 transition-all cursor-pointer ${btnBg}`}
        aria-label={hasError ? "Retry voice note" : isPlaying ? "Pause voice note" : "Play voice note"}
      >
        {hasError ? (
          <FiRotateCw size={15} />
        ) : status === "loading" && !isPlaying ? (
          <FiLoader size={15} className="animate-spin" />
        ) : isPlaying ? (
          <FiPause size={15} />
        ) : (
          <FiPlay size={15} className="ml-0.5" />
        )}
      </button>

      <div
        className={`flex-1 h-1.5 rounded-full ${barBg} relative cursor-pointer`}
        onClick={(e) => seekTo(e.clientX, e.currentTarget.getBoundingClientRect())}
      >
        <div className={`h-full rounded-full ${barFill}`} style={{ width: `${progressRatio * 100}%` }} />
      </div>

      <span className={`text-[11px] font-semibold shrink-0 tabular-nums ${hasError ? "text-red-400 theme-light:text-[#A31616]!" : textMuted}`}>
        {hasError ? "Can't play" : formatClock(isPlaying ? currentTime : total)}
      </span>

      <button
        type="button"
        onClick={cycleSpeed}
        className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold tabular-nums shrink-0 transition-colors cursor-pointer ${speedChipBg}`}
        aria-label={`Playback speed ${formatSpeed(speed)}, click to change`}
        title={`Playback speed ${formatSpeed(speed)}`}
      >
        {formatSpeed(speed)}
      </button>

      <audio
        ref={audioRef}
        src={src}
        preload="metadata"
        playsInline
        onPlay={() => setIsPlaying(true)}
        onPlaying={() => setStatus("ready")}
        onWaiting={() => setStatus((s) => (s === "error" ? s : "loading"))}
        onPause={() => setIsPlaying(false)}
        onError={fail}
        onLoadedMetadata={(e) => {
          const d = (e.target as HTMLAudioElement).duration;
          if (Number.isFinite(d) && d > 0) setRealDuration(d);
        }}
        onEnded={() => {
          setIsPlaying(false);
          setCurrentTime(0);
        }}
        onTimeUpdate={(e) => {
          const t = (e.target as HTMLAudioElement).currentTime;
          if (Number.isFinite(t) && t < 1e9) setCurrentTime(t);
        }}
        className="hidden"
      />
    </div>
  );
}
