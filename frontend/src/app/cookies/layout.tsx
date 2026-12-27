import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Cookie Policy',
  description: 'Which cookies BookDigest uses, what they are for and how you can manage them.',
  alternates: { canonical: 'https://book-digest.com/cookies' },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
