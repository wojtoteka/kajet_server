"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { currentUser } from "@/lib/auth";
import { shareMail, send } from "@/lib/mail";
import { settings } from "@/lib/settings";
import { shareUrl, createShare } from "@/lib/sharing";
import { titleFromMarkdown, titleFromMindMap } from "@/lib/note-title";
import {
  upsertNoteForUser,
  upsertCodeNoteForUser,
  setNoteDeletedForUser,
  setNoteFavoriteForUser,
  purgeNoteForUser,
} from "@/lib/note-write";
import { buildTextNoteContent, parseExistingTextDocument, unixLineEnds } from "@/lib/text-note";
import {
  buildMindMapNoteContent,
  parseExistingMindMapDocument,
} from "@/lib/mindmap-note";
import {
  buildHandwritingNoteContent,
  parseExistingHandwritingDocument,
} from "@/lib/handwriting-note";
import { freshNoteHref, libraryReturn } from "@/lib/library-return";
import {
  buildCodeNoteContent,
  parseCodeNote,
  guessLanguageFromTitle,
  isCodeNoteLanguage,
} from "@/lib/code-note";
import type { MindEdge, MindNode, Page } from "@/lib/document";
import { LANGUAGES, run, runnerState } from "@/lib/code-runner";
import { checkLimit, takeSlot } from "@/lib/run-limits";
import { currentLanguage, currentWords } from "@/lib/language";
import {
  attachmentAddedMsg,
  attachmentRemovedMsg,
  shareMailSentMsg,
} from "@/lib/i18n";
import { aiVisibleFor } from "@/lib/ai/access";
import { runAiEdit } from "@/lib/ai/run";
import { forgetTurns, recentTurns } from "@/lib/ai/history";
import {
  mayUpload,
  resolveUploadMime,
  safeAttachmentName,
  storeAttachment,
  RefusedUpload,
} from "@/lib/files";
import {
  deleteAttachmentFileIfUnused,
  removeAttachmentRecord,
} from "@/lib/attachment-delete";
import { reserveBytes, changeUsed } from "@/lib/quota";
import type { ChangeOrigin } from "@/lib/live/changes";

/**
 * Kto zapisuje - dla edycji na żywo. Karta przysyła swój identyfikator
 * w polu `liveClient`, żeby poznać echo własnego zapisu w strumieniu zmian.
 */
function liveOrigin(
  user: { id: string; login: string; name?: string | null },
  data: FormData,
): ChangeOrigin {
  return {
    authorId: user.id,
    authorName: user.login || user.name || "",
    clientId: String(data.get("liveClient") ?? ""),
  };
}

export type Result = {
  error?: string;
  success?: string;
  /**
   * Zapis odbił się od nowszej wersji. Edytor z edycją na żywo nie pokazuje
   * wtedy błędu - dociąga zmianę, scala ją i zapisuje jeszcze raz.
   */
  conflict?: boolean;
  copyable?: { value: string; label?: string };
  /** Wersja po zapisie - autozapis wysyła ją jako baseVersion kolejnego. */
  version?: number;
  /**
   * Identyfikator notatki założonej przez autozapis. Ręczny zapis nowej
   * notatki kończy się przekierowaniem, ale autozapis nie może wyrzucić
   * człowieka ze środka pisania - dostaje więc identyfikator i od tej pory
   * dopisuje do tej samej notatki (adres w pasku podmienia sama strona).
   */
  noteId?: string;
  /**
   * Nazwa świeżo wysłanego załącznika. Edytor wstawia po niej zdjęcie prosto
   * w treść notatki, zamiast kazać człowiekowi przepisywać nazwę ręcznie.
   */
  attachment?: { name: string };
  /**
   * Tytuł podpowiedziany z treści - odsyłany tylko wtedy, gdy człowiek nie
   * wpisał własnego. Edytor wstawia go do swojego pola i od tej chwili
   * podpowiedź już się nie powtarza.
   */
  title?: string;
};

/** Czy to zapis w tle (z useAutosave), czy kliknięcie w „Zapisz". */
function isAutosave(data: FormData): boolean {
  return String(data.get("autosave") ?? "") === "1";
}

/**
 * Folder, do którego trafia NOWA notatka - tak jak w aplikacji, gdzie notatka
 * powstaje w folderze, w którym akurat się stoi. Strona nowej notatki przysyła
 * go w polu `folderId` (pusty albo "__none" znaczy: bez folderu).
 *
 * Przy zapisie notatki, która już istnieje, pole jest pomijane: folder
 * zmienia się w bibliotece, a otwarty edytor nie może cofać notatki do
 * folderu, z którym ją kiedyś otwarto. Cudzy albo nieistniejący folder
 * odsiewa resolveFolderId - notatka ląduje wtedy poza folderami.
 */
function newNoteFolder(data: FormData, existingId: string | undefined): string | null | undefined {
  if (existingId) return undefined;
  const raw = data.get("folderId");
  if (raw == null) return undefined;
  const value = String(raw).trim();
  if (!value || value === "__none" || value.length > 64) return null;
  return value;
}

