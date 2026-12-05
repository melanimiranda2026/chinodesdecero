import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";

vi.mock("server-only", () => ({}));

import { leerSeguidoresTikTok, leerSuscriptoresYouTube } from "@/lib/aprendiendo";
import { Aprendiendo } from "@/components/pagina/Aprendiendo";

describe("leer los números", () => {
  it("TikTok: saca followerCount del HTML del perfil", () => {
    const html = `<script id="__UNIVERSAL_DATA_FOR_REHYDRATION__">{"stats":{"followerCount":1234,"followingCount":3}}</script>`;
    expect(leerSeguidoresTikTok(html)).toBe(1234);
  });
  it("TikTok: sin el dato devuelve null", () => {
    expect(leerSeguidoresTikTok("<html>captcha</html>")).toBeNull();
  });
  it("YouTube: saca subscriberCount", () => {
    expect(leerSuscriptoresYouTube({ items: [{ statistics: { subscriberCount: "560" } }] })).toBe(560);
  });
  it("YouTube: canal oculto, vacío o inexistente devuelve null", () => {
    expect(leerSuscriptoresYouTube({ items: [{ statistics: { hiddenSubscriberCount: true } }] })).toBeNull();
    expect(leerSuscriptoresYouTube({ items: [] })).toBeNull();
    expect(leerSuscriptoresYouTube({})).toBeNull();
  });
});

describe("Aprendiendo", () => {
  it("muestra el total con separador de miles", () => {
    render(<Aprendiendo total={1794} />);
    expect(screen.getByTestId("aprendiendo").textContent).toMatch(/1\.794\s*personas están aprendiendo chino con la vaca/);
  });
  it("en singular con 1", () => {
    render(<Aprendiendo total={1} />);
    expect(screen.getByTestId("aprendiendo").textContent).toMatch(/persona está aprendiendo/);
  });
  it("con 0 no se muestra", () => {
    const { container } = render(<Aprendiendo total={0} />);
    expect(container.textContent).toBe("");
  });
});
