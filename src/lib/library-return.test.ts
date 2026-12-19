import { describe, expect, it } from "vitest";
import { ALL_NOTES, freshNoteHref, libraryHref, libraryReturn, libraryState, noteHref } from "./library-return";
import { newNoteHref } from "./new-note-folder";

describe("powrót z notatki do biblioteki", () => {
  it("odnośnik do notatki niesie widok biblioteki", () => {
    const back = libraryState({ folder: "f1", page: "2", kind: "HANDWRITTEN" });
    expect(back).toBe("folder=f1&kind=HANDWRITTEN&page=2");
    expect(noteHref("n1", back)).toBe("/note/n1?back=folder%3Df1%26kind%3DHANDWRITTEN%26page%3D2");
    // „Wszystkie" też jest widokiem, z którego się przyszło.
    expect(noteHref("n1", "")).toBe(`/note/n1?back=${ALL_NOTES}`);
  });

  it("„Wróć do listy” wraca do tego samego widoku", () => {
    expect(libraryReturn("folder=f1&kind=HANDWRITTEN&page=2", "inny")).toBe(
      "/library?folder=f1&kind=HANDWRITTEN&page=2",
    );
    expect(libraryReturn("q=zadanie&favorites=1", null)).toBe("/library?q=zadanie&favorites=1");
    expect(libraryReturn("folder=__none", "f1")).toBe("/library?folder=__none");
  });

  it("z „Wszystkie” wraca do „Wszystkie”, choć notatka leży w folderze", () => {
    expect(libraryReturn(ALL_NOTES, "matematyka")).toBe("/library");
    expect(libraryReturn("", "matematyka")).toBe("/library");
    expect(libraryReturn([ALL_NOTES], "matematyka")).toBe("/library");
  });

  it("bez śladu (zakładka, odnośnik spoza biblioteki) wraca do folderu notatki", () => {
    expect(libraryReturn(undefined, "f9")).toBe("/library?folder=f9");
    expect(libraryReturn(undefined, null)).toBe("/library");
    expect(libraryHref("f 1")).toBe("/library?folder=f%201");
  });

  it("nowa notatka niesie widok biblioteki aż do swojego adresu", () => {
    expect(newNoteHref("/note/new", "f1", "folder=f1")).toBe("/note/new?folder=f1&back=folder%3Df1");
    expect(newNoteHref("/note/new/mindmap", null, ALL_NOTES)).toBe(`/note/new/mindmap?back=${ALL_NOTES}`);
    expect(newNoteHref("/note/new", null)).toBe("/note/new");
    expect(freshNoteHref("n2", ALL_NOTES)).toBe(`/note/n2?back=${ALL_NOTES}`);
    expect(freshNoteHref("n2", "q=zadanie")).toBe("/note/n2?back=q%3Dzadanie");
    expect(freshNoteHref("n2", undefined)).toBe("/note/n2");
    expect(freshNoteHref("n2", null)).toBe("/note/n2");
    // Plik zamiast tekstu w polu formularza - jak brak śladu.
    expect(freshNoteHref("n2", new Blob(["x"]))).toBe("/note/n2");
  });

  it("obcy adres nie wyprowadza poza bibliotekę", () => {
    // Podrobiony ślad nie wyprowadza poza bibliotekę - prowadzi do „Wszystkie”.
    expect(libraryReturn("https://zly.example/", "f1")).toBe("/library");
    expect(libraryReturn("x".repeat(5000), "f1")).toBe("/library");
    expect(noteHref("n1", "x".repeat(5000))).toBe(`/note/n1?back=${ALL_NOTES}`);
    expect(libraryReturn("//zly.example", null)).toBe("/library");
    expect(libraryReturn("next=https://zly.example&folder=f1", null)).toBe("/library?folder=f1");
    expect(libraryReturn("page=1%3Bdrop", null)).toBe("/library");
    expect(libraryReturn("favorites=tak", null)).toBe("/library");
    expect(libraryReturn(["folder=a", "folder=b"], null)).toBe("/library?folder=a");
  });
});
