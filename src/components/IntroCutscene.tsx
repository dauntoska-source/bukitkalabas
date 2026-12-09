import React, { useEffect, useRef, useState, useCallback } from 'react';
import { SkipForward } from 'lucide-react';

interface IntroCutsceneProps {
  volume: number;
  muted: boolean;
  onFinish: () => void;
}

const INTRO_VIDEOS = [
  '/assets/aistudio/vid_1_45d5515f.mp4',
  '/assets/aistudio/vid_2_38cad423.mp4',
  '/assets/aistudio/vid_3_f233f3e5.mp4',
  '/assets/aistudio/vid_4_0acaf69e.mp4',
  '/assets/aistudio/vid_5_5eb9d3c1.mp4',
];

export const IntroCutscene: React.FC<IntroCutsceneProps> = ({
  volume,
  muted,
  onFinish,
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;

  const currentVidSrc = INTRO_VIDEOS[currentIndex];

  const handleVideoEnded = useCallback(() => {
    if (currentIndex < INTRO_VIDEOS.length - 1) {
      setCurrentIndex((prev) => prev + 1);
    } else {
      // Loop back to video 1 if player does not click skip/start
      setCurrentIndex(0);
    }
  }, [currentIndex]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = Math.max(0, Math.min(1, volume));
    audio.muted = muted;
  }, [volume, muted]);

  useEffect(() => {
    const video = videoRef.current;
    const audio = audioRef.current;
    if (!video) return;

    let cancelled = false;

    // 2x faster than 0.25 -> 0.5 speed
    video.playbackRate = 0.5;
    video.muted = true; // Mute video native audio

    const startPlayback = async () => {
      try {
        await video.play();
        if (audio && audio.paused) {
          await audio.play();
        }
      } catch {
        try {
          if (audio) {
            audio.muted = true;
            await audio.play();
          }
          await video.play();
        } catch {
          if (!cancelled && currentIndex === INTRO_VIDEOS.length - 1) {
            setCurrentIndex(0);
          }
        }
      }
    };

    startPlayback();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        onFinishRef.current();
      }
    };
    window.addEventListener('keydown', onKey);

    return () => {
      cancelled = true;
      window.removeEventListener('keydown', onKey);
    };
  }, [currentIndex]);

  useEffect(() => {
    const video = videoRef.current;
    const audio = audioRef.current;
    return () => {
      if (video) {
        try {
          video.pause();
          video.removeAttribute('src');
          video.load();
        } catch {
          // ignore media cleanup errors
        }
      }
      if (audio) {
        try {
          audio.pause();
          audio.removeAttribute('src');
          audio.load();
        } catch {
          // ignore media cleanup errors
        }
      }
    };
  }, []);

  const handleScreenClick = () => {
    const audio = audioRef.current;
    if (audio && audio.muted && !muted) {
      audio.muted = false;
      audio.play().catch(() => {});
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black flex items-center justify-center select-none overflow-hidden"
      onClick={handleScreenClick}
    >
      {/* Current Video in Sequence (Muted, playbackRate = 0.5) */}
      <video
        ref={videoRef}
        key={currentVidSrc}
        src={currentVidSrc}
        autoPlay
        playsInline
        preload="auto"
        muted
        onLoadedMetadata={(e) => {
          e.currentTarget.playbackRate = 0.5;
          e.currentTarget.muted = true;
        }}
        onPlay={(e) => {
          e.currentTarget.playbackRate = 0.5;
          e.currentTarget.muted = true;
        }}
        onEnded={handleVideoEnded}
        onError={handleVideoEnded}
        className="w-full h-full object-contain bg-black pointer-events-none"
      />

      {/* Background Music Audio: Lesung. Kotak Musik Tani */}
      <audio
        ref={audioRef}
        src="/assets/aistudio/Lesung___Kotak_Musik_Tani__Versi_2__890a5565.mp3"
        loop
        preload="auto"
      />

      {/* Only "Lewati" button as requested */}
      <div className="absolute bottom-6 right-6 z-10 flex items-center">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onFinish();
          }}
          className="px-5 py-2.5 rounded-xl bg-stone-900/90 hover:bg-amber-500 border border-stone-600 hover:border-amber-400 text-stone-100 hover:text-stone-950 text-xs sm:text-sm font-bold flex items-center gap-2 shadow-lg cursor-pointer transition-colors backdrop-blur-md"
        >
          <span>Lewati</span>
          <SkipForward className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
