import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Sun, Sparkles, SkipForward, ArrowRight } from 'lucide-react';
import { SEASONS, WEATHER_LABELS } from '../data/cropsAndItems';
import { Season, WeatherType } from '../types/game';

interface MorningTransitionProps {
  day: number;
  season: Season;
  weather: WeatherType;
  rainfallMm: number;
  onFinish: () => void;
}

export const MorningTransition: React.FC<MorningTransitionProps> = ({
  day,
  season,
  weather,
  rainfallMm,
  onFinish,
}) => {
  const [elapsed, setElapsed] = useState(0);
  const totalDuration = 5.0; // exactly 5 seconds
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;

  const drawScene = useCallback((ctx: CanvasRenderingContext2D, width: number, height: number, progress: number) => {
    ctx.clearRect(0, 0, width, height);

    const t = Math.min(1, progress / totalDuration); // 0 (dark) to 1 (bright morning)

    // Sky gradient from dark night blue to bright morning sky
    const skyGrad = ctx.createLinearGradient(0, 0, 0, height);
    if (t < 0.3) {
      // Dark night dawn start
      skyGrad.addColorStop(0, '#091122');
      skyGrad.addColorStop(1, '#1E1B4B');
    } else {
      // Sunrise transition to bright sunny morning
      const p = (t - 0.3) / 0.7;
      skyGrad.addColorStop(0, `rgb(${Math.floor(9 + p * 51)}, ${Math.floor(17 + p * 148)}, ${Math.floor(34 + p * 221)})`); // #091122 -> #38BDF8
      skyGrad.addColorStop(1, `rgb(${Math.floor(30 + p * 190)}, ${Math.floor(27 + p * 170)}, ${Math.floor(75 + p * 100)})`); // #1E1B4B -> #BAE6FD
    }
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, width, height);

    // Rising Sun
    const sunX = width * 0.5;
    const sunY = height * 0.7 - t * (height * 0.35);
    const sunRadius = 48 + t * 16;
    const sunGrad = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, sunRadius);
    sunGrad.addColorStop(0, 'rgba(254, 240, 138, 0.95)');
    sunGrad.addColorStop(0.5, 'rgba(251, 191, 36, 0.6)');
    sunGrad.addColorStop(1, 'rgba(251, 191, 36, 0)');
    ctx.fillStyle = sunGrad;
    ctx.beginPath();
    ctx.arc(sunX, sunY, sunRadius, 0, Math.PI * 2);
    ctx.fill();

    // Moving Clouds (Awan)
    ctx.fillStyle = `rgba(255, 255, 255, ${0.3 + t * 0.4})`;
    const cloudOffset = progress * 24;
    for (let i = 0; i < 4; i++) {
      const cx = ((i * 260 + cloudOffset) % (width + 200)) - 100;
      const cy = 60 + i * 35;
      ctx.beginPath();
      ctx.arc(cx, cy, 28, 0, Math.PI * 2);
      ctx.arc(cx + 22, cy - 10, 22, 0, Math.PI * 2);
      ctx.arc(cx + 44, cy, 25, 0, Math.PI * 2);
      ctx.fill();
    }

    // Mountain Silhouettes (Gunung)
    ctx.fillStyle = t < 0.5 ? '#1C2A3A' : '#2D4A3E';
    ctx.beginPath();
    ctx.moveTo(0, height * 0.65);
    ctx.lineTo(width * 0.25, height * 0.38);
    ctx.lineTo(width * 0.55, height * 0.58);
    ctx.lineTo(width * 0.8, height * 0.32);
    ctx.lineTo(width, height * 0.62);
    ctx.lineTo(width, height);
    ctx.lineTo(0, height);
    ctx.closePath();
    ctx.fill();

    // Foreground Hills & Village Perkampungan
    ctx.fillStyle = t < 0.5 ? '#0F291E' : '#1E5631';
    ctx.beginPath();
    ctx.moveTo(0, height * 0.78);
    ctx.quadraticCurveTo(width * 0.3, height * 0.7, width * 0.6, height * 0.76);
    ctx.quadraticCurveTo(width * 0.85, height * 0.82, width, height * 0.75);
    ctx.lineTo(width, height);
    ctx.lineTo(0, height);
    ctx.closePath();
    ctx.fill();

    // Village Houses / Perkampungan silhouettes
    ctx.fillStyle = t < 0.5 ? '#27272A' : '#78350F';
    const houses = [
      { x: 120, w: 60, h: 40 },
      { x: 220, w: 80, h: 50 },
      { x: 420, w: 90, h: 55 },
      { x: 560, w: 70, h: 45 },
      { x: 700, w: 85, h: 52 },
    ];
    houses.forEach((h) => {
      const hx = h.x;
      const hy = height * 0.78 - h.h;
      ctx.fillRect(hx, hy, h.w, h.h);
      // Roof
      ctx.fillStyle = t < 0.5 ? '#18181B' : '#991B1B';
      ctx.beginPath();
      ctx.moveTo(hx - 10, hy);
      ctx.lineTo(hx + h.w / 2, hy - 22);
      ctx.lineTo(hx + h.w + 10, hy);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = t < 0.5 ? '#27272A' : '#78350F';
    });

  }, []);

  useEffect(() => {
    const initCanvas = canvasRef.current;
    if (initCanvas) {
      const initCtx = initCanvas.getContext('2d');
      if (initCtx) {
        drawScene(initCtx, initCanvas.width, initCanvas.height, 0);
      }
    }
    const startTime = Date.now();
    const timer = window.setInterval(() => {
      const sec = (Date.now() - startTime) / 1000;
      if (sec >= totalDuration) {
        window.clearInterval(timer);
        onFinishRef.current();
      } else {
        setElapsed(sec);
        const canvas = canvasRef.current;
        if (canvas) {
          const ctx = canvas.getContext('2d');
          if (ctx) {
            drawScene(ctx, canvas.width, canvas.height, sec);
          }
        }
      }
    }, 40);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        window.clearInterval(timer);
        onFinishRef.current();
      }
    };
    window.addEventListener('keydown', onKey);

    return () => {
      window.clearInterval(timer);
      window.removeEventListener('keydown', onKey);
    };
  }, [drawScene]);

  const progressPct = Math.min(100, (elapsed / totalDuration) * 100);

  return (
    <div className="fixed inset-0 z-50 bg-stone-950 flex flex-col items-center justify-between p-6 select-none overflow-hidden font-sans">
      {/* Top HUD: Title & Progress */}
      <div className="relative z-10 w-full max-w-4xl flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-stone-900/90 border border-stone-700 text-amber-400 text-xs sm:text-sm font-bold shadow-lg backdrop-blur-md">
            <Sun className="w-4 h-4 animate-spin text-amber-400" />
            <span>MENYAMBUT PAGI HARI · {SEASONS[season].name} HARI {day}</span>
          </div>
          <div className="text-stone-300 text-xs sm:text-sm font-semibold px-3 py-1.5 rounded-full bg-stone-900/90 border border-stone-700 backdrop-blur-md">
            {elapsed.toFixed(1)}s / {totalDuration}s
          </div>
        </div>

        <div className="w-full h-2 bg-stone-800 rounded-full overflow-hidden border border-stone-700">
          <div
            className="h-full bg-gradient-to-r from-amber-500 via-yellow-400 to-emerald-400 transition-all duration-75 ease-linear"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* Center Canvas Animation Stage */}
      <div className="relative z-10 w-full max-w-4xl my-auto flex flex-col items-center">
        <div className="relative rounded-2xl overflow-hidden border-2 border-amber-500/50 shadow-2xl bg-stone-900 w-full">
          <canvas
            ref={canvasRef}
            width={840}
            height={420}
            className="w-full h-auto max-h-[55vh] object-cover block"
          />

          {/* Morning Banner Overlay */}
          <div className="absolute bottom-6 left-6 right-6 flex items-center justify-between p-4 rounded-xl bg-stone-950/85 border border-stone-800 backdrop-blur-md shadow-2xl">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400">
                <Sparkles className="w-5 h-5 animate-pulse" />
              </div>
              <div>
                <h3 className="text-base font-bold text-amber-300">Pagi Pukul 06:00 Telah Tiba</h3>
                <p className="text-xs text-stone-300">Cuaca: {WEATHER_LABELS[weather].label} ({rainfallMm} mm) · Desa Mandiri Berseri</p>
              </div>
            </div>

            <button
              type="button"
              onClick={onFinish}
              className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-xs sm:text-sm flex items-center gap-2 cursor-pointer shadow-lg transform hover:scale-105 transition-all"
            >
              <span>Mulai Beraktivitas</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Bar: Skip */}
      <div className="relative z-10 w-full max-w-4xl flex items-center justify-between pt-3 border-t border-stone-800">
        <div className="text-xs text-stone-400 font-medium">
          Pergeseran waktu dari malam menuju pagi di perkampungan alam Desa Mandiri.
        </div>
        <button
          type="button"
          onClick={onFinish}
          className="px-4 py-2 rounded-xl bg-stone-900 hover:bg-stone-800 border border-stone-700 text-stone-200 text-xs font-semibold flex items-center gap-2 cursor-pointer transition-colors"
        >
          <span>Lewati Animasi</span>
          <SkipForward className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
