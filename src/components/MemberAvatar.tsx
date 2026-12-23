import { useState } from 'react';
import { MEMBER_THEMES, type Member } from '../types/hydration';

interface MemberAvatarProps {
  member: Member;
  size?: 'sm' | 'md' | 'lg';
  progressRatio?: number;
  selected?: boolean;
}

const SIZE_MAP = {
  sm: { box: 36, img: 'w-8 h-8 text-xs', stroke: 2.5 },
  md: { box: 48, img: 'w-10 h-10 text-sm', stroke: 3 },
  lg: { box: 64, img: 'w-14 h-14 text-base', stroke: 3.5 },
};

export function MemberAvatar({
  member,
  size = 'md',
  progressRatio,
  selected = false,
}: MemberAvatarProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const palette = MEMBER_THEMES[member.theme] ?? MEMBER_THEMES.sky;
  const dims = SIZE_MAP[size];
  const radius = (dims.box - dims.stroke * 2) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.min(1, Math.max(0, progressRatio ?? 0));
  const dashOffset = circumference * (1 - clamped);

  const initials = member.name
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div
      className="relative inline-flex items-center justify-center shrink-0"
      style={{ width: dims.box, height: dims.box }}
    >
      {typeof progressRatio === 'number' && (
        <svg
          width={dims.box}
          height={dims.box}
          className="absolute inset-0 -rotate-90"
          aria-hidden="true"
        >
          <circle
            cx={dims.box / 2}
            cy={dims.box / 2}
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth={dims.stroke}
            className="text-slate-200/80 dark:text-slate-700/80"
          />
          <circle
            cx={dims.box / 2}
            cy={dims.box / 2}
            r={radius}
            fill="none"
            stroke={palette.accentHex}
            strokeWidth={dims.stroke}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            style={{ transition: 'stroke-dashoffset 450ms cubic-bezier(0.16, 1, 0.3, 1)' }}
          />
        </svg>
      )}

      <div
        className={`${dims.img} rounded-full overflow-hidden flex items-center justify-center font-display font-semibold select-none ${
          palette.softBgClass
        } ${palette.textClass} ${
          selected ? `ring-2 ring-offset-2 ring-offset-white dark:ring-offset-[#101B28] ${palette.ringClass}` : ''
        }`}
      >
        {member.avatarUrl && !imgFailed ? (
          <img
            src={member.avatarUrl}
            alt={`${member.name} profile portrait`}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <span aria-hidden="true">{initials}</span>
        )}
      </div>
    </div>
  );
}
