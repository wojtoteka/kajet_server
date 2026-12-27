/*
  Licznik pobrań APK: liczy ludzi, nie żądania.

  Zestawy nagłówków są przepisane z prawdziwego Chrome'a (kliknięcie w odnośnik
  z atrybutem `download` i bez niego, wejście prosto na adres, fetch), a nie
  wymyślone - warunek oparty na domyśle wyciąłby wszystkie prawdziwe pobrania.
*/

import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  firstDownload,
  looksLikeClick,
  MOST_REMEMBERED,
  REPEAT_WINDOW_MS,
} from "./download-count";

const PHONE =
  "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36";

const CLICK = {
  "user-agent": PHONE,
  "sec-fetch-site": "same-origin",
  "sec-fetch-mode": "navigate",
  "sec-fetch-dest": "empty",
};

function ask(headers: Record<string, string>, method = "GET") {
  return new Request("https://kajet.test/download/file", { method, headers });
}

describe("looksLikeClick", () => {
  it("kliknięcie w odnośnik na stronie to pobranie", () => {
    expect(looksLikeClick(ask(CLICK))).toBe(true);
    expect(
      looksLikeClick(ask({ ...CLICK, "sec-fetch-dest": "document", "sec-fetch-user": "?1" })),
    ).toBe(true);
    expect(looksLikeClick(ask({ ...CLICK, "sec-fetch-site": "same-site" }))).toBe(true);
  });

  it("telefon marki CUBOT nie jest robotem", () => {
    const agent = PHONE.replace("Android 10; K", "Android 11; CUBOT KINGKONG 5");
    expect(looksLikeClick(ask({ ...CLICK, "user-agent": agent }))).toBe(true);
  });

  it("skrypt udający Chrome'a nie ma nagłówków przeglądarki", () => {
    expect(looksLikeClick(ask({ "user-agent": PHONE }))).toBe(false);
    expect(looksLikeClick(ask({ "user-agent": "curl/8.5.0" }))).toBe(false);
    expect(looksLikeClick(ask({}))).toBe(false);
  });

  it("wejście prosto na adres pliku, z obcej strony i przez fetch się nie liczy", () => {
    expect(looksLikeClick(ask({ ...CLICK, "sec-fetch-site": "none" }))).toBe(false);
    expect(looksLikeClick(ask({ ...CLICK, "sec-fetch-site": "cross-site" }))).toBe(false);
    expect(looksLikeClick(ask({ ...CLICK, "sec-fetch-mode": "cors" }))).toBe(false);
  });

  it("robot z prawdziwą przeglądarką, który się przedstawia, się nie liczy", () => {
    for (const agent of [
      "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; Googlebot/2.1; +http://www.google.com/bot.html) Chrome/143.0.0.0 Safari/537.36",
      "Mozilla/5.0 (Linux; Android 6.0.1; Nexus 5X) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36 (compatible; GoogleOther)",
      "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/143.0.0.0 Safari/537.36",
    ]) {
      expect(looksLikeClick(ask({ ...CLICK, "user-agent": agent }))).toBe(false);
    }
  });

  it("pobieranie na zapas i samo HEAD się nie liczą", () => {
    expect(looksLikeClick(ask({ ...CLICK, "sec-purpose": "prefetch" }))).toBe(false);
    expect(looksLikeClick(ask({ ...CLICK, "sec-purpose": "prefetch;prerender" }))).toBe(false);
    expect(looksLikeClick(ask(CLICK, "HEAD"))).toBe(false);
  });
});

describe("firstDownload", () => {
  const from = (ip: string, agent = PHONE) => ask({ "x-real-ip": ip, "user-agent": agent });

  it("jedno urządzenie liczy się raz na dobę, osobno dla każdego wydania", () => {
    const now = Date.now();
    expect(firstDownload(from("192.0.2.1"), "a", now)).toBe(true);
    expect(firstDownload(from("192.0.2.1"), "a", now + 1000)).toBe(false);
    expect(firstDownload(from("192.0.2.1"), "b", now + 1000)).toBe(true);
    expect(firstDownload(from("192.0.2.1"), "a", now + REPEAT_WINDOW_MS)).toBe(true);
  });

  it("dwa urządzenia za jednym adresem to dwa pobrania", () => {
    expect(firstDownload(from("192.0.2.2"), "a")).toBe(true);
    expect(firstDownload(from("192.0.2.2", "Mozilla/5.0 Firefox/146.0"), "a")).toBe(true);
    expect(firstDownload(from("192.0.2.3"), "a")).toBe(true);
  });

  it("spis urządzeń nie rośnie bez końca - wypadają najstarsze", () => {
    expect(firstDownload(from("192.0.2.4"), "pelny")).toBe(true);
    for (let i = 0; i < MOST_REMEMBERED; i += 1) firstDownload(from(`dalej-${i}`), "pelny");

    expect(firstDownload(from(`dalej-${MOST_REMEMBERED - 1}`), "pelny")).toBe(false);
    expect(firstDownload(from("192.0.2.4"), "pelny")).toBe(true);
  });
});

describe("GET /download/file", () => {
  const updateMany = vi.fn(async () => ({ count: 1 }));
  const currentAdmin = vi.fn(async (): Promise<object | null> => null);

  async function route() {
    const file = path.join(await mkdtemp(path.join(tmpdir(), "kajet-apk-")), "plik.apk");
    await writeFile(file, "PK-apk");

    vi.resetModules();
    vi.doMock("@/lib/prisma", () => ({ prisma: { appRelease: { updateMany } } }));
    vi.doMock("@/lib/auth", () => ({ currentAdmin }));
    vi.doMock("@/lib/language", () => ({ apiWords: async () => ({}) }));
    vi.doMock("@/lib/app-release", () => ({
      currentRelease: async () => ({ id: "r1", hash: "abc", fileName: "kajet.apk", version: "1" }),
      downloadName: () => "kajet.apk",
      releasePath: () => file,
    }));
    return (await import("@/app/download/file/route")).GET;
  }

  /** Pobiera plik do końca i oddaje dolicznikowi chwilę, bo idzie obok. */
  async function fetchFile(get: (request: Request) => Promise<Response>, request: Request) {
    const response = await get(request);
    expect(await response.text()).toBe("PK-apk");
    await new Promise((done) => setTimeout(done, 5));
  }

  beforeEach(() => {
    updateMany.mockClear();
    currentAdmin.mockResolvedValue(null);
  });

  it("liczy kliknięcie raz, choć plik oddaje za każdym razem", async () => {
    const get = await route();
    await fetchFile(get, ask(CLICK));
    await fetchFile(get, ask(CLICK));

    expect(updateMany).toHaveBeenCalledTimes(1);
    expect(updateMany).toHaveBeenCalledWith({
      where: { id: "r1" },
      data: { downloads: { increment: 1 } },
    });
  });

  it("robot dostaje plik, ale licznik stoi", async () => {
    const get = await route();
    await fetchFile(get, ask({ "user-agent": PHONE }));
    expect(updateMany).not.toHaveBeenCalled();
  });

  it("administrator sprawdzający własne wydanie się nie liczy", async () => {
    currentAdmin.mockResolvedValue({ id: "u1" });
    const get = await route();
    await fetchFile(get, ask(CLICK));
    expect(updateMany).not.toHaveBeenCalled();
  });

  it("padnięta baza nie przerywa wysyłania pliku", async () => {
    updateMany.mockRejectedValueOnce(new Error("baza leży"));
    const get = await route();
    await fetchFile(get, ask(CLICK));
  });
});
