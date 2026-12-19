/*
  Część instrumentation.ts dla procesu Node.js - patrz uwaga tam, czemu
  leży w osobnym pliku.
*/

export async function registerNode() {
  // Boty i stare karty pukające nieznanymi akcjami serwera - patrz quiet-logs.ts.
  const { installQuietLogs } = await import("@/lib/quiet-logs");
  installQuietLogs();

  /*
    Strefa czasowa, zanim cokolwiek policzy jakąkolwiek datę.

    Bez tego „północ" znaczyła tyle, ile pokazuje zegar maszyny - a serwery
    stoją domyślnie na UTC. Limit KajetAI zeruje się o północy i tak mówi
    komunikat; na UTC zerowałby się latem o drugiej w nocy, czyli komunikat
    kłamałby o dwie godziny. Tą samą strefą idą też daty widoczne na stronie:
    data założenia konta, termin kodu zaproszenia, godziny w dzienniku.

    Node od wersji 16 przyjmuje zmianę `process.env.TZ` w locie i stosuje ją
    do dat tworzonych PÓŹNIEJ, a `register` chodzi, zanim serwer zacznie
    cokolwiek obsługiwać. Nadpisujemy tu TZ świadomie, także gdy coś już je
    ustawiło: innej strefy chce się przez KAJET_TZ (patrz settings.timeZone),
    a nie przez TZ, które maszyna potrafi ustawić sama i bez pytania.
  */
  const { settings } = await import("@/lib/settings");
  process.env.TZ = settings.timeZone;

  // Bez czekania: start nie stoi na bazie, a braki i tak padną w dzienniku.
  const { checkDatabaseSchema } = await import("@/lib/schema-check");
  void checkDatabaseSchema();

  const { startTrashSweeper } = await import("@/lib/trash");
  startTrashSweeper();

  const { startInactiveSweeper } = await import("@/lib/inactive");
  startInactiveSweeper();

  const { startLimitSweeper } = await import("@/lib/rate-limit");
  startLimitSweeper();

  const { startLiveSweeper } = await import("@/lib/live/changes");
  startLiveSweeper();

  const { startNotePacker } = await import("@/lib/note-packer");
  startNotePacker();
}
