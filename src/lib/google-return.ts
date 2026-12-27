/*
  Powrót z Google bez kodu logowania.

  Google zapowiada w swojej konfiguracji, że do każdej odpowiedzi dokłada `iss`,
  ale dokłada go tylko do udanych. Gdy ktoś się rozmyśli, wraca samo `error`,
  a Auth.js sprawdza `iss` jako pierwsze i zgłasza jego brak. To samo dzieje się,
  gdy na adres powrotu wejdzie bot albo ktoś odświeży go bez parametrów.
  W dzienniku ląduje wtedy cały stos błędu, a człowiek czyta „Logowanie przez
  Google nie działa na tym serwerze", choć działa.

  Dlatego odpowiedzi bez kodu odsyłamy na stronę logowania sami. Odpowiedź
  z kodem idzie do Auth.js bez zmian, razem ze sprawdzeniem `iss`.
*/

const GOOGLE_RETURN = "/api/auth/callback/google";

/** Dokąd odesłać powrót bez kodu, albo null, gdy ma go obsłużyć Auth.js. */
export function returnWithoutCode(address: string): string | null {
  const { pathname, searchParams } = new URL(address);
  if (pathname !== GOOGLE_RETURN || searchParams.has("code")) return null;

  const error = searchParams.get("error");
  if (!error || error === "access_denied") return "/signin?error=Callback";

  // Inny powód niż rezygnacja może znaczyć złe ustawienia, więc zostawia ślad.
  // Treść przyszła z adresu: JSON.stringify nie wpuści do dziennika nowych linii.
  console.warn("[auth] Google odesłało błąd:", JSON.stringify(error.slice(0, 80)));
  return "/signin?error=OAuthCallback";
}
