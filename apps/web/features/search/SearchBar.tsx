"use client";

import { useRouter } from "next/navigation";
import {
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { Search } from "lucide-react";
import { AssetAvatar, cn } from "@ovelo/ui";
import { ISSUER_LABEL } from "../markets/labels";
import { NextAvatarImage } from "../shared/components/NextAvatarImage";
import { routes } from "../shared/routes";
import { fetchSearch } from "./client";
import { searchCopy as copy } from "./copy";
import { MAX_QUERY, type SearchHit, type SearchResponse } from "./schema";
import { BrandLogos } from "../shared/components/BrandLogo";

const DEBOUNCE_MS = 160;

type State =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ok"; query: string; data: SearchResponse };

/**
 * The navbar search field (ARIA combobox): type a company, ticker or mint and open its page.
 * ⌘K or Ctrl+K focuses it. Without JavaScript it is a plain form that filters /markets.
 */
export function SearchBar({ className }: { className?: string }) {
  const router = useRouter();
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [state, setState] = useState<State>({ status: "loading" });
  const query = text.trim();

  useEffect(() => {
    const listener = (e: globalThis.KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.select();
      }
    };
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);

  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    const timer = setTimeout(
      () => {
        fetchSearch(query, controller.signal).then(
          (data) => {
            if (controller.signal.aborted) return;
            setState({ status: "ok", query, data });
            setActive(0);
          },
          () => {
            if (!controller.signal.aborted) setState({ status: "error" });
          },
        );
      },
      query ? DEBOUNCE_MS : 0,
    );
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [open, query]);

  const hits = state.status === "ok" ? state.data.hits : [];
  // Enter must never open a result of an older query.
  const current = state.status === "ok" && state.query === query;

  function go(hit: SearchHit) {
    setOpen(false);
    setText("");
    inputRef.current?.blur();
    router.push(hit.href);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!query) return;
    const picked = current ? hits[active] : undefined;
    if (picked) return go(picked);
    if (current) return; // No match: the panel already says so.
    // Enter was faster than the results: fetch them now, and only follow the same query.
    try {
      const data = await fetchSearch(query);
      if (inputRef.current?.value.trim() !== query) return;
      const first = data.hits[0];
      if (first) go(first);
      else setState({ status: "ok", query, data });
    } catch {
      setState({ status: "error" });
    }
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) return;
    if (event.key === "Escape") {
      event.preventDefault();
      if (open) setOpen(false);
      else setText("");
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!open) return setOpen(true);
      if (!hits.length) return;
      const step = event.key === "ArrowDown" ? 1 : -1;
      setActive((i) => (i + step + hits.length) % hits.length);
    }
  }

  const optionId = (index: number) => `${id}-option-${index}`;
  const expanded = open && hits.length > 0;

  return (
    <form
      role="search"
      action={routes.markets}
      onSubmit={(e) => void submit(e)}
      data-tour="search"
      className={cn("group relative min-w-0", className)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      <label className="sr-only" htmlFor={`${id}-input`}>
        {copy.label}
      </label>
      <div className="flex h-11 items-center gap-2 rounded-full border border-line bg-raised px-3 text-ink transition-colors motion-base hover:border-border-strong focus-within:border-border-strong focus-within:ring-2 focus-within:ring-focus md:px-4 max-md:justify-center max-md:px-0 max-md:group-focus-within:justify-start max-md:group-focus-within:px-3">
        <Search className="size-4 shrink-0 text-muted" aria-hidden />
        <input
          ref={inputRef}
          id={`${id}-input`}
          name="q"
          // Not type="search": its built-in clear button and Escape differ between browsers.
          type="text"
          inputMode="search"
          enterKeyHint="search"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          maxLength={MAX_QUERY}
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={expanded}
          aria-controls={expanded ? `${id}-list` : undefined}
          aria-activedescendant={expanded ? optionId(active) : undefined}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onClick={() => setOpen(true)}
          onKeyDown={onKeyDown}
          placeholder={copy.placeholder}
          // 16px on phones, so iOS does not zoom the page on focus.
          // On a phone the field is a 44px icon until it is focused, then it takes the bar.
          className="min-w-0 flex-1 bg-transparent text-[1rem] text-ink outline-none placeholder:text-muted lg:text-small max-md:absolute max-md:inset-0 max-md:opacity-0 max-md:group-focus-within:static max-md:group-focus-within:opacity-100"
        />
        <kbd className="shrink-0 rounded-badge border border-line px-1.5 text-micro text-muted max-lg:hidden">
          {copy.shortcut}
        </kbd>
      </div>
      <div
        hidden={!open}
        className="absolute inset-x-0 top-full z-dropdown mt-2 max-h-[min(30rem,70dvh)] overflow-y-auto rounded-panel border border-line bg-surface p-2 text-ink shadow-float"
        // Keep focus in the field, so a tap on a result is not lost to the blur.
        onMouseDown={(e) => e.preventDefault()}
      >
        <SearchStatus state={state} />
        {hits.length ? (
          <ul
            id={`${id}-list`}
            role="listbox"
            aria-label={copy.results}
            className="flex flex-col"
          >
            {hits.map((hit, index) => (
              <li
                key={hit.mint}
                id={optionId(index)}
                role="option"
                aria-selected={index === active}
                onMouseMove={() => setActive(index)}
                onClick={() => go(hit)}
                className="flex min-h-13 cursor-pointer items-center gap-3 rounded-tile px-3 py-2 aria-selected:bg-raised-2"
              >
                <AssetAvatar asset={hit} ImageComponent={NextAvatarImage} />
                <span className="flex min-w-0 flex-1 flex-col text-left">
                  <span className="truncate text-small font-semibold">
                    {hit.symbol}
                  </span>
                  <span className="truncate text-caption text-muted">
                    {hit.name}
                  </span>
                </span>
                <span className="inline-flex shrink-0 items-center gap-1.5 text-right text-caption text-muted">
                  {hit.notice ? null : (
                    <BrandLogos text={ISSUER_LABEL[hit.issuer]} size={14} />
                  )}
                  {hit.notice ?? ISSUER_LABEL[hit.issuer]}
                </span>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </form>
  );
}

function SearchStatus({ state }: { state: State }) {
  const line = "px-3 py-2 text-caption text-muted";
  if (state.status === "loading")
    return (
      <p role="status" className={line}>
        {copy.loading}
      </p>
    );
  if (state.status === "error")
    return (
      <p role="status" className={line}>
        {copy.unavailable}
      </p>
    );
  const { data, query } = state;
  if (!data.hits.length)
    return (
      <div role="status" className="flex flex-col gap-1 px-3 py-3">
        {query ? (
          <p className="text-small break-words text-ink">{copy.empty(query)}</p>
        ) : null}
        <p className="text-caption text-muted">{copy.scope}</p>
      </div>
    );
  return (
    <p role="status" className={line}>
      {data.kind === "popular"
        ? copy.popular
        : copy.count(data.hits.length, data.total)}
    </p>
  );
}
