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

const scrollbarStyles = `
  html {
    color-scheme: dark;
  }

  body {
    background-color: #0b0f19;
    color: #f1f5f9;
  }

  ::-webkit-scrollbar {
    width: 8px;
    height: 8px;
  }

  ::-webkit-scrollbar-track {
    background: transparent;
  }

  ::-webkit-scrollbar-thumb {
    background: linear-gradient(
      180deg,
      rgba(190, 85, 130, 0.35) 0%,
      rgba(148, 163, 184, 0.36) 50%,
      rgba(203, 176, 123, 0.35) 100%
    );
    border-radius: 9999px;
    border: 2px solid transparent;
    background-clip: content-box;
  }

  ::-webkit-scrollbar-thumb:hover {
    background: linear-gradient(
      180deg,
      rgba(190, 85, 130, 0.65) 0%,
      rgba(201, 120, 116, 0.65) 50%,
      rgba(203, 176, 123, 0.65) 100%
    );
    background-clip: content-box;
  }

  ::-webkit-scrollbar-corner {
    background: transparent;
  }

  @supports (-moz-appearance: none) {
    html {
      scrollbar-width: thin;
      scrollbar-color: rgba(154, 164, 184, 0.38) transparent;
    }
  }
`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="uk" style={{ colorScheme: 'dark' }}>
      <head>
        <script src="https://cdn.tailwindcss.com"></script>
        <style dangerouslySetInnerHTML={{ __html: scrollbarStyles }} />
      </head>
      <body className="bg-[#0B0F19] min-h-screen antialiased text-slate-100">
        {children}
      </body>
    </html>
  );
}