import { useState } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { matchesTitle, titleSuggestions } from "@/lib/titleSearch";
import { TitleSearch } from "@/components/hub/TitleSearch";

afterEach(cleanup);

describe("title search", () => {
  it("matches title substrings without case sensitivity and trims the search", () => {
    expect(matchesTitle("Workshop Transformation", "  TRANS  ")).toBe(true);
    expect(matchesTitle("Förderskizze", "workshop")).toBe(false);
    expect(matchesTitle("Förderskizze", "")).toBe(true);
  });
  it("suggests only matching distinct titles", () => {
    expect(titleSuggestions(["Workshop A", "Workshop A", "Projekt B"], "work")).toEqual(["Workshop A"]);
    expect(titleSuggestions(["Workshop A"], "")).toEqual([]);
  });
  function Example() {
    const [value, setValue] = useState("");
    return <TitleSearch value={value} onChange={setValue} titles={["Workshop A", "Workshop B", "Projekt C"]} />;
  }
  it("accepts a clicked suggestion and clears the search", () => {
    render(<Example />);
    const input = screen.getByRole("combobox");
    fireEvent.change(input, { target: { value: "work" } });
    fireEvent.click(screen.getByRole("option", { name: "Workshop B" }));
    expect(input).toHaveValue("Workshop B");
    fireEvent.click(screen.getByRole("button", { name: "Titelsuche zurücksetzen" }));
    expect(input).toHaveValue("");
  });
  it("accepts a keyboard suggestion", () => {
    render(<Example />);
    const input = screen.getByRole("combobox");
    fireEvent.change(input, { target: { value: "work" } });
    fireEvent.keyDown(input, { key: "ArrowDown" });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(input).toHaveValue("Workshop A");
  });
});