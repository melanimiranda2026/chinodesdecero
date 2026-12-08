import { afterEach, expect, test } from "vitest";
import { render } from "@testing-library/react";
import { AlAbrir } from "@/components/casa/AlAbrir";

afterEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  window.history.replaceState(null, "", "/");
});

test("al abrir cualquier página con ?yo=1 la marca queda guardada, sin esperar un evento", () => {
  window.history.replaceState(null, "", "/?yo=1");
  render(<AlAbrir />);
  expect(localStorage.getItem("cdc.duena")).toBe("1");
});

test("?yo=0 la quita al abrir", () => {
  localStorage.setItem("cdc.duena", "1");
  window.history.replaceState(null, "", "/?yo=0");
  render(<AlAbrir />);
  expect(localStorage.getItem("cdc.duena")).toBeNull();
});

test("al abrir en /?v=abc guarda el origen y sigue aplicando ?yo=1", () => {
  window.history.replaceState(null, "", "/?v=abc&yo=1");
  render(<AlAbrir />);
  expect(sessionStorage.getItem("cdc.origen")).toBe("abc");
  expect(localStorage.getItem("cdc.duena")).toBe("1");
});
