import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'About BookDigest',
  description: 'What BookDigest is and how our book summaries are made: plot, themes and key takeaways of 900+ books, each readable in about 15 minutes.',
  alternates: { canonical: 'https://book-digest.com/about' },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
