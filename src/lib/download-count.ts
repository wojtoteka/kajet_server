import { createHash, randomBytes } from "node:crypto";

import { callerAddress } from "./signin-limits";

/*
  Które żądanie o plik APK to pobranie przez człowieka.

  Licznik rósł kiedyś przy każdym GET, więc nabijał go każdy robot, który
  przeszedł po odnośniku ze strony, każdy skaner i każde ponowienie. Teraz
  liczy się tylko kliknięcie w odnośnik na naszej stronie, i to raz na dobę
  z jednego urządzenia. Plik dostaje dalej każdy - tu chodzi o sam licznik.

  Nic nie ginie po drodze: aplikacja przy aktualizacji otwiera stronę
  /download w przeglądarce, sama po plik nie sięga, więc każde prawdziwe
  pobranie jest kliknięciem.

  Nie liczymy „dopiero po wysłaniu całości", choć brzmi to pewniej: nginx
  zabiera plik z Node do swojego bufora od razu, więc tutaj każde pobranie
  wygląda na dokończone, także urwane po pierwszym kilobajcie.
*/

/** Przez ile czasu kolejne pobrania z tego samego urządzenia to wciąż jedno. */
export const REPEAT_WINDOW_MS = 24 * 60 * 60 * 1000;

/** Ile urządzeń pamiętamy naraz. Powyżej wypadają najstarsze. */
export const MOST_REMEMBERED = 10_000;

/*
  Roboty z prawdziwą przeglądarką w środku, które same się przedstawiają.
  „compatible;" mają w nazwie prawie wszystkie (GPTBot, GoogleOther), a żadna
  dzisiejsza przeglądarka. CUBOT to marka telefonów, nie robot.
*/
const ROBOT = /(?<!cu)bot|crawl|spider|headless|lighthouse|compatible;/i;

/**
 * Czy żądanie wygląda na kliknięcie w odnośnik na naszej stronie.
 *
 * Nagłówki Sec-Fetch-* dopisuje sama przeglądarka i skrypt na stronie nie może
 * ich zmienić. Zwykły skrypt pobierający adresy ich nie wysyła, nawet gdy
 * podaje się za Chrome'a, a przeglądarka robota wpuszczona prosto na adres
 * pliku ma w Sec-Fetch-Site „none".
 *
 * Sec-Fetch-User i Sec-Fetch-Dest celowo nie są tu sprawdzane: przy odnośniku
 * z atrybutem `download` Chrome pierwszego nie wysyła wcale, a w drugim daje
 * „empty" - taki warunek wyciąłby wszystkie prawdziwe pobrania.
 */
export function looksLikeClick(request: Request): boolean {
  // Next.js obsługuje HEAD tą samą funkcją co GET.
  if (request.method !== "GET") return false;

  const headers = request.headers;
  if (headers.get("sec-fetch-mode") !== "navigate") return false;

  const site = headers.get("sec-fetch-site");
  if (site !== "same-origin" && site !== "same-site") return false;

  // Przeglądarka pobiera na zapas, zanim ktokolwiek kliknie.
  const purpose = headers.get("sec-purpose") ?? headers.get("purpose") ?? "";
  if (purpose.includes("prefetch")) return false;

  const agent = headers.get("user-agent") ?? "";
  return agent !== "" && !ROBOT.test(agent);
}

/*
  Urządzenia, które już policzono, razem z godziną, o której je zapomnieć.

  Tylko w pamięci procesu i tylko jako skrót z solą losowaną przy starcie:
  polityka prywatności (punkt 3.8) obiecuje, że adresów IP ani informacji
  o przeglądarce osób wchodzących na stronę nigdzie nie zapisujemy. Restart
  czyści spis, więc ktoś może się wtedy policzyć drugi raz - przy statystyce
  to dobra cena za dotrzymanie słowa.
*/
const salt = randomBytes(32);
const remembered = new Map<string, number>();

/**
 * Czy to urządzenie pobiera to wydanie pierwszy raz w ciągu doby. Od razu je
 * zapamiętuje.
 *
 * Urządzenie to adres i przeglądarka razem: za jednym adresem siedzi cały dom
 * albo szkoła, a jedną przeglądarkę mają tysiące ludzi.
 */
export function firstDownload(request: Request, releaseId: string, now = Date.now()): boolean {
  const device = [
    releaseId,
    callerAddress(request) ?? "bez-adresu",
    request.headers.get("user-agent") ?? "",
  ].join("\n");
  const mark = createHash("sha256").update(salt).update(device).digest("base64url");

  // Mapa trzyma kolejność dopisywania, więc przeterminowane leżą na początku.
  for (const [old, until] of remembered) {
    if (until > now && remembered.size < MOST_REMEMBERED) break;
    remembered.delete(old);
  }

  if (remembered.has(mark)) return false;
  remembered.set(mark, now + REPEAT_WINDOW_MS);
  return true;
}
