import type { BehaviourId } from '../types/playground';

interface IconProps {
  className?: string;
}

export function BehaviourIcon({
  id,
  className,
}: {
  id: BehaviourId;
  className?: string;
}) {
  switch (id) {
    case 'orbit':
      return (
        <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
          <ellipse
            cx="10"
            cy="10"
            rx="7.5"
            ry="3.6"
            transform="rotate(-24 10 10)"
            stroke="currentColor"
            strokeWidth="1.35"
          />
          <ellipse
            cx="10"
            cy="10"
            rx="7.5"
            ry="3.6"
            transform="rotate(32 10 10)"
            stroke="currentColor"
            strokeWidth="1.2"
            strokeOpacity="0.6"
          />
          <circle cx="10" cy="10" r="1.4" fill="currentColor" />
        </svg>
      );
    case 'flow':
      return (
        <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
          <path
            d="M2.5 6.5c3-2.5 5 2.5 8 0s4.5-2 7 .5"
            stroke="currentColor"
            strokeWidth="1.35"
            strokeLinecap="round"
          />
          <path
            d="M2.5 10.5c3-2.5 5 2.5 8 0s4.5-2 7 .5"
            stroke="currentColor"
            strokeWidth="1.35"
            strokeLinecap="round"
            strokeOpacity="0.72"
          />
          <path
            d="M2.5 14.5c3-2.5 5 2.5 8 0s4.5-2 7 .5"
            stroke="currentColor"
            strokeWidth="1.35"
            strokeLinecap="round"
            strokeOpacity="0.45"
          />
        </svg>
      );
    case 'attraction':
      return (
        <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
          <circle cx="10" cy="10" r="2.2" fill="currentColor" />
          <path
            d="M4 4l3.6 3.6M16 4l-3.6 3.6M4 16l3.6-3.6M16 16l-3.6-3.6"
            stroke="currentColor"
            strokeWidth="1.35"
            strokeLinecap="round"
          />
          <circle
            cx="10"
            cy="10"
            r="6.2"
            stroke="currentColor"
            strokeWidth="1"
            strokeDasharray="2 2.5"
            strokeOpacity="0.55"
          />
        </svg>
      );
    case 'repulsion':
      return (
        <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
          <circle cx="10" cy="10" r="2.1" stroke="currentColor" strokeWidth="1.35" />
          <circle
            cx="10"
            cy="10"
            r="5.2"
            stroke="currentColor"
            strokeWidth="1.25"
            strokeOpacity="0.75"
          />
          <circle
            cx="10"
            cy="10"
            r="8"
            stroke="currentColor"
            strokeWidth="1.15"
            strokeDasharray="2.5 2.5"
            strokeOpacity="0.48"
          />
        </svg>
      );
    case 'burst':
      return (
        <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
          <path
            d="M10 2.5v3.2M10 14.3v3.2M2.5 10h3.2M14.3 10h3.2M4.7 4.7l2.2 2.2M13.1 13.1l2.2 2.2M15.3 4.7l-2.2 2.2M6.9 13.1l-2.2 2.2"
            stroke="currentColor"
            strokeWidth="1.35"
            strokeLinecap="round"
          />
          <circle cx="10" cy="10" r="1.4" fill="currentColor" />
        </svg>
      );
  }
}

export function PlayIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 20 20" fill="currentColor" className={className} aria-hidden="true">
      <path d="M6.4 4.5a.8.8 0 0 1 1.2-.69l8.5 5.1a.8.8 0 0 1 0 1.38l-8.5 5.1a.8.8 0 0 1-1.2-.69V4.5Z" />
    </svg>
  );
}

export function PauseIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 20 20" fill="currentColor" className={className} aria-hidden="true">
      <rect x="5.5" y="4.2" width="3.2" height="11.6" rx="1" />
      <rect x="11.3" y="4.2" width="3.2" height="11.6" rx="1" />
    </svg>
  );
}

export function ShuffleIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <path
        d="M3 6.5h2.7a2 2 0 0 1 1.6.8l4.4 5.4a2 2 0 0 0 1.6.8H17M14.5 4l2.5 2.5L14.5 9M14.5 11l2.5 2.5-2.5 2.5M3 13.5h2.7a2 2 0 0 0 1.6-.8l1.2-1.5M11.6 7.4l.1-.1a2 2 0 0 1 1.6-.8H17"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ClearIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <path
        d="M4.5 6h11M7.5 6V4.5a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1V6M6.5 6l.7 9.2a1.3 1.3 0 0 0 1.3 1.2h3a1.3 1.3 0 0 0 1.3-1.2L13.5 6"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ExportIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <path
        d="M10 3.5v8.8M6.5 9l3.5 3.5L13.5 9M4 13.5v1.8A1.2 1.2 0 0 0 5.2 16.5h9.6a1.2 1.2 0 0 0 1.2-1.2v-1.8"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function SlidersIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <path
        d="M3.5 5.5h8M14.5 5.5h2M3.5 10h2M8.5 10h8M3.5 14.5h9M15.5 14.5h1"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <circle cx="13" cy="5.5" r="1.5" stroke="currentColor" strokeWidth="1.3" />
      <circle cx="7" cy="10" r="1.5" stroke="currentColor" strokeWidth="1.3" />
      <circle cx="14" cy="14.5" r="1.5" stroke="currentColor" strokeWidth="1.3" />
    </svg>
  );
}

export function ChevronIcon({
  className,
  direction = 'down',
}: IconProps & { direction?: 'up' | 'down' | 'left' | 'right' }) {
  const rotation =
    direction === 'up'
      ? 180
      : direction === 'left'
        ? 90
        : direction === 'right'
          ? -90
          : 0;
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      className={className}
      style={{ transform: `rotate(${rotation}deg)` }}
      aria-hidden="true"
    >
      <path
        d="M5.5 8l4.5 4.5L14.5 8"
        stroke="currentColor"
        strokeWidth="1.45"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function BookmarkIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <path
        d="M5.5 4.2A1.2 1.2 0 0 1 6.7 3h6.6a1.2 1.2 0 0 1 1.2 1.2V17L10 13.8 5.5 17V4.2Z"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ShareIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <path
        d="M8.5 11.5l3-3M9.3 6.7l1.5-1.5a3 3 0 1 1 4.2 4.2l-1.5 1.5M10.7 13.3l-1.5 1.5a3 3 0 1 1-4.2-4.2l1.5-1.5"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function ResetIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <path
        d="M4.2 9.5a5.8 5.8 0 1 1 1.4 4.1M4.2 5.4v4.1h4.1"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
