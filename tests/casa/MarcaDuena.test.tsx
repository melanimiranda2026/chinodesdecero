import { afterEach, expect, test } from "vitest";
import { render } from "@testing-library/react";
import { MarcaDuena } from "@/components/casa/MarcaDuena";

afterEach(() => {
  localStorage.clear();
  window.history.replaceState(null, "", "/");
});

test("al abrir cualquier página con ?yo=1 la marca queda guardada, sin esperar un evento", () => {
  window.history.replaceState(null, "", "/?yo=1");
  render(<MarcaDuena />);
  expect(localStorage.getItem("cdc.duena")).toBe("1");
});

test("?yo=0 la quita al abrir", () => {
  localStorage.setItem("cdc.duena", "1");
  window.history.replaceState(null, "", "/?yo=0");
  render(<MarcaDuena />);
  expect(localStorage.getItem("cdc.duena")).toBeNull();
});
