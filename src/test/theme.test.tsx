import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ThemeProvider, ThemeToggle, THEME_STORAGE_KEY, themeBootstrap } from "@/components/hub/ThemeProvider";

afterEach(() => {
  cleanup(); vi.restoreAllMocks(); localStorage.clear(); document.documentElement.classList.remove("dark");
});
const mount = () => render(<ThemeProvider><ThemeToggle /></ThemeProvider>);

describe("theme selection", () => {
  it("switches between light and dark and persists the selection", () => {
    mount();
    expect(document.documentElement.classList.contains("dark")).toBe(false);
    fireEvent.click(screen.getByRole("button"));
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("dark");
    fireEvent.click(screen.getByRole("button"));
    expect(document.documentElement.classList.contains("dark")).toBe(false);
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("light");
  });
  it("restores dark mode before paint and after mounting", () => {
    localStorage.setItem(THEME_STORAGE_KEY, "dark");
    new Function(themeBootstrap)();
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    mount();
    fireEvent.click(screen.getByRole("button"));
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("light");
  });
  it("continues switching when storage is blocked", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => { throw new Error("blocked"); });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("blocked"); });
    expect(() => new Function(themeBootstrap)()).not.toThrow();
    mount(); fireEvent.click(screen.getByRole("button"));
    expect(document.documentElement.classList.contains("dark")).toBe(true);
  });
  it("synchronizes changes from another tab", () => {
    mount(); localStorage.setItem(THEME_STORAGE_KEY, "dark");
    fireEvent(window, new StorageEvent("storage", { key: THEME_STORAGE_KEY }));
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    fireEvent.click(screen.getByRole("button"));
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("light");
  });
});