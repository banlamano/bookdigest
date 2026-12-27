/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Three German books carried the title of a different book; their old "-1"
  // URLs now point at the corrected slugs.
  async redirects() {
    return [
      { source: '/books/wir-gegen-euch-fredrik-backman-1', destination: '/books/bjoernstadt-fredrik-backman', permanent: true },
      { source: '/books/die-asche-meiner-mutter-frank-mccourt-1', destination: '/books/die-asche-meiner-mutter-frank-mccourt', permanent: true },
      { source: '/books/trotzdem-ja-zum-leben-sagen-viktor-frankl-1', destination: '/books/der-unbewusste-gott-viktor-frankl', permanent: true },
    ];
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**.amazonaws.com',
      },
      {
        protocol: 'https',
        hostname: 'images-na.ssl-images-amazon.com',
      },
      {
        protocol: 'https',
        hostname: 'm.media-amazon.com',
      },
      {
        protocol: 'https',
        hostname: 'books.google.com',
      },
      {
        protocol: 'https',
        hostname: '**.googleusercontent.com',
      },
      {
        protocol: 'https',
        hostname: 'via.placeholder.com',
      },
      {
        protocol: 'https',
        hostname: 'covers.openlibrary.org',
      },
      {
        protocol: 'https',
        hostname: '**.supabase.co',
      },
      {
        protocol: 'https',
        hostname: 'ogrrtkutykmoobtcycfu.supabase.co',
      },
    ],
    formats: ['image/avif', 'image/webp'],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    minimumCacheTTL: 60,
    dangerouslyAllowSVG: true,
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
  },
}

module.exports = nextConfig