const textNoteForm = z.object({
  noteId: z.string().min(1).max(64).optional(),
  title: z.string().max(300),
  markdown: z.string().max(2_000_000),
  baseVersion: z.coerce.number().int().min(0).optional(),
  // Whole-note appearance, the same fields the tablet keeps in content.json.
  font: z.enum(["body", "heading", "mono"]).optional(),
  fontSize: z.coerce.number().min(0).max(48).optional(),
  // Barwa pisma całej notatki: liczba ARGB ze znakiem, jak w content.json.
  textColor: z.coerce.number().int().min(-2147483648).max(2147483647).optional(),
  align: z.enum(["left", "center", "right"]).optional(),
});

export async function saveTextNote(_previous: Result, data: FormData): Promise<Result> {
  const user = await currentUser();
  if (!user) return { error: (await currentWords()).apiMustSignIn };

  const parsed = textNoteForm.safeParse({
    noteId: data.get("noteId") || undefined,
    title: data.get("title") ?? "",
    markdown: data.get("markdown") ?? "",
    baseVersion: data.get("baseVersion") ?? 0,
    font: data.get("font") || undefined,
    fontSize: data.get("fontSize") ?? undefined,
    textColor: data.get("textColor") ?? undefined,
    align: data.get("align") || undefined,
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? (await currentWords()).actCheckWhatYouTyped };
  }

  // Formularz przyszedł z "\r\n" w miejscu każdego "\n" - patrz unixLineEnds.
  const markdown = unixLineEnds(parsed.data.markdown);
  /*
    Pusty tytuł bierzemy z pierwszego wiersza treści - inaczej spis zapełniał
    się notatkami „Bez nazwy", nie do odróżnienia od siebie. Wpisany tytuł
    zawsze wygrywa.
  */
  const title = parsed.data.title.trim() || titleFromMarkdown(markdown) || "Bez nazwy";
  const existingId = parsed.data.noteId;

  let noteId = existingId;
  let existingDocument = null;
  let baseVersion = parsed.data.baseVersion ?? 0;
  let favorite = false;
  let tags: string[] | undefined;

  if (existingId) {
    const row = await prisma.note.findUnique({
      where: { id: existingId },
      select: {
        id: true,
        ownerId: true,
        kind: true,
        content: true,
        version: true,
        deletedAt: true,
        favorite: true,
        tags: true,
      },
    });
    if (!row || row.deletedAt) return { error: (await currentWords()).actNoteGone };
    if (row.ownerId !== user.id) return { error: (await currentWords()).apiNoteNotYours };
    if (row.kind !== "TEXT") {
      return { error: (await currentWords()).actOnlyTextNotes };
    }
    existingDocument = parseExistingTextDocument(row.content);
    favorite = row.favorite;
    tags = row.tags ? row.tags.split("|").filter(Boolean) : [];
    if (baseVersion <= 0) baseVersion = row.version;
  } else {
    noteId = randomUUID();
    baseVersion = 0;
  }

  const content = buildTextNoteContent({
    id: noteId!,
    title,
    markdown,
    appearance: {
      font: parsed.data.font,
      fontSize: parsed.data.fontSize,
      textColor: parsed.data.textColor,
      align: parsed.data.align,
    },
    existing: existingDocument,
  });

  const outcome = await upsertNoteForUser(user.id, {
    id: noteId!,
    title,
    kind: "TEXT",
    content,
    baseVersion,
    favorite,
    tags,
    folderId: newNoteFolder(data, existingId),
  }, liveOrigin(user, data));

  if (outcome.status === "error") {
    return { error: outcome.message };
  }
  if (outcome.status === "conflict") {
    return {
      error:
        outcome.message +
        (await currentWords()).actRefreshAfterConflict,
      conflict: true,
    };
  }

  revalidatePath("/library");
  // Przy autozapisie NIE odświeżamy ścieżki otwartej notatki: to przerysowuje
  // całą stronę w trakcie pisania. Nagłówek z numerem wersji poczeka do
  // najbliższego wejścia na stronę, treść i tak jest już na serwerze.
  if (!isAutosave(data)) revalidatePath(`/note/${noteId}`);

  if (!existingId && !isAutosave(data)) {
    redirect(freshNoteHref(noteId!, data.get("back")));
  }

  return {
    success:
      outcome.status === "unchanged"
        ? (await currentWords()).actNothingChanged
        : (await currentWords()).actSavedNote,
    // Autozapis podaje tę wersję jako baseVersion następnego zapisu -
    // bez tego drugi zapis z rzędu wpadałby w konflikt sam ze sobą.
    version: outcome.version,
    noteId: existingId ? undefined : noteId,
    /*
      Tytuł podpowiedziany z treści wraca do edytora, żeby wpisał go do
      swojego pola.

      Bez tego pole tytułu zostawało puste, więc KAŻDY kolejny autozapis
      liczył tytuł od nowa z aktualnej treści - a ta rosła razem
      z pierwszym wierszem. Stąd w spisie tytuły na trzy wiersze:
      podpowiedź miała działać raz, a działała bez końca.
    */
    title: parsed.data.title.trim() ? undefined : title,
  };
}

