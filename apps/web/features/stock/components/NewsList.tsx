import { EmptyState } from "@ovelo/ui";
import { ArrowUpRight } from "lucide-react";
import { formatDay } from "../../shared/freshness";
import type { ResearchView } from "../schema";
import { listRow } from "./ResearchPanels";

/** Headlines as published by their source. Never summarised or rewritten. */
export function NewsList({ news }: { news: ResearchView["news"] }) {
  if (!news.length)
    return <EmptyState title="No recent news was found for this company." />;
  return (
    <ul className="flex flex-col divide-y divide-line">
      {news.map((item) => (
        <li key={item.url}>
          <a
            href={item.url}
            rel="noreferrer"
            target="_blank"
            className={listRow}
          >
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="text-small font-medium leading-snug text-ink">
                {item.title}
              </span>
              <span className="text-caption text-muted">
                {item.publisher ?? "Publisher not stated"}
                {item.publishedAt ? (
                  <>
                    {" · "}
                    <time dateTime={item.publishedAt}>
                      {formatDay(item.publishedAt)}
                    </time>
                  </>
                ) : null}
              </span>
            </span>
            <ArrowUpRight
              aria-hidden="true"
              className="size-4 shrink-0 text-muted"
            />
          </a>
        </li>
      ))}
    </ul>
  );
}
