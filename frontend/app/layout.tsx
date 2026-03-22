import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Weather App — PM Accelerator',
  description: 'Full-stack weather app with AI summaries, Google Maps, and YouTube integration',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="scroll-smooth">
      <body className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-sky-950">
        {children}
      </body>
    </html>
  );
}
