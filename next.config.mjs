/** @type {import('next').NextConfig} */
const nextConfig = {
  // The starter template switches on "Cache Components". We leave it off so that
  // data is simply fetched fresh on each request, which is easier to reason about.
  turbopack: {
    // Lets the build tool process Tailwind CSS.
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
