import type { NextConfig } from "next";

// `npm run build` writes a fully static site to ./out, ready for any host.
const config: NextConfig = { output: "export", trailingSlash: true };

export default config;
