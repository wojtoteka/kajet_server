import Link from "next/link";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { newNoteFolderFor, newNoteHref } from "@/lib/new-note-folder";
import { libraryReturn } from "@/lib/library-return";
import { KajetMark } from "@/components/KajetMark";
import { TextNoteEditor } from "@/components/TextNoteEditor";
import { NoteLive } from "@/components/NoteLive";
import { readWritingSettings } from "@/lib/writing-settings";
import {
  saveTextNote,
  uploadAttachment,
  askAssistant,
  undoAssistant,
  readAiConversation,
  clearAiConversation,
} from "../[id]/actions";
import { aiVisibleFor } from "@/lib/ai/access";
import { currentWords } from "@/lib/language";

export async function generateMetadata() {
  return { title: (await currentWords()).metaNewText };
}

export default async function NewTextNotePage({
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
  if (!user) redirect(`/signin?next=${encodeURIComponent(newNoteHref("/note/new", requestedFolder, back))}`);
  const folder = await newNoteFolderFor(user.id, requestedFolder);
  const returnHref = libraryReturn(back, folder.folderId);

  // Nowa notatka startuje z wyglądem wybranym w „Moje konto".
  const words = await currentWords();
  const writing = readWritingSettings(user);

  return (
    <main className="page wide">
      <KajetMark home={returnHref} caption={user.login} />

      <div className="row-spread" style={{ marginBottom: 18 }}>
        <div>
          <p className="eyebrow">{words.newNoteEyebrow}</p>
          <h1 style={{ marginBottom: 4 }}>{words.newTextNoteTitle}</h1>
          <p className="small" style={{ margin: 0 }}>
            {words.newTextNoteAbout}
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
        <TextNoteEditor
          action={saveTextNote}
          uploadAction={uploadAttachment}
          title=""
          markdown=""
          appearance={{
            font: writing.font,
            fontSize: writing.fontSize,
            textColor: 0,
            align: writing.align,
          }}
          autoSave={writing.autoSave}
          bold={writing.bold}
          submitLabel={words.createNoteButton}
          newNoteFolder={folder}
        />
      </NoteLive>
    </main>
  );
}