const mindMapForm = z.object({
  noteId: z.string().min(1).max(64).optional(),
  title: z.string().max(300),
  mindMapJson: z.string().max(5_000_000),
  baseVersion: z.coerce.number().int().min(0).optional(),
});

export async function saveMindMapNote(_previous: Result, data: FormData): Promise<Result> {
  const user = await currentUser();
  if (!user) return { error: (await currentWords()).apiMustSignIn };

  const parsed = mindMapForm.safeParse({
    noteId: data.get("noteId") || undefined,
    title: data.get("title") ?? "",
    mindMapJson: data.get("mindMapJson") ?? "",
    baseVersion: data.get("baseVersion") ?? 0,
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? (await currentWords()).actCheckWhatYouTyped };
  }

  let mapBody: {
    nodes: MindNode[];
    edges: MindEdge[];
    viewX?: number;
    viewY?: number;
    zoom?: number;
  };
  try {
    const raw = JSON.parse(parsed.data.mindMapJson) as {
      nodes?: MindNode[];
      edges?: MindEdge[];
      viewX?: number;
      viewY?: number;
      zoom?: number;
    };
    mapBody = {
      nodes: Array.isArray(raw.nodes) ? raw.nodes : [],
      edges: Array.isArray(raw.edges) ? raw.edges : [],
      viewX: raw.viewX,
      viewY: raw.viewY,
      zoom: raw.zoom,
    };
  } catch {
    return { error: (await currentWords()).actMindMapUnreadable };
  }

  // Mapa bez tytułu nazywa się od pierwszego opisanego węzła - to prawie
  // zawsze jej środek, czyli temat całej mapy.
  const title =
    parsed.data.title.trim() || titleFromMindMap(mapBody.nodes) || "Bez nazwy";
  const existingId = parsed.data.noteId;

  let noteId = existingId;
  let existingDocument = null;
  let baseVersion = parsed.data.baseVersion ?? 0;
  let favorite = false;
  let tags: string[] | undefined;

  if (existingId) {
    const row = await prisma.note.findUnique({
      where: { id: existingId },
      select: {
        id: true,
        ownerId: true,
        kind: true,
        content: true,
        version: true,
        deletedAt: true,
        favorite: true,
        tags: true,
      },
    });
    if (!row || row.deletedAt) return { error: (await currentWords()).actNoteGone };
    if (row.ownerId !== user.id) return { error: (await currentWords()).apiNoteNotYours };
    if (row.kind !== "MINDMAP") return { error: (await currentWords()).actNotAMindMap };
    existingDocument = parseExistingMindMapDocument(row.content);
    favorite = row.favorite;
    tags = row.tags ? row.tags.split("|").filter(Boolean) : [];
    if (baseVersion <= 0) baseVersion = row.version;
  } else {
    noteId = randomUUID();
    baseVersion = 0;
  }

  const content = buildMindMapNoteContent({
    id: noteId!,
    title,
    nodes: mapBody.nodes,
    edges: mapBody.edges,
    viewX: mapBody.viewX,
    viewY: mapBody.viewY,
    zoom: mapBody.zoom,
    existing: existingDocument,
  });

  const outcome = await upsertNoteForUser(user.id, {
    id: noteId!,
    title,
    kind: "MINDMAP",
    content,
    baseVersion,
    favorite,
    tags,
    folderId: newNoteFolder(data, existingId),
  }, liveOrigin(user, data));

  if (outcome.status === "error") return { error: outcome.message };
  if (outcome.status === "conflict") {
    return {
      error:
        outcome.message +
        (await currentWords()).actRefreshAfterConflict,
      conflict: true,
    };
  }

  revalidatePath("/library");
  if (!isAutosave(data)) revalidatePath(`/note/${noteId}`);
  if (!existingId && !isAutosave(data)) redirect(freshNoteHref(noteId!, data.get("back")));

  return {
    success:
      outcome.status === "unchanged"
        ? (await currentWords()).actNothingChanged
        : (await currentWords()).actSavedNote,
    // Autozapis podaje tę wersję jako baseVersion następnego zapisu -
    // bez tego drugi zapis z rzędu wpadałby w konflikt sam ze sobą.
    version: outcome.version,
    noteId: existingId ? undefined : noteId,
    /*
      Tytuł podpowiedziany z treści wraca do edytora, żeby wpisał go do
      swojego pola.

      Bez tego pole tytułu zostawało puste, więc KAŻDY kolejny autozapis
      liczył tytuł od nowa z aktualnej treści - a ta rosła razem
      z pierwszym wierszem. Stąd w spisie tytuły na trzy wiersze:
      podpowiedź miała działać raz, a działała bez końca.
    */
    title: parsed.data.title.trim() ? undefined : title,
  };
}

