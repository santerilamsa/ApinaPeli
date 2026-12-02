import { Star } from 'lucide-react';

interface StarRowProps {
  /** Which of the three stars are earned, in order: clear, all bananas, no hit. */
  earned: [boolean, boolean, boolean];
  /** Stars to highlight as newly earned (same order). */
  fresh?: [boolean, boolean, boolean];
  size?: 'sm' | 'lg';
  /** onYellow: for use on a yellow (selected) background, where yellow stars would vanish. */
  tone?: 'onDark' | 'onYellow';
  className?: string;
}

export function StarRow({ earned, fresh, size = 'sm', tone = 'onDark', className = '' }: StarRowProps) {
  const count = earned.filter(Boolean).length;
  const iconClass = size === 'lg' ? 'h-9 w-9' : 'h-3.5 w-3.5';
  const onClass = tone === 'onYellow' ? 'fill-[#24170F] text-[#24170F]' : 'fill-[#FFD23F] text-[#FFD23F]';
  return (
    <span
      className={`inline-flex items-center ${size === 'lg' ? 'gap-2' : 'gap-0.5'} ${className}`}
      role="img"
      aria-label={`${count} of 3 stars`}
    >
      {earned.map((on, i) => (
        <Star
          key={i}
          aria-hidden="true"
          strokeWidth={2}
          className={`${iconClass} ${
            on ? onClass : 'fill-transparent text-current opacity-40'
          } ${fresh?.[i] ? 'animate-star-pop' : ''}`}
        />
      ))}
    </span>
  );
}
