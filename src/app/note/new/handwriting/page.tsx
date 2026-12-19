import Link from "next/link";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { newNoteFolderFor, newNoteHref } from "@/lib/new-note-folder";
import { libraryReturn } from "@/lib/library-return";
import { KajetMark } from "@/components/KajetMark";
import { HandwritingEditor } from "@/components/HandwritingEditor";
import { defaultHandwritingSeed } from "@/lib/handwriting-note";
import { readWritingSettings } from "@/lib/writing-settings";
import { saveHandwritingNote, uploadAttachment } from "../../[id]/actions";
import { currentWords } from "@/lib/language";

export async function generateMetadata() {
  return { title: (await currentWords()).metaNewHandwriting };
}

export default async function NewHandwritingPage({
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
  if (!user) redirect(`/signin?next=${encodeURIComponent(newNoteHref("/note/new/handwriting", requestedFolder, back))}`);
  const folder = await newNoteFolderFor(user.id, requestedFolder);
  const returnHref = libraryReturn(back, folder.folderId);

  const words = await currentWords();

  return (
    <main className="page wide">
      <KajetMark home={returnHref} caption={user.login} />

      <div className="row-spread" style={{ marginBottom: 18 }}>
        <div>
          <p className="eyebrow">{words.newNoteEyebrow}</p>
          <h1 style={{ marginBottom: 4 }}>{words.newHandwritingTitle}</h1>
          <p className="small" style={{ margin: 0 }}>
            {words.newHandwritingAbout}
          </p>
        </div>
        <Link className="button compact" href={returnHref}>
          {words.cancel}
        </Link>
      </div>

      <HandwritingEditor
        action={saveHandwritingNote}
        uploadAction={uploadAttachment}
        title=""
        initial={defaultHandwritingSeed()}
        autoSave={readWritingSettings(user).autoSave}
        submitLabel={words.createNoteButton}
        newNoteFolder={folder}
      />
    </main>
  );
}