const handwritingForm = z.object({
  noteId: z.string().min(1).max(64).optional(),
  title: z.string().max(300),
  handwritingJson: z.string().max(20_000_000),
  baseVersion: z.coerce.number().int().min(0).optional(),
});

export async function saveHandwritingNote(_previous: Result, data: FormData): Promise<Result> {
  const user = await currentUser();
  if (!user) return { error: (await currentWords()).apiMustSignIn };

  const parsed = handwritingForm.safeParse({
    noteId: data.get("noteId") || undefined,
    title: data.get("title") ?? "",
    handwritingJson: data.get("handwritingJson") ?? "",
    baseVersion: data.get("baseVersion") ?? 0,
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? (await currentWords()).actCheckWhatYouTyped };
  }

  let hwBody: { pageMode?: string; background?: string; pages: Page[] };
  try {
    const raw = JSON.parse(parsed.data.handwritingJson) as {
      pageMode?: string;
      background?: string;
      pages?: Page[];
    };
    if (!Array.isArray(raw.pages) || raw.pages.length === 0) {
      return { error: (await currentWords()).actHandwritingNeedsPage };
    }
    hwBody = {
      pageMode: raw.pageMode,
      background: raw.background,
      pages: raw.pages,
    };
  } catch {
    return { error: (await currentWords()).actHandwritingUnreadable };
  }

  const title = parsed.data.title.trim() || "Bez nazwy";
  const existingId = parsed.data.noteId;

  let noteId = existingId;
  let existingDocument = null;
  let baseVersion = parsed.data.baseVersion ?? 0;
  let favorite = false;
  let tags: string[] | undefined;

  if (existingId) {
    const row = await prisma.note.findUnique({
      where: { id: existingId },
      select: {
        id: true,
        ownerId: true,
        kind: true,
        content: true,
        version: true,
        deletedAt: true,
        favorite: true,
        tags: true,
      },
    });
    if (!row || row.deletedAt) return { error: (await currentWords()).actNoteGone };
    if (row.ownerId !== user.id) return { error: (await currentWords()).apiNoteNotYours };
    if (row.kind !== "HANDWRITTEN") return { error: (await currentWords()).actNotHandwriting };
    existingDocument = parseExistingHandwritingDocument(row.content);
    favorite = row.favorite;
    tags = row.tags ? row.tags.split("|").filter(Boolean) : [];
    if (baseVersion <= 0) baseVersion = row.version;
  } else {
    noteId = randomUUID();
    baseVersion = 0;
  }

  const content = buildHandwritingNoteContent({
    id: noteId!,
    title,
    pages: hwBody.pages,
    pageMode: hwBody.pageMode,
    background: hwBody.background,
    existing: existingDocument,
  });

  const outcome = await upsertNoteForUser(user.id, {
    id: noteId!,
    title,
    kind: "HANDWRITTEN",
    content,
    baseVersion,
    favorite,
    tags,
    folderId: newNoteFolder(data, existingId),
  }, liveOrigin(user, data));

  if (outcome.status === "error") return { error: outcome.message };
  if (outcome.status === "conflict") {
    return {
      error:
        outcome.message +
        (await currentWords()).actRefreshAfterConflict,
      conflict: true,
    };
  }

  revalidatePath("/library");
  if (!isAutosave(data)) revalidatePath(`/note/${noteId}`);
  if (!existingId && !isAutosave(data)) redirect(freshNoteHref(noteId!, data.get("back")));

  return {
    success:
      outcome.status === "unchanged"
        ? (await currentWords()).actNothingChanged
        : (await currentWords()).actSavedNote,
    // Autozapis podaje tę wersję jako baseVersion następnego zapisu -
    // bez tego drugi zapis z rzędu wpadałby w konflikt sam ze sobą.
    version: outcome.version,
    noteId: existingId ? undefined : noteId,
  };
}

const codeNoteForm = z.object({
  noteId: z.string().min(1).max(64).optional(),
  title: z.string().max(300),
  language: z.string().min(1).max(32),
  source: z.string().max(200_000),
  baseVersion: z.coerce.number().int().min(0).optional(),
});

