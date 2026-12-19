import { describe, expect, it } from "vitest";
import { libraryReturn, libraryState, noteHref } from "./library-return";

describe("powrót z notatki do biblioteki", () => {
  it("odnośnik do notatki niesie widok biblioteki", () => {
    const back = libraryState({ folder: "f1", page: "2", kind: "HANDWRITTEN" });
    expect(back).toBe("folder=f1&kind=HANDWRITTEN&page=2");
    expect(noteHref("n1", back)).toBe("/note/n1?back=folder%3Df1%26kind%3DHANDWRITTEN%26page%3D2");
    expect(noteHref("n1", "")).toBe("/note/n1");
  });

  it("„Wróć do listy” wraca do tego samego widoku", () => {
    expect(libraryReturn("folder=f1&kind=HANDWRITTEN&page=2", "inny")).toBe(
      "/library?folder=f1&kind=HANDWRITTEN&page=2",
    );
    expect(libraryReturn("q=zadanie&favorites=1", null)).toBe("/library?q=zadanie&favorites=1");
    expect(libraryReturn("folder=__none", "f1")).toBe("/library?folder=__none");
  });

  it("bez śladu wraca do folderu notatki, a nie do „Wszystkie”", () => {
    expect(libraryReturn(undefined, "f9")).toBe("/library?folder=f9");
    expect(libraryReturn("", null)).toBe("/library");
  });

  it("obcy adres nie wyprowadza poza bibliotekę", () => {
    expect(libraryReturn("https://zly.example/", "f1")).toBe("/library?folder=f1");
    expect(libraryReturn("//zly.example", null)).toBe("/library");
    expect(libraryReturn("next=https://zly.example&folder=f1", null)).toBe("/library?folder=f1");
    expect(libraryReturn("page=1%3Bdrop", null)).toBe("/library");
    expect(libraryReturn("favorites=tak", null)).toBe("/library");
    expect(libraryReturn(["folder=a", "folder=b"], null)).toBe("/library?folder=a");
  });
});
