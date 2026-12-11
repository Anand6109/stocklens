import { Flame } from 'lucide-react';

interface FireRatingProps {
  rating: number;
}

/** Renders a 1-to-5 fire rating indicator matching the IPO GMP table and drawer. */
export function FireRating({ rating }: FireRatingProps) {
  return (
    <div
      className="inline-flex items-center gap-0.5"
      aria-label={`${rating} out of 5 rating`}
    >
      {[1, 2, 3, 4, 5].map((level) => {
        const active = level <= rating;
        return (
          <Flame
            key={level}
            className={`w-3.5 h-3.5 ${
              active
                ? 'text-amber-400 fill-amber-400'
                : 'text-zinc-700'
            }`}
            aria-hidden="true"
          />
        );
      })}
    </div>
  );
}