export async function saveCodeNote(_previous: Result, data: FormData): Promise<Result> {
  const user = await currentUser();
  if (!user) return { error: (await currentWords()).apiMustSignIn };

  const parsed = codeNoteForm.safeParse({
    noteId: data.get("noteId") || undefined,
    title: data.get("title") ?? "",
    language: data.get("language") ?? "python",
    source: data.get("source") ?? "",
    baseVersion: data.get("baseVersion") ?? 0,
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? (await currentWords()).actCheckWhatYouTyped };
  }

  const language = parsed.data.language;
  if (!isCodeNoteLanguage(language)) {
    return { error: (await currentWords()).actLanguageUnsupported };
  }

  const title =
    parsed.data.title.trim() ||
    `program.${LANGUAGES.find((entry) => entry.id === language)?.extension ?? "txt"}`;
  const source = unixLineEnds(parsed.data.source);
  const existingId = parsed.data.noteId;

  let noteId = existingId;
  let baseVersion = parsed.data.baseVersion ?? 0;
  let favorite = false;
  let tags: string[] | undefined;
  let existingMeta: { format?: number; createdAt?: number; tags?: string[]; favorite?: boolean } | null =
    null;

  if (existingId) {
    const row = await prisma.note.findUnique({
      where: { id: existingId },
      select: {
        id: true,
        ownerId: true,
        kind: true,
        content: true,
        version: true,
        deletedAt: true,
        favorite: true,
        tags: true,
      },
    });
    if (!row || row.deletedAt) return { error: (await currentWords()).actNoteGone };
    if (row.ownerId !== user.id) return { error: (await currentWords()).apiNoteNotYours };
    if (row.kind !== "CODE") return { error: (await currentWords()).actNotACodeFile };
    favorite = row.favorite;
    tags = row.tags ? row.tags.split("|").filter(Boolean) : [];
    if (baseVersion <= 0) baseVersion = row.version;
    try {
      const parsedDoc = JSON.parse(row.content) as {
        format?: number;
        createdAt?: number;
        tags?: string[];
        favorite?: boolean;
      };
      existingMeta = parsedDoc;
    } catch {
      existingMeta = { favorite, tags };
    }
  } else {
    noteId = randomUUID();
    baseVersion = 0;
  }

  const content = buildCodeNoteContent({
    id: noteId!,
    title,
    language,
    source,
    existing: existingMeta,
  });

  const outcome = await upsertCodeNoteForUser(user.id, {
    id: noteId!,
    title,
    content,
    baseVersion,
    favorite,
    tags,
    folderId: newNoteFolder(data, existingId),
  }, liveOrigin(user, data));

  if (outcome.status === "error") return { error: outcome.message };
  if (outcome.status === "conflict") {
    return {
      error:
        outcome.message +
        (await currentWords()).actRefreshAfterConflict,
      conflict: true,
    };
  }

  revalidatePath("/library");
  if (!isAutosave(data)) revalidatePath(`/note/${noteId}`);

  if (!existingId && !isAutosave(data)) redirect(freshNoteHref(noteId!, data.get("back")));

  return {
    success:
      outcome.status === "unchanged"
        ? (await currentWords()).actNothingChanged
        : (await currentWords()).actSavedNote,
    // Autozapis podaje tę wersję jako baseVersion następnego zapisu -
    // bez tego drugi zapis z rzędu wpadałby w konflikt sam ze sobą.
    version: outcome.version,
    noteId: existingId ? undefined : noteId,
  };
}

export type RunCodeResult = {
  error?: string;
  output?: string;
  errors?: string;
  exitCode?: number | null;
  interrupted?: boolean;
  timeMs?: number;
  disabled?: string;
};

export async function runCodeAction(
  _previous: RunCodeResult,
  data: FormData,
): Promise<RunCodeResult> {
  const user = await currentUser();
  if (!user) return { error: (await currentWords()).apiMustSignIn };

  if (!user.canRunCode) {
    return {
      error: (await currentWords()).apiCodeRunningOffForAccount,
      disabled: "Konto",
    };
  }

  const state = await runnerState();
  if (!state.works) {
    return { error: state.description, disabled: "Serwer" };
  }

  const language = String(data.get("language") ?? "").trim();
  const code = String(data.get("code") ?? data.get("source") ?? "");
  const input = String(data.get("input") ?? "");

  if (!language) return { error: (await currentWords()).actPickLanguage };
  if (!code.trim()) return { error: (await currentWords()).apiNothingToRun };

  const limit = await checkLimit(user.id, await currentWords());
  if (!limit.allowed) return { error: limit.message };

  const slot = takeSlot(await currentWords());
  if (!slot.taken) return { error: slot.message };

  try {
    const result = await run(language, code, input);
    return {
      output: result.output,
      errors: result.errors,
      exitCode: result.exitCode,
      interrupted: result.interrupted,
      timeMs: result.timeMs,
    };
  } finally {
    slot.release();
  }
}

export async function trashNote(_previous: Result, data: FormData): Promise<Result> {
  const user = await currentUser();
  if (!user) return { error: (await currentWords()).apiMustSignIn };

  const noteId = String(data.get("noteId") ?? "");
  if (!noteId) return { error: (await currentWords()).actWhichNote };

  const outcome = await setNoteDeletedForUser(user.id, noteId, true);
  if (outcome.status === "error") return { error: outcome.message };

  revalidatePath("/library");
  revalidatePath("/library/trash");
  revalidatePath(`/note/${noteId}`);
  // Z powrotem do widoku biblioteki, z którego notatkę otwarto (sprawdzony adres).
  redirect(libraryReturn(String(data.get("back") ?? ""), null));
}

