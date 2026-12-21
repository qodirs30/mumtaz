/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  async rewrites() {
    return { beforeFiles: [{ source: '/', has: [{ type: 'host', value: 'toko\\.mumtaz\\.id' }], destination: '/mumtaz-store.html' }], afterFiles: [], fallback: [] };
  },
};

module.exports = nextConfig;
