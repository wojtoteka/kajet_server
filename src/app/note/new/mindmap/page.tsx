import Link from "next/link";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { newNoteFolderFor, newNoteHref } from "@/lib/new-note-folder";
import { libraryReturn } from "@/lib/library-return";
import { KajetMark } from "@/components/KajetMark";
import { MindMapEditor } from "@/components/MindMapEditor";
import { NoteLive } from "@/components/NoteLive";
import { defaultMindMapSeed } from "@/lib/mindmap-note";
import { readWritingSettings } from "@/lib/writing-settings";
import {
  saveMindMapNote,
  askAssistant,
  undoAssistant,
  readAiConversation,
  clearAiConversation,
} from "../../[id]/actions";
import { aiVisibleFor } from "@/lib/ai/access";
import { currentWords } from "@/lib/language";

export async function generateMetadata() {
  return { title: (await currentWords()).metaNewMindMap };
}

export default async function NewMindMapPage({
  searchParams,
}: {
  searchParams: Promise<{ folder?: string; back?: string | string[] }>;
}) {
  const user = await currentUser();
  // Folder, w którym stoi biblioteka - notatka powstaje w nim, jak w aplikacji.
  const params = await searchParams;
  const requestedFolder = params.folder;
  // Widok biblioteki, z którego przyszło się po nową notatkę - patrz library-return.ts.
  const back = typeof params.back === "string" ? params.back : undefined;
  if (!user) redirect(`/signin?next=${encodeURIComponent(newNoteHref("/note/new/mindmap", requestedFolder, back))}`);
  const folder = await newNoteFolderFor(user.id, requestedFolder);
  const returnHref = libraryReturn(back, folder.folderId);

  const words = await currentWords();
  const seed = defaultMindMapSeed();

  return (
    <main className="page wide">
      <KajetMark home={returnHref} caption={user.login} />

      <div className="row-spread" style={{ marginBottom: 18 }}>
        <div>
          <p className="eyebrow">{words.newNoteEyebrow}</p>
          <h1 style={{ marginBottom: 4 }}>{words.newMindMapTitle}</h1>
          <p className="small" style={{ margin: 0 }}>
            {words.newMindMapAbout}
          </p>
        </div>
        <Link className="button compact" href={returnHref}>
          {words.cancel}
        </Link>
      </div>

      {/*
        Asystent stoi tu tak samo jak przy notatce już zapisanej. Notatka
        powstaje w chwili, gdy KajetAI dostaje pierwsze polecenie: panel
        wymusza zapis, ZANIM cokolwiek pojedzie do modelu, bo model czyta
        notatkę z bazy, a nie z ekranu. Dzięki temu można kliknąć „nowa
        notatka" i od razu poprosić o pomoc, nie nazywając jej wcześniej.
      */}
      <NoteLive
        version={0}
        ai={
          aiVisibleFor(user)
            ? {
                version: 0,
                consented: user.aiConsentAt != null,
                askAction: askAssistant,
                undoAction: undoAssistant,
                historyAction: readAiConversation,
                clearAction: clearAiConversation,
              }
            : null
        }
      >
        <MindMapEditor
          action={saveMindMapNote}
          title=""
          initial={{ ...seed, viewX: 0, viewY: 0, zoom: 1 }}
          autoSave={readWritingSettings(user).autoSave}
          submitLabel={words.createMapButton}
          newNoteFolder={folder}
        />
      </NoteLive>
    </main>
  );
}
