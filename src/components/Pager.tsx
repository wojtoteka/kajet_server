import Link from "next/link";
import { Icon } from "@/components/Icon";
import { pagerItems } from "@/lib/pager";
import type { Words } from "@/lib/i18n";

/*
  Strony pod spisem notatek: Wcześniejsze, numery stron i Następne.

  Spis wczytuje tylko jedną stronę naraz (PAGE_SIZE w miejscu użycia), więc
  2000 notatek po latach nauki to dwadzieścia lekkich stron, a nie jedna
  lista ciągnąca się bez końca. Szukanie i filtry idą do bazy przed
  podziałem na strony - przeszukują całą bibliotekę, nie bieżącą stronę.

  Komponent serwerowy: [href] to funkcja, a strona i tak rysuje się
  na serwerze.
*/
export function Pager({
  page,
  pages,
  href,
  label,
  words,
}: {
  page: number;
  pages: number;
  href: (page: number) => string;
  /** Nazwa nawigacji dla czytnika ekranu. */
  label: string;
  words: Pick<Words, "earlier" | "next" | "pageWord">;
}) {
  if (pages <= 1) return null;
  const here = Math.min(page, pages);

  return (
    <nav className="pager" aria-label={label}>
      {here > 1 ? (
        <Link className="button compact" href={href(here - 1)} rel="prev">
          <Icon name="chevron_left" size={18} />
          <span className="pager-step">{words.earlier}</span>
        </Link>
      ) : (
        <span />
      )}
      <span className="pager-pages">
        {pagerItems(here, pages).map((item, index) =>
          item === "gap" ? (
            <span key={`gap-${index}`} className="pager-gap" aria-hidden="true">
              …
            </span>
          ) : item === here ? (
            <span
              key={item}
              className="button compact pager-page here"
              aria-current="page"
              aria-label={`${words.pageWord} ${item}`}
            >
              {item}
            </span>
          ) : (
            <Link
              key={item}
              className="button compact pager-page"
              href={href(item)}
              aria-label={`${words.pageWord} ${item}`}
            >
              {item}
            </Link>
          ),
        )}
      </span>
      {here < pages ? (
        <Link className="button compact" href={href(here + 1)} rel="next">
          <span className="pager-step">{words.next}</span>
          <Icon name="chevron_right" size={18} />
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
}
