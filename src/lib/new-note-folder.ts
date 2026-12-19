import { prisma } from "@/lib/prisma";
import type { FolderChoice } from "@/components/FolderMoveForm";

/**
 * Folder dla nowej notatki - tak jak w aplikacji: notatka powstaje w folderze,
 * w którym człowiek akurat stoi. Biblioteka dokleja go do odnośników „nowa
 * notatka" jako `?folder=...`, a strona nowej notatki pokazuje wybór folderu
 * już ustawiony na ten właśnie folder.
 *
 * Folder spoza spisu tego konta (stary odnośnik, cudzy folder, "__none")
 * znaczy po prostu: bez folderu.
 */
export type NewNoteFolder = {
  folders: FolderChoice[];
  folderId: string | null;
};

export async function newNoteFolderFor(
  userId: string,
  requested: string | undefined,
): Promise<NewNoteFolder> {
  const folders = await prisma.folder.findMany({
    where: { ownerId: userId },
    orderBy: { name: "asc" },
    select: { id: true, name: true, colorId: true, iconId: true },
  });
  const folderId =
    requested && folders.some((folder) => folder.id === requested) ? requested : null;
  return { folders, folderId };
}

/**
 * Adres nowej notatki danego rodzaju, od razu w podanym folderze. `back` to
 * wartość `back` z library-return.ts: widok biblioteki, do którego wraca
 * „Anuluj" i gotowa notatka.
 */
export function newNoteHref(path: string, folderId: string | null | undefined, back?: string): string {
  const params = new URLSearchParams();
  if (folderId) params.set("folder", folderId);
  if (back) params.set("back", back);
  const query = params.toString();
  return query ? `${path}?${query}` : path;
}
