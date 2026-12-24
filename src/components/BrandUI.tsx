import React, { useState } from 'react';
import { Star, ShoppingBag, X, CheckCircle2, AlertCircle, Info } from 'lucide-react';
import { sanitizeUrl } from '../lib/helpers';

export interface SafeImageProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

export const SafeImage: React.FC<SafeImageProps> = ({ src, alt, className = '', fallbackLabel }) => {
  const [failed, setFailed] = useState(false);
  const safeSrc = sanitizeUrl(src);

  if (!safeSrc || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#EEF2EF] text-[#52605A] select-none ${className}`}
        role="img"
        aria-label={alt}
      >
        <ShoppingBag className="w-7 h-7 opacity-40 mb-1.5" />
        <span className="text-xs font-medium px-3 text-center truncate max-w-full">
          {fallbackLabel || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={safeSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};

export const StarRating: React.FC<{
  rating: number;
  interactive?: boolean;
  onChange?: (val: number) => void;
  size?: 'sm' | 'md';
}> = ({ rating, interactive = false, onChange, size = 'sm' }) => {
  const iconClass = size === 'sm' ? 'w-3.5 h-3.5' : 'w-5 h-5';
  return (
    <div className="inline-flex items-center gap-0.5" aria-label={`Rated ${rating} out of 5`}>
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = star <= Math.round(rating);
        if (interactive && onChange) {
          return (
            <button
              key={star}
              type="button"
              onClick={() => onChange(star)}
              className="p-0.5 hover:scale-110 transition-transform cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#065F46] rounded"
              aria-label={`Rate ${star} stars`}
            >
              <Star
                className={`${iconClass} ${
                  filled ? 'fill-[#D97706] text-[#D97706]' : 'text-[#C7D1CB]'
                }`}
              />
            </button>
          );
        }
        return (
          <Star
            key={star}
            className={`${iconClass} ${
              filled ? 'fill-[#D97706] text-[#D97706]' : 'text-[#D6DDD9]'
            }`}
          />
        );
      })}
    </div>
  );
};

export interface ToastItem {
  id: string;
  message: string;
  tone: 'success' | 'error' | 'info';
}

export const ToastContainer: React.FC<{
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}> = ({ toasts, onDismiss }) => {
  if (toasts.length === 0) return null;
  return (
    <div className="fixed bottom-20 md:bottom-6 right-4 z-50 flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)] pointer-events-none">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`pointer-events-auto flex items-start gap-2.5 px-4 py-3 rounded-lg border text-sm shadow-lg transition-all ${
            t.tone === 'success'
              ? 'bg-[#FFFFFF] border-[#065F46]/25 text-[#11181C]'
              : t.tone === 'error'
                ? 'bg-[#FFFFFF] border-[#B91C1C]/30 text-[#11181C]'
                : 'bg-[#FFFFFF] border-[#DFE5E1] text-[#11181C]'
          }`}
        >
          {t.tone === 'success' && <CheckCircle2 className="w-4 h-4 text-[#065F46] shrink-0 mt-0.5" />}
          {t.tone === 'error' && <AlertCircle className="w-4 h-4 text-[#B91C1C] shrink-0 mt-0.5" />}
          {t.tone === 'info' && <Info className="w-4 h-4 text-[#52605A] shrink-0 mt-0.5" />}
          <span className="flex-1 leading-snug">{t.message}</span>
          <button
            type="button"
            onClick={() => onDismiss(t.id)}
            className="text-[#52605A] hover:text-[#11181C] p-0.5 cursor-pointer"
            aria-label="Dismiss notification"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
};

export const EmptyState: React.FC<{
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}> = ({ title, description, actionLabel, onAction }) => (
  <div className="bg-[#FFFFFF] border border-[#DFE5E1] rounded-xl px-6 py-12 text-center">
    <h3 className="text-base font-semibold text-[#11181C] mb-1.5">{title}</h3>
    <p className="text-sm text-[#52605A] max-w-md mx-auto mb-5">{description}</p>
    {actionLabel && onAction && (
      <button
        type="button"
        onClick={onAction}
        className="px-4 py-2 text-sm font-medium text-white bg-[#065F46] hover:bg-[#044C38] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
      >
        {actionLabel}
      </button>
    )}
  </div>
);
