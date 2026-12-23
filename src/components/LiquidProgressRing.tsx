import { useEffect, useRef, useState } from 'react';
import { MEMBER_THEMES, type Member } from '../types/hydration';
import { formatVolume } from '../utils/hydrationLogic';

interface LiquidProgressRingProps {
  member: Member;
  totalMl: number;
  goalMl: number;
  percentage: number;
  remainingMl: number;
  streakDays: number;
  rippleTrigger: number;
  quickTapAmountMl: number;
  onTapVessel: () => void;
}

export function LiquidProgressRing({
  member,
  totalMl,
  goalMl,
  percentage,
  remainingMl,
  streakDays,
  rippleTrigger,
  quickTapAmountMl,
  onTapVessel,
}: LiquidProgressRingProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const targetRatioRef = useRef(Math.min(1, Math.max(0, totalMl / Math.max(1, goalMl))));
  const currentRatioRef = useRef(targetRatioRef.current);
  const [showRipple, setShowRipple] = useState(false);

  const palette = MEMBER_THEMES[member.theme] ?? MEMBER_THEMES.sky;
  const clampedRatio = Math.min(1, Math.max(0, totalMl / Math.max(1, goalMl)));

  useEffect(() => {
    targetRatioRef.current = clampedRatio;
  }, [clampedRatio]);

  useEffect(() => {
    if (rippleTrigger === 0) return;
    setShowRipple(true);
    const t = window.setTimeout(() => setShowRipple(false), 660);
    return () => window.clearTimeout(t);
  }, [rippleTrigger]);

  // 60fps calm dual-wave liquid canvas animation (respects prefers-reduced-motion)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const size = 216;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rafId = 0;
    let phase = 0;

    const drawFrame = () => {
      if (document.hidden) {
        rafId = window.requestAnimationFrame(drawFrame);
        return;
      }

      // Smooth spring interpolation toward target fill ratio
      const diff = targetRatioRef.current - currentRatioRef.current;
      currentRatioRef.current += reducedMotion ? diff : diff * 0.085;
      const ratio = Math.min(1, Math.max(0, currentRatioRef.current));

      ctx.clearRect(0, 0, size, size);

      // Clip to inner vessel circle
      ctx.save();
      ctx.beginPath();
      ctx.arc(size / 2, size / 2, size / 2 - 2, 0, Math.PI * 2);
      ctx.clip();

      const waterTop = size - ratio * (size - 22) - 8;
      const amplitude = ratio <= 0.02 || ratio >= 0.99 ? 1.5 : 6;

      // Back translucent wave
      ctx.beginPath();
      ctx.moveTo(0, size);
      for (let x = 0; x <= size; x += 4) {
        const y =
          waterTop +
          Math.sin((x / size) * Math.PI * 2.2 + phase * 0.85 + 1.4) * (amplitude * 0.8);
        ctx.lineTo(x, y);
      }
      ctx.lineTo(size, size);
      ctx.closePath();
      ctx.fillStyle = palette.waveBackHex;
      ctx.globalAlpha = 0.38;
      ctx.fill();

      // Front primary wave
      const grad = ctx.createLinearGradient(0, Math.max(0, waterTop - 10), 0, size);
      grad.addColorStop(0, palette.waveFrontHex);
      grad.addColorStop(1, palette.accentHex);

      ctx.beginPath();
      ctx.moveTo(0, size);
      for (let x = 0; x <= size; x += 4) {
        const y = waterTop + Math.sin((x / size) * Math.PI * 2 + phase) * amplitude;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(size, size);
      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.globalAlpha = 0.25;
      ctx.fill();

      ctx.restore();

      if (!reducedMotion) {
        phase += 0.032;
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    drawFrame();

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [palette.accentHex, palette.waveBackHex, palette.waveFrontHex]);

  const ringSize = 246;
  const strokeWidth = 10;
  const radius = (ringSize - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - clampedRatio);

  return (
    <div className="relative flex flex-col items-center justify-center py-1">
      <div
        className="relative flex items-center justify-center"
        style={{ width: ringSize, height: ringSize }}
      >
        {showRipple && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-full border-2 animate-ripple-ring"
            style={{ borderColor: palette.accentHex }}
          />
        )}

        {/* Outer circular SVG progress track */}
        <svg
          width={ringSize}
          height={ringSize}
          className="absolute inset-0 -rotate-90 pointer-events-none"
          aria-hidden="true"
        >
          <circle
            cx={ringSize / 2}
            cy={ringSize / 2}
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            className="text-slate-200/75 dark:text-slate-800"
          />
          <circle
            cx={ringSize / 2}
            cy={ringSize / 2}
            r={radius}
            fill="none"
            stroke={palette.accentHex}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            style={{ transition: 'stroke-dashoffset 520ms cubic-bezier(0.16, 1, 0.3, 1)' }}
          />
        </svg>

        {/* Interactive tap-to-log liquid vessel */}
        <button
          type="button"
          onClick={onTapVessel}
          data-testid="liquid-vessel"
          data-percentage={percentage}
          data-total-ml={totalMl}
          aria-label={`Log ${formatVolume(quickTapAmountMl, member.unit)} for ${member.name}. Current intake ${formatVolume(totalMl, member.unit)} of ${formatVolume(goalMl, member.unit)} (${percentage}%).`}
          className="group relative w-[216px] h-[216px] rounded-full bg-white/92 dark:bg-[#0D1826]/95 border border-slate-200/80 dark:border-slate-700/70 shadow-sm overflow-hidden flex flex-col items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 active:scale-[0.985] transition-transform cursor-pointer"
        >
          <canvas
            ref={canvasRef}
            width={216}
            height={216}
            className="absolute inset-0 w-full h-full pointer-events-none"
            aria-hidden="true"
          />

          <div className="relative z-10 flex flex-col items-center text-center px-4">
            <span className="text-xs font-medium text-slate-700 dark:text-slate-200">
              {member.name}&apos;s Hydration
            </span>

            <span
              data-testid="active-intake-value"
              className="mt-0.5 font-display text-4xl font-bold tracking-tight text-slate-950 dark:text-white tabular-nums"
            >
              {formatVolume(totalMl, member.unit)}
            </span>

            <span className="mt-1 text-sm font-medium text-slate-700 dark:text-slate-200 tabular-nums">
              of {formatVolume(goalMl, member.unit)} · {percentage}%
            </span>

            <span className="mt-2.5 text-xs font-semibold text-slate-800 dark:text-sky-200 group-hover:text-sky-700 dark:group-hover:text-white transition-colors">
              Tap vessel for +{formatVolume(quickTapAmountMl, member.unit)}
            </span>
          </div>
        </button>
      </div>

      {/* Quiet unboxed hydration summary line */}
      <div className="mt-3 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-xs text-slate-600 dark:text-slate-400 tabular-nums">
        <span>
          {remainingMl === 0
            ? 'Daily goal complete'
            : `${formatVolume(remainingMl, member.unit)} remaining`}
        </span>
        <span aria-hidden="true">·</span>
        <span>{streakDays}d gentle streak (≥80%)</span>
      </div>
    </div>
  );
}
