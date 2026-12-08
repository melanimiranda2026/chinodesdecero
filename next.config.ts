import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      { source: "/sobre", destination: "/", permanent: true },
      { source: "/puzzle", destination: "/logica", permanent: true },
      // Enlaces mágicos viejos: la casa ahora vive en /inmersion
      { source: "/", has: [{ type: "query", key: "bienvenida", value: "(?<bienvenida>.*)" }], destination: "/inmersion?bienvenida=:bienvenida", permanent: false },
      { source: "/", has: [{ type: "query", key: "enlace", value: "(?<enlace>.*)" }], destination: "/inmersion?enlace=:enlace", permanent: false },
    ];
  },
};

export default nextConfig;
