import Link from "next/link";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { newNoteFolderFor, newNoteHref } from "@/lib/new-note-folder";
import { libraryReturn } from "@/lib/library-return";
import { KajetMark } from "@/components/KajetMark";
import { CodeNotePanel } from "@/components/CodeNotePanel";
import { NoteLive } from "@/components/NoteLive";
import { languageOptions } from "@/lib/code-note";
import { LANGUAGES, runnerState } from "@/lib/code-runner";
import { settings } from "@/lib/settings";
import { readWritingSettings } from "@/lib/writing-settings";
import {
  saveCodeNote,
  runCodeAction,
  askAssistant,
  undoAssistant,
  readAiConversation,
  clearAiConversation,
} from "@/app/note/[id]/actions";
import { aiVisibleFor } from "@/lib/ai/access";
import { currentWords } from "@/lib/language";

export async function generateMetadata() {
  return { title: (await currentWords()).metaNewCode };
}

export default async function NewCodeNotePage({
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
  if (!user) redirect(`/signin?next=${encodeURIComponent(newNoteHref("/note/new/code", requestedFolder, back))}`);
  const folder = await newNoteFolderFor(user.id, requestedFolder);
  const returnHref = libraryReturn(back, folder.folderId);

  const words = await currentWords();
  const state = await runnerState();
  const canRun = settings.code.enabled && state.works && user.canRunCode;
  const runnerHint = !settings.code.enabled
    ? words.codeDisabledHere
    : !user.canRunCode
      ? words.codeDisabledForAccount
      : state.description;

  const defaultLang = LANGUAGES[0]?.id ?? "python";

  return (
    <main className="page wide">
      <KajetMark home={returnHref} caption={user.login} />

      <div className="row-spread" style={{ marginBottom: 18 }}>
        <div>
          <p className="eyebrow">{words.newNoteEyebrow}</p>
          <h1 style={{ marginBottom: 4 }}>{words.newCodeNoteTitle}</h1>
          <p className="small" style={{ margin: 0 }}>
            {words.newCodeNoteAbout}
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
        <CodeNotePanel
          saveAction={saveCodeNote}
          runAction={runCodeAction}
          title=""
          language={defaultLang}
          source=""
          languages={languageOptions()}
          canRun={canRun}
          runnerHint={runnerHint}
          autoSave={readWritingSettings(user).autoSave}
          submitLabel={words.createFileButton}
          newNoteFolder={folder}
        />
      </NoteLive>
    </main>
  );
}
