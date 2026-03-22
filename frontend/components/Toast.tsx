'use client';

import { useEffect } from 'react';

interface Props {
  message: string;
  onClose: () => void;
  /** Auto-dismiss after this many ms (default 6 s). Pass 0 to disable. */
  duration?: number;
}

/**
 * Fixed-position error toast that auto-dismisses.
 * Renders in the top-right corner above all other content (z-50).
 */
export default function Toast({ message, onClose, duration = 6000 }: Props) {
  // Auto-dismiss timer
  useEffect(() => {
    if (!duration) return;
    const t = setTimeout(onClose, duration);
    return () => clearTimeout(t);
  }, [onClose, duration]);

  return (
    <div
      role="alert"
      aria-live="assertive"
      className="fixed top-4 right-4 z-50 flex items-start gap-3
                 bg-red-950/95 border border-red-600/60 text-red-100
                 px-4 py-3 rounded-2xl shadow-2xl backdrop-blur-sm
                 max-w-sm w-[calc(100vw-2rem)]
                 animate-in slide-in-from-top-2 fade-in duration-200"
    >
      {/* Warning icon */}
      <span className="text-red-400 mt-0.5 flex-shrink-0 text-base">⚠️</span>

      {/* Message */}
      <p className="text-sm leading-relaxed flex-1">{message}</p>

      {/* Close button */}
      <button
        onClick={onClose}
        aria-label="Dismiss error"
        className="text-red-400 hover:text-red-200 transition-colors flex-shrink-0
                   text-xl leading-none -mt-0.5"
      >
        ×
      </button>
    </div>
  );
}
