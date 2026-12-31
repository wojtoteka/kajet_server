/*
  PUT /api/v1/folders - do którego folderu trafia zapisywany folder.

  Baza podstawiona jak w share-api.test.ts - sprawdzana jest sama trasa.
  Najważniejsze: brak rodzica zapisuje się jako null, także gdy urządzenie
  przyśle pusty napis. "" szło kiedyś prosto do bazy i odbijało się od klucza
  obcego błędem 500.
*/

import { describe, expect, it, vi } from "vitest";

const USER = { id: "u1", name: "Wojtek", login: "wojtek" };

type Row = { id: string; ownerId: string; parentId: string | null };

async function put(body: unknown, rows: Row[] = []) {
  vi.resetModules();

  const upsert = vi.fn(async (_query: unknown) => ({ updatedAt: new Date(1_000) }));
  const prisma = {
    folder: {
      findUnique: async ({ where }: { where: { id: string } }) =>
        rows.find((row) => row.id === where.id) ?? null,
      upsert,
    },
  };
  vi.doMock("@/lib/prisma", () => ({ prisma }));
  vi.doMock("./prisma", () => ({ prisma }));
  vi.doMock("@/lib/api", async () => {
    const actual = await vi.importActual<typeof import("@/lib/api")>("@/lib/api");
    return { ...actual, userFromRequest: async () => ({ user: USER }) };
  });

  const { PUT } = await import("@/app/api/v1/folders/route");
  const response = await PUT(
    new Request("https://kajet.test/api/v1/folders", { method: "PUT", body: JSON.stringify(body) }),
  );
  const query = upsert.mock.calls[0]?.[0] as
    | { create: { parentId: unknown }; update: { parentId: unknown } }
    | undefined;
  return { status: response.status, created: query?.create.parentId, updated: query?.update.parentId };
}

const FOLDER = { id: "f1", name: "Matematyka" };
const MINE: Row = { id: "p1", ownerId: "u1", parentId: null };

describe("PUT /api/v1/folders", () => {
  it.each([
    ["pusty napis", { ...FOLDER, parentId: "" }],
    ["null", { ...FOLDER, parentId: null }],
    ["brak pola", FOLDER],
    ["folder, którego nie ma", { ...FOLDER, parentId: "nie-ma" }],
    ["sam siebie", { ...FOLDER, parentId: "f1" }],
  ])("%s jako rodzic znaczy: na wierzchu biblioteki", async (_name, body) => {
    expect(await put(body)).toEqual({ status: 200, created: null, updated: null });
  });

  it("własny folder zostaje rodzicem", async () => {
    expect(await put({ ...FOLDER, parentId: "p1" }, [MINE])).toMatchObject({
      status: 200,
      created: "p1",
      updated: "p1",
    });
  });

  it("cudzy folder nie może być rodzicem", async () => {
    const theirs = { ...MINE, ownerId: "kto-inny" };
    expect(await put({ ...FOLDER, parentId: "p1" }, [theirs])).toMatchObject({ created: null });
  });
});
