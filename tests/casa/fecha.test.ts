import { describe, expect, it } from "vitest";
import { diasEntre, hoyLocal } from "@/components/casa/fecha";

describe("fecha", () => {
  it("hoyLocal da el día en hora local", () => {
    expect(hoyLocal(new Date(2026, 11, 6, 23, 59))).toBe("2026-12-06");
  });
  it("diasEntre cuenta días de calendario", () => {
    expect(diasEntre("2026-12-01", "2026-12-08")).toBe(7);
    expect(diasEntre("2026-12-08", "2026-12-01")).toBe(-7);
    expect(diasEntre("2026-11-30", "2026-12-01")).toBe(1);
  });
  it("diasEntre da NaN con fechas inválidas", () => {
    expect(diasEntre("x", "2026-12-01")).toBeNaN();
    expect(diasEntre("2026-12-01", "2026-13-40")).toBeNaN();
  });
});
