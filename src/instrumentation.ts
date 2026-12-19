/*
  Co Next robi raz, przy podnoszeniu procesu serwera.

  Najpierw strefa czasowa, potem sprawdzenie, czy baza nadąża za kodem, potem
  sprzątanie: kosz, konta, z których nikt nie korzysta, przeterminowane
  liczniki zapór i stare zmiany edycji na żywo. Na końcu pakowanie notatek,
  które leżą w bazie jeszcze rozpakowane.
  Sprzątania nie trzeba dzięki temu wpisywać do crona: proces i tak chodzi pod
  pm2 przez całą dobę, a sprzątanie wisi na jego zegarze.

  Wszystko to leży w instrumentation-node.ts. Next kompiluje ten plik także
  pod brzeg (Edge), a tam nie ma ani bazy, ani dysku, ani modułu `stream`,
  którego chce nodemailer. Webpack zostawia poza paczką import tylko wtedy,
  gdy stoi w martwej gałęzi `if` z NEXT_RUNTIME. Wcześniejsze „jeśli nie
  nodejs, to return" tego nie dawało: `next build` i tak wyrzucał martwy kod,
  ale `next dev` wciągał nodemailera i każda strona kończyła się błędem 500
  („Can't resolve 'stream'").
*/

export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { registerNode } = await import("./instrumentation-node");
    await registerNode();
  }
}
