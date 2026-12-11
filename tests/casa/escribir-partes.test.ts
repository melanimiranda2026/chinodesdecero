import { afterEach, describe, expect, it } from "vitest";
import { existsSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { escribirPartes } from "../../scripts/iso/dibujo";

describe("escribirPartes", () => {
  let dir = "";
  afterEach(() => dir && rmSync(dir, { recursive: true, force: true }));

  it("borra las partes viejas del mismo cuarto y deja las nuevas", () => {
    dir = mkdtempSync(join(tmpdir(), "partes-"));
    writeFileSync(join(dir, "x__01_old.svg"), "viejo");
    writeFileSync(join(dir, "otro__01_a.svg"), "ajeno");
    escribirPartes("x", [["nueva", 0], ["otra", 1]], ["<g/>", "<g/>"], [], dir);
    const archivos = readdirSync(dir).sort();
    expect(existsSync(join(dir, "x__01_old.svg"))).toBe(false);
    expect(archivos).toEqual(["otro__01_a.svg", "x__01_nueva.svg", "x__02_otra.svg"]);
  });

  it("crea la carpeta si no existe", () => {
    dir = mkdtempSync(join(tmpdir(), "partes-"));
    const sub = join(dir, "no", "existe");
    escribirPartes("x", [["a", 0]], ["<g/>"], [], sub);
    expect(readdirSync(sub)).toEqual(["x__01_a.svg"]);
  });
});
