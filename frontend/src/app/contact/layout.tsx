import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Contact',
  description: 'Get in touch with the BookDigest team: questions about book summaries, your account, subscriptions or feedback.',
  alternates: { canonical: 'https://book-digest.com/contact' },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