export async function restoreNote(_previous: Result, data: FormData): Promise<Result> {
  const user = await currentUser();
  if (!user) return { error: (await currentWords()).apiMustSignIn };

  const noteId = String(data.get("noteId") ?? "");
  if (!noteId) return { error: (await currentWords()).actWhichNote };

  const outcome = await setNoteDeletedForUser(user.id, noteId, false);
  if (outcome.status === "error") return { error: outcome.message };

  revalidatePath("/library");
  revalidatePath("/library/trash");
  revalidatePath(`/note/${noteId}`);
  redirect(`/note/${noteId}`);
}

export async function purgeNote(_previous: Result, data: FormData): Promise<Result> {
  const user = await currentUser();
  if (!user) return { error: (await currentWords()).apiMustSignIn };

  const noteId = String(data.get("noteId") ?? "");
  if (!noteId) return { error: (await currentWords()).actWhichNote };

  const outcome = await purgeNoteForUser(user.id, noteId);
  if (outcome.status === "error") return { error: outcome.message };

  revalidatePath("/library");
  revalidatePath("/library/trash");
  return { success: (await currentWords()).actNoteDeletedForGood };
}

export async function toggleFavorite(_previous: Result, data: FormData): Promise<Result> {
  const user = await currentUser();
  if (!user) return { error: (await currentWords()).apiMustSignIn };

  const noteId = String(data.get("noteId") ?? "");
  const next = String(data.get("favorite") ?? "") === "1";
  if (!noteId) return { error: (await currentWords()).actWhichNote };

  const outcome = await setNoteFavoriteForUser(user.id, noteId, next);
  if (outcome.status === "error") return { error: outcome.message };

  revalidatePath("/library");
  revalidatePath(`/note/${noteId}`);
  return { success: next ? (await currentWords()).actAddedToFavorites : (await currentWords()).actRemovedFromFavorites };
}

