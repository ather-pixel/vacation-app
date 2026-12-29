import type { Metadata } from 'next';
import React from 'react';

export const metadata: Metadata = {
  title: 'Мої відпустки',
  icons: {
    icon: [
      { url: '/icon.svg', type: 'image/svg+xml' },
      { url: '/icon.png', type: 'image/png', sizes: '256x256' },
    ],
    shortcut: '/favicon.ico',
    apple: '/icon.png',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="uk">
      <head>
        <script src="https://cdn.tailwindcss.com"></script>
      </head>
      <body className="bg-slate-100 min-h-screen antialiased text-slate-900">
        {children}

        {/* Глобальний місяць на фоні зліва вгорі (між z-0 фоном і z-10 контентом) */}
        <img
          src="/seasons/q1-moon.webp"
          alt=""
          aria-hidden="true"
          loading="eager"
          decoding="async"
          draggable={false}
          className="pointer-events-none select-none fixed left-4 top-[72px] sm:left-8 sm:top-[80px] lg:left-12 lg:top-[84px] z-[1] hidden md:block w-[88px] sm:w-[104px] lg:w-[118px] h-auto opacity-85"
          style={{
            mixBlendMode: 'screen',
            filter: 'drop-shadow(0 0 24px rgba(186, 230, 253, 0.45))',
          }}
        />
      </body>
    </html>
  );
}