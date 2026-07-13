import type { NextConfig } from "next";

// Sengaja minimal. Pelajaran dari project lama: setiap "kepintaran" tambahan
// di config (custom webpack, transpilePackages lintas-package, dst) adalah
// tempat bug baru bersembunyi. Next.js App Router + Route Handler tidak
// butuh itu semua karena tidak ada lagi boundary monorepo untuk dijembatani.
const nextConfig: NextConfig = {
  typedRoutes: true,
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "**" },
    ],
  },
};

export default nextConfig;
