import { correoAutorizado } from "@/lib/panel/acceso";

test("acepta un correo de la lista sin importar mayúsculas ni espacios", () => {
  expect(correoAutorizado("Dueña@X.cl", "otra@y.cl, dueña@x.cl")).toBe(true);
});
test("lista vacía: nadie entra", () => {
  expect(correoAutorizado("a@b.cl", "")).toBe(false);
});
test("sin correo de sesión: no entra", () => {
  expect(correoAutorizado(null, "a@b.cl")).toBe(false);
  expect(correoAutorizado(undefined, "a@b.cl")).toBe(false);
  expect(correoAutorizado("", "a@b.cl")).toBe(false);
});
test("sin variable PANEL_CORREOS: nadie entra", () => {
  expect(correoAutorizado("a@b.cl", undefined)).toBe(false);
});
test("un correo que no está en la lista no entra", () => {
  expect(correoAutorizado("c@b.cl", "a@b.cl,b@b.cl")).toBe(false);
});
test("comas sobrantes no autorizan un correo vacío", () => {
  expect(correoAutorizado(" ", " , ,")).toBe(false);
});
