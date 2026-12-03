import React from 'react';

export const metadata = {
  title: 'Портал відпусток',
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
      </body>
    </html>
  );
}