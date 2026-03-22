'use client';

import { useEffect, useState } from 'react';
import { infoApi } from '@/lib/api';
import type { PmAcceleratorSection } from '@/lib/types';

export default function PmAcceleratorBanner() {
  const [sections, setSections] = useState<PmAcceleratorSection[]>([]);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    infoApi.getAll().then((d) => setSections(d.sections)).catch(() => {});
  }, []);

  if (!sections.length) return null;

  return (
    <div className="bg-sky-900/40 border-b border-sky-700/40 backdrop-blur-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <span className="text-sky-400 text-lg flex-shrink-0">⚡</span>
          <p className="text-sm text-sky-200 font-medium truncate">
            Built for{' '}
            <a
              href={sections[0]?.linkUrl ?? '#'}
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-2 hover:text-white transition-colors"
            >
              PM Accelerator
            </a>
            {' '}— World-class Product Management Training
          </p>
        </div>
        <button
          onClick={() => setOpen((o) => !o)}
          className="flex-shrink-0 text-xs text-sky-300 hover:text-white border border-sky-700/60 hover:border-sky-500 px-3 py-1.5 rounded-lg transition-colors"
        >
          {open ? 'Hide' : 'Learn more'}
        </button>
      </div>

      {open && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 pb-5">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 mt-3">
            {sections.map((s) => (
              <div key={s.id} className="card bg-sky-900/30 border-sky-700/40">
                <h3 className="font-semibold text-sky-200 mb-2">{s.title}</h3>
                <p className="text-sm text-slate-300 leading-relaxed">{s.body}</p>
                {s.linkUrl && (
                  <a
                    href={s.linkUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-3 inline-block text-xs text-sky-400 hover:text-sky-300 underline"
                  >
                    Visit PM Accelerator →
                  </a>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