export async function uploadAttachment(_previous: Result, data: FormData): Promise<Result> {
  const user = await currentUser();
  if (!user) return { error: (await currentWords()).apiMustSignIn };

  const noteId = String(data.get("noteId") ?? "");
  const file = data.get("file");
  let name = String(data.get("name") ?? "").trim();

  if (!noteId) return { error: (await currentWords()).actWhichNote };
  if (!(file instanceof File)) return { error: (await currentWords()).actPickFileFirst };
  // Nazwa po oczyszczeniu, bo wchodzi wprost w odnośnik `assets/...` w treści
  // notatki - spacja albo nawias rozbiłyby go i zamiast zdjęcia zostałby tekst.
  name = safeAttachmentName(name || file.name || "plik");

  const note = await prisma.note.findUnique({
    where: { id: noteId },
    select: { id: true, ownerId: true, deletedAt: true },
  });
  if (!note || note.deletedAt) return { error: (await currentWords()).actNoteGone };
  if (note.ownerId !== user.id) return { error: (await currentWords()).apiNoteNotYours };

  if (!mayUpload(file.type)) {
    return { error: (await currentWords()).apiFileKindRefused };
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const mime = resolveUploadMime(file.type, buffer);
  if (!mime) {
    return {
      error:
        (await currentWords()).apiFileContentMismatch,
    };
  }

  const previous = await prisma.attachment.findUnique({
    where: { noteId_name: { noteId, name } },
    select: { id: true, sizeBytes: true, path: true, hash: true },
  });

  const added = buffer.byteLength - (previous?.sizeBytes ?? 0);
  const room = await reserveBytes(user.id, added);
  if (!room.ok) return { error: room.reason };

  let stored;
  try {
    stored = await storeAttachment(user.id, noteId, name, buffer);
  } catch (problem) {
    await changeUsed(user.id, -added);
    // Błędy dysku niosą w treści pełne ścieżki serwera - do przeglądarki
    // idzie tylko zdanie, że się nie udało, a szczegół zostaje w dzienniku.
    console.error("[panel] attachment save", problem);
    return {
      error: problem instanceof RefusedUpload ? problem.message : (await currentWords()).apiFileSaveFailed,
    };
  }

  try {
    await prisma.attachment.upsert({
      where: { noteId_name: { noteId, name } },
      create: {
        noteId,
        name,
        mime,
        sizeBytes: stored.sizeBytes,
        path: stored.path,
        hash: stored.hash,
      },
      update: {
        mime,
        sizeBytes: stored.sizeBytes,
        path: stored.path,
        hash: stored.hash,
      },
    });
  } catch (problem) {
    await changeUsed(user.id, -added);
    // The new hash-based file was written before the database update. If the
    // update failed and nobody else uses this path, do not leave it orphaned.
    await deleteAttachmentFileIfUnused(user.id, noteId, stored.path).catch((cleanupProblem) => {
      console.error("[panel] attachment rollback cleanup", cleanupProblem);
    });
    throw problem;
  }

  // Only now is the old row no longer pointing at its previous path. Cleaning
  // it before the upsert could break the existing attachment if the DB write
  // failed; the reference check also preserves hash-deduplicated files.
  if (previous && previous.path !== stored.path) {
    await deleteAttachmentFileIfUnused(user.id, noteId, previous.path);
  }

  revalidatePath(`/note/${noteId}`);
  return { success: attachmentAddedMsg(await currentWords(), name), attachment: { name } };
}

export async function removeAttachment(_previous: Result, data: FormData): Promise<Result> {
  const user = await currentUser();
  if (!user) return { error: (await currentWords()).apiMustSignIn };

  const noteId = String(data.get("noteId") ?? "");
  const name = String(data.get("name") ?? "");
  if (!noteId || !name) return { error: (await currentWords()).actAttachmentDataMissing };

  const note = await prisma.note.findUnique({
    where: { id: noteId },
    select: { id: true, ownerId: true },
  });
  if (!note) return { error: (await currentWords()).actNoteGone };
  if (note.ownerId !== user.id) return { error: (await currentWords()).apiNoteNotYours };

  const attachment = await prisma.attachment.findUnique({
    where: { noteId_name: { noteId, name } },
  });
  if (!attachment) return { success: (await currentWords()).actAttachmentGone };

  const removed = await removeAttachmentRecord(user.id, attachment);
  if (removed) await changeUsed(user.id, -attachment.sizeBytes);

  revalidatePath(`/note/${noteId}`);
  return { success: attachmentRemovedMsg(await currentWords(), name) };
}

const form = z.object({
  noteId: z.string().min(1),
  permission: z.enum(["READ", "EDIT"]),
  email: z.string().trim().toLowerCase().email().optional().or(z.literal("")),
  anonymousAllowed: z.union([z.literal("on"), z.literal("")]).optional(),
  validDays: z.coerce.number().int().min(0).max(3650).optional(),
});

export async function share(_previous: Result, data: FormData): Promise<Result> {
  const user = await currentUser();
  if (!user) return { error: (await currentWords()).apiMustSignIn };

  const parsed = form.safeParse({
    noteId: data.get("noteId"),
    permission: data.get("permission") ?? "READ",
    email: data.get("email") ?? "",
    anonymousAllowed: data.get("anonymousAllowed") ?? "",
    validDays: data.get("validDays") ?? 0,
  });
  if (!parsed.success) return { error: (await currentWords()).actCheckWhatYouTyped };

  const { noteId, permission, email, anonymousAllowed, validDays } = parsed.data;

  const note = await prisma.note.findUnique({
    where: { id: noteId },
    select: { id: true, title: true, ownerId: true, deletedAt: true },
  });
  if (!note || note.deletedAt) return { error: (await currentWords()).actNoteGone };
  if (note.ownerId !== user.id) {
    return { error: (await currentWords()).actOnlyOwnNote };
  }

  const { token } = await createShare({
    noteId,
    sharedById: user.id,
    permission,
    email: email || null,
    anonymousAllowed: anonymousAllowed === "on",
    expiresInDays: validDays && validDays > 0 ? validDays : null,
  });

  const link = shareUrl(settings.baseUrl, token);
  revalidatePath(`/note/${noteId}`);

  if (email) {
    const sent = await send(
      shareMail(
        email,
        link,
        user.name ?? user.login,
        note.title || (await currentWords()).untitled,
        permission === "EDIT",
        "note",
        await currentLanguage(),
      ),
    );
    return sent
      ? { success: shareMailSentMsg(await currentWords(), email) }
      : {
          success: (await currentWords()).actShareMailFailed,
          copyable: { value: link, label: (await currentWords()).copyLink },
        };
  }

  return {
    success: (await currentWords()).actLinkReady,
    copyable: { value: link, label: (await currentWords()).copyLink },
  };
}

export async function revokeShare(_previous: Result, data: FormData): Promise<Result> {
  const user = await currentUser();
  if (!user) return { error: (await currentWords()).apiMustSignIn };

  const id = String(data.get("id") ?? "");
  const existing = await prisma.share.findUnique({
    where: { id },
    include: { note: { select: { id: true, ownerId: true } } },
  });

  if (!existing || !existing.note) return { success: (await currentWords()).actShareGone };
  if (existing.note.ownerId !== user.id) {
    return { error: (await currentWords()).apiNoteNotYours };
  }

  await prisma.share.delete({ where: { id } });
  revalidatePath(`/note/${existing.note.id}`);

  return { success: (await currentWords()).actShareRevoked };
}

/** Used by new-code page to pick a default language from the title. */
export async function suggestLanguageFromTitle(title: string): Promise<string | null> {
  return guessLanguageFromTitle(title);
}

// --- Asystent KajetAI ---
//
// Panel WWW chodzi tą samą drogą co aplikacja (lib/ai/run.ts). Różnica jest
// jedna: tu tożsamość bierze się z ciasteczka sesji, a nie z tokenu
// urządzenia. Reszta - bramka, limity, walidacja, zapis - jest wspólna.

export type AiAnswer =
  | {
      status: "zmieniono";
      opis: string;
      version: number;
      /** Notatka, jaka była przed zmianą - do tego wraca „Cofnij". */
      before: string;
      /**
       * Identyfikator notatki. Przy notatce zakładanej dopiero teraz panel
       * poznaje go stąd i po zmianie przechodzi na jej stronę.
       */
      noteId: string;
    }
  | { status: "pytanie"; pytanie: string }
  | { status: "konflikt" }
  | { status: "blad"; message: string };

/**
 * Odpowiedź na cofnięcie. Nie ma tu ani treści sprzed zmiany, ani
 * identyfikatora: cofa się notatkę, która już istnieje, i po cofnięciu nie ma
 * czego cofać dalej.
 */
export type AiUndoAnswer =
  | { status: "zmieniono"; opis: string; version: number }
  | { status: "konflikt" }
  | { status: "blad"; message: string };

export async function askAssistant(
  noteId: string,
  instruction: string,
  baseVersion: number,
): Promise<AiAnswer> {
  const user = await currentUser();
  const words = await currentWords();
  // Brak konta i brak uprawnienia dają to samo zdanie. Panel i tak nie
  // pokazuje się nikomu bez uprawnienia, więc to tylko druga bramka.
  if (!user) return { status: "blad", message: words.apiNotSignedIn };

  const outcome = await runAiEdit({ user, noteId, instruction, baseVersion, words });

  if (outcome.status === "ukryte") {
    return { status: "blad", message: words.apiUnknownAddress };
  }
  if (outcome.status === "blad") return { status: "blad", message: outcome.message };
  if (outcome.status === "konflikt") return { status: "konflikt" };
  if (outcome.status === "pytanie") return { status: "pytanie", pytanie: outcome.pytanie };

  revalidatePath(`/note/${noteId}`);
  return {
    status: "zmieniono",
    opis: outcome.opis,
    version: outcome.version,
    before: outcome.before,
    noteId,
  };
}

/**
 * Cofnięcie zmiany asystenta.
 *
 * Zwykły zapis poprzedniej treści, nie osobna droga: stara wersja wraca jako
 * kolejna wersja notatki, więc trafia też na pozostałe urządzenia.
 */
export async function undoAssistant(
  noteId: string,
  content: string,
  baseVersion: number,
): Promise<AiUndoAnswer> {
  const user = await currentUser();
  const words = await currentWords();
  if (!user) return { status: "blad", message: words.apiNotSignedIn };
  if (!aiVisibleFor(user)) return { status: "blad", message: words.apiUnknownAddress };

  const note = await prisma.note.findUnique({
    where: { id: noteId },
    select: { ownerId: true, title: true, kind: true, favorite: true, tags: true },
  });
  if (!note || note.ownerId !== user.id) {
    return { status: "blad", message: words.apiNoteNotYours };
  }

  const tags = note.tags ? note.tags.split("|") : [];
  const saved =
    note.kind === "CODE"
      ? await upsertCodeNoteForUser(user.id, {
          id: noteId,
          title: note.title,
          content,
          baseVersion,
          favorite: note.favorite,
          tags,
        })
      : await upsertNoteForUser(user.id, {
          id: noteId,
          title: note.title,
          kind: note.kind as "TEXT" | "MINDMAP",
          content,
          baseVersion,
          favorite: note.favorite,
          tags,
        });

  if (saved.status === "error") return { status: "blad", message: saved.message };
  if (saved.status === "conflict") return { status: "konflikt" };

  // „Bez zmian" znaczy, że treść do cofnięcia była identyczna z tą, która
  // w notatce już stoi - czyli nic się nie cofnęło. Meldowanie sukcesu w tym
  // miejscu było jedynym powodem, dla którego zepsute cofanie wyglądało na
  // działające.
  if (saved.status === "unchanged") {
    return { status: "blad", message: words.aiUndoFailed };
  }

  revalidatePath(`/note/${noteId}`);
  return {
    status: "zmieniono",
    opis: words.aiUndone,
    version: "version" in saved ? saved.version : baseVersion,
  };
}

export async function readAiConversation(noteId: string): Promise<
  { request: string; reply: string }[]
> {
  const user = await currentUser();
  if (!user || !aiVisibleFor(user)) return [];

  const note = await prisma.note.findUnique({
    where: { id: noteId },
    select: { ownerId: true },
  });
  if (note?.ownerId !== user.id) return [];

  return recentTurns(user.id, noteId);
}

export async function clearAiConversation(noteId: string): Promise<boolean> {
  const user = await currentUser();
  if (!user || !aiVisibleFor(user)) return false;

  const note = await prisma.note.findUnique({
    where: { id: noteId },
    select: { ownerId: true },
  });
  if (note?.ownerId !== user.id) return false;

  await forgetTurns(user.id, noteId);
  return true;
}
