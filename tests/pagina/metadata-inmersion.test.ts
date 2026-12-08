import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/aprendiendo", () => ({ contarAprendiendo: vi.fn(async () => ({ total: 0 })) }));

import PaginaInmersion, { metadata } from "@/app/inmersion/page";

describe("/inmersion", () => {
  it("tiene metadata propia (título, descripción y openGraph es_CL)", () => {
    expect(metadata.title).toBe("Inmersión · Chino con la vaca");
    expect(String(metadata.description).length).toBeGreaterThan(20);
    expect(metadata.openGraph).toMatchObject({ locale: "es_CL", title: "Inmersión · Chino con la vaca" });
  });

  it("la página se llama PaginaInmersion", () => {
    expect(PaginaInmersion.name).toBe("PaginaInmersion");
  });
});
