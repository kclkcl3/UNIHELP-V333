import { Star } from 'lucide-react';

export function StarRating({ rating, size = 16 }: { rating: number; size?: number }) {
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map(i => (
        <Star
          key={i}
          size={size}
          className={i <= Math.round(rating) ? 'text-yellow-400 fill-yellow-400' : 'text-slate-200 fill-slate-200'}
        />
      ))}
      <span className="ml-1 text-sm text-slate-600">{rating > 0 ? rating.toFixed(1) : '—'}</span>
    </div>
  );
}

export function StarPicker({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map(i => (
        <button key={i} type="button" onClick={() => onChange(i)}>
          <Star
            size={24}
            className={i <= value ? 'text-yellow-400 fill-yellow-400' : 'text-slate-300 fill-slate-300 hover:text-yellow-300 hover:fill-yellow-300'}
          />
        </button>
      ))}
    </div>
  );
}
