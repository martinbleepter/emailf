import './globals.css';

export const metadata = { title: 'Email Finder', description: 'Find and export emails' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
