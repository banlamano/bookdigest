import type { Metadata } from 'next';
import Link from 'next/link';

export const dynamic = 'force-dynamic';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'https://bookdigest-lypx.onrender.com';

export const metadata: Metadata = {
  title: 'Alle deutschen Buchzusammenfassungen',
  description:
    'Alle deutschen Buchzusammenfassungen von BookDigest auf einen Blick, sortiert nach Kategorie: Business, Selbsthilfe, Psychologie, Romane und mehr.',
  alternates: { canonical: 'https://book-digest.com/de/buecher' },
};

const CATEGORY_NAMES: Record<string, string> = {
  business: 'Wirtschaft',
  'self-help': 'Selbsthilfe',
  psychology: 'Psychologie',
  productivity: 'Produktivität',
  leadership: 'Führung',
  finance: 'Finanzen',
  biography: 'Biografien & Romane',
  health: 'Gesundheit',
  science: 'Wissenschaft',
  history: 'Geschichte',
};

interface IndexBook {
  id: string;
  slug: string | null;
  title: string;
  author: string;
  language: string;
  category: { slug: string } | null;
}

/** Throws on failure: an empty 200 page would tell Google the catalog is gone. */
async function getGermanBooks(): Promise<IndexBook[]> {
  const res = await fetch(`${API_URL}/api/books/slugs`, {
    cache: 'no-store',
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) throw new Error(`Book index API returned ${res.status}`);
  const data = await res.json();
  const books = ((data?.data?.books ?? []) as IndexBook[]).filter((b) => b.language === 'de');
  if (books.length === 0) throw new Error('Book index API returned no German books');
  return books;
}

/**
 * Plain, crawlable list of every German book. Library and category pages pick
 * their language from a cookie, so crawlers only ever saw English books there.
 */
export default async function GermanBooksPage() {
  const books = await getGermanBooks();

  const groups = new Map<string, IndexBook[]>();
  for (const book of books) {
    const key = book.category?.slug ?? 'andere';
    groups.set(key, [...(groups.get(key) ?? []), book]);
  }
  const sections = Array.from(groups, ([slug, items]) => ({
    slug,
    name: CATEGORY_NAMES[slug] ?? 'Weitere Bücher',
    items: items.sort((a, b) => a.title.localeCompare(b.title, 'de')),
  })).sort((a, b) => a.name.localeCompare(b.name, 'de'));

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h1 className="text-3xl md:text-4xl font-bold text-gray-900 dark:text-white mb-3">
          Alle deutschen Buchzusammenfassungen
        </h1>
        <p className="text-gray-600 dark:text-gray-400 mb-8">
          {books.length} Bücher auf Deutsch, sortiert nach Kategorie.
        </p>

        <nav aria-label="Kategorien" className="flex flex-wrap gap-2 mb-12">
          {sections.map((s) => (
            <a
              key={s.slug}
              href={`#${s.slug}`}
              className="rounded-lg border border-gray-300 dark:border-gray-600 px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:border-primary-500"
            >
              {s.name} ({s.items.length})
            </a>
          ))}
        </nav>

        {sections.map((s) => (
          <section key={s.slug} id={s.slug} className="mb-12 scroll-mt-24">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">{s.name}</h2>
            <ul className="grid gap-x-8 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
              {s.items.map((b) => (
                <li key={b.id}>
                  {/* prefetch off: 450 links would each trigger a page render */}
                  <Link href={`/books/${b.slug ?? b.id}`} prefetch={false} className="group block">
                    <span className="text-gray-900 dark:text-white group-hover:text-primary-600 dark:group-hover:text-primary-400">
                      {b.title}
                    </span>
                    <span className="block text-sm text-gray-600 dark:text-gray-400">{b.author}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
