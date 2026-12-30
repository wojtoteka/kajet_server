/*
  Adresy pod /api/auth, które Auth.js naprawdę obsługuje.

  Trasa [...nextauth] łapie wszystko, co zaczyna się od /api/auth/, więc trafiały
  do niej też boty szukające plików z hasłami (/api/auth/.env, /api/auth/env.js)
  i wejścia zwykłym GET na adresy, które przyjmują tylko formularz
  (/api/auth/signin/google, /api/auth/callback/credentials). Auth.js zgłasza
  każde takie zapytanie jako błąd, a na te drugie odpowiada jeszcze „Logowanie
  przez Google nie działa na tym serwerze". Nic się nie psuje, tylko dziennik
  wygląda jak awaria.

  Dlatego do Auth.js idą tylko adresy z tego spisu, a reszta dostaje 404 jak
  każdy nieznany adres API. Nowy sposób logowania trzeba tu dopisać. Logowania
  i wylogowania ze strony spis nie dotyczy: to akcje serwera, które wołają
  Auth.js bezpośrednio, z pominięciem tej trasy.
*/

const PREFIX = "/api/auth/";

const HANDLED: Record<string, ReadonlySet<string>> = {
  GET: new Set([
    "callback/google",
    "csrf",
    "error",
    "providers",
    "session",
    "signin",
    "signout",
    "verify-request",
  ]),
  POST: new Set([
    "callback/credentials",
    "session",
    "signin",
    "signin/credentials",
    "signin/google",
    "signout",
  ]),
};

/** Czy zapytanie ma obsłużyć Auth.js. Jeśli nie, odpowiadamy 404 sami. */
export function handledByAuth(method: string, address: string): boolean {
  const { pathname } = new URL(address);
  if (!pathname.startsWith(PREFIX)) return false;
  return HANDLED[method]?.has(pathname.slice(PREFIX.length)) ?? false;
}
