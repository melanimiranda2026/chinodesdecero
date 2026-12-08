import { describe, expect, it } from "vitest";
import nextConfig from "../../next.config";

describe("redirecciones", () => {
  it("/sobre y /puzzle son permanentes; los enlaces mágicos viejos en / van a /inmersion", async () => {
    const r = await nextConfig.redirects!();
    expect(r).toContainEqual({ source: "/sobre", destination: "/", permanent: true });
    expect(r).toContainEqual({ source: "/puzzle", destination: "/logica", permanent: true });
    expect(r).toContainEqual({
      source: "/",
      has: [{ type: "query", key: "bienvenida", value: "(?<bienvenida>.*)" }],
      destination: "/inmersion?bienvenida=:bienvenida",
      permanent: false,
    });
    expect(r).toContainEqual({
      source: "/",
      has: [{ type: "query", key: "enlace", value: "(?<enlace>.*)" }],
      destination: "/inmersion?enlace=:enlace",
      permanent: false,
    });
  });
});
