import type { Metadata } from 'next';
import { Outfit, Plus_Jakarta_Sans, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const outfit = Outfit({
  subsets: ['latin'],
  weight: ['500', '600', '700', '800'],
  variable: '--font-outfit',
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-jakarta',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-mono',
});

export const metadata: Metadata = {
  title: 'GeoPour Studio — Country Map Fit Video Maker',
  description:
    'Create animated vertical country map size comparison videos with real Natural Earth outlines, flag-band pouring transitions, verified area math, and 1080x1920 MP4 export.',
  openGraph: {
    title: 'GeoPour Studio — Country Map Fit Video Maker',
    description:
      'Create animated vertical country map size comparison videos with real Natural Earth outlines, flag-band pouring transitions, verified area math, and 1080x1920 MP4 export.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'GeoPour Studio — Country Map Fit Video Maker',
    description:
      'Create animated vertical country map size comparison videos with real Natural Earth outlines, flag-band pouring transitions, verified area math, and 1080x1920 MP4 export.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${outfit.variable} ${jakarta.variable} ${jetbrainsMono.variable}`}>
      <body
        className="bg-[#0B0F17] text-slate-100 antialiased selection:bg-cyan-500/30 selection:text-cyan-100"
        style={{ fontFamily: 'var(--font-jakarta), sans-serif' }}
        suppressHydrationWarning
      >
        {children}
      </body>
    </html>
  );
}
