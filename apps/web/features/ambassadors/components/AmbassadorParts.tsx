import Link from "next/link";
import { ArrowRight, ArrowUpRight, Download } from "lucide-react";
import { Callout } from "@ovelo/ui";
import { linkButton, linkButtonSmall } from "../../shared/styles";
import { ambassadorCopy } from "../content";

const tile =
  "flex min-w-0 flex-col gap-2 rounded-tile border border-line bg-raised p-4 md:p-5";

export function ChannelButtons({
  discordLabel = "Discord",
  telegramLabel = "Telegram",
  primaryDiscord = false,
}: {
  discordLabel?: string;
  telegramLabel?: string;
  primaryDiscord?: boolean;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      <a
        className={primaryDiscord ? linkButton.primary : linkButton.secondary}
        href={ambassadorCopy.discord}
        target="_blank"
        rel="noopener noreferrer"
      >
        {discordLabel}
      </a>
      <a
        className={linkButton.secondary}
        href={ambassadorCopy.telegram}
        target="_blank"
        rel="noopener noreferrer"
      >
        {telegramLabel}
      </a>
    </div>
  );
}

export function PageNav() {
  return (
    <nav aria-label={ambassadorCopy.navLabel} className="flex flex-wrap gap-2">
      {ambassadorCopy.nav.map((item) => (
        <a
          key={item.id}
          className={linkButtonSmall.secondary}
          href={`#${item.id}`}
        >
          {item.label}
        </a>
      ))}
    </nav>
  );
}

export function FactTile({ label, body }: { label: string; body: string }) {
  return (
    <article className={tile}>
      <h3 className="text-caption font-medium tracking-(--ovelo-tracking-eyebrow) text-muted uppercase">
        {label}
      </h3>
      <p className="text-body leading-body text-ink">{body}</p>
    </article>
  );
}

export function TitledTile({ title, body }: { title: string; body: string }) {
  return (
    <article className={tile}>
      <h3 className="font-display text-title font-medium tracking-[-0.02em] text-ink">
        {title}
      </h3>
      <p className="text-body leading-body text-muted">{body}</p>
    </article>
  );
}

export function PointList({ points }: { points: readonly string[] }) {
  return (
    <ul className="flex flex-col gap-2">
      {points.map((point) => (
        <li
          key={point}
          className="flex gap-2.5 text-body leading-body text-muted"
        >
          <span
            className="mt-2 size-1.5 shrink-0 rounded-full bg-accent"
            aria-hidden="true"
          />
          <span>{point}</span>
        </li>
      ))}
    </ul>
  );
}

function resourceKind(href: string) {
  if (href.endsWith(".zip")) return "download" as const;
  if (href.startsWith("https://") || href.endsWith(".pdf"))
    return "external" as const;
  return "internal" as const;
}

export function ResourceTile({
  href,
  label,
  note,
}: {
  href: string;
  label: string;
  note: string;
}) {
  const kind = resourceKind(href);
  const className = `${tile} transition-colors motion-base hover:border-border-strong focus-ring`;
  const body = (
    <>
      <span className="flex items-center justify-between gap-3">
        <span className="text-small font-medium text-ink">{label}</span>
        {kind === "download" ? (
          <Download className="size-4 shrink-0 text-muted" aria-hidden="true" />
        ) : kind === "external" ? (
          <ArrowUpRight
            className="size-4 shrink-0 text-muted"
            aria-hidden="true"
          />
        ) : (
          <ArrowRight
            className="size-4 shrink-0 text-muted"
            aria-hidden="true"
          />
        )}
      </span>
      <span className="text-small leading-body text-muted">{note}</span>
    </>
  );

  if (kind === "internal")
    return (
      <Link className={className} href={href}>
        {body}
      </Link>
    );

  return (
    <a
      className={className}
      href={href}
      {...(kind === "external"
        ? { target: "_blank", rel: "noopener noreferrer" }
        : { download: true })}
    >
      {body}
    </a>
  );
}

export function ApplySteps() {
  return (
    <ol className="grid gap-3 md:grid-cols-2">
      {ambassadorCopy.applySteps.map((step, index) => (
        <li
          key={step.title}
          className="flex min-w-0 gap-4 rounded-tile border border-line bg-raised p-4 md:p-5"
        >
          <span className="grid size-9 shrink-0 place-items-center rounded-full border border-line bg-raised-2 text-small font-medium text-ink">
            {index + 1}
          </span>
          <div className="flex min-w-0 flex-col gap-1">
            <p className="text-small font-medium text-ink">{step.title}</p>
            <p className="text-body leading-body text-muted">{step.body}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

export function ApplyActions() {
  return (
    <div className="flex flex-col gap-4">
      <Callout tone="warning" title="Keep keys out of the message">
        {ambassadorCopy.applyWarning}
      </Callout>
      <ChannelButtons
        discordLabel="Open Discord"
        telegramLabel="Open Telegram"
        primaryDiscord
      />
    </div>
  );
}

export function FaqList() {
  return (
    <div className="flex flex-col gap-2">
      {ambassadorCopy.faqs.map((item) => (
        <details
          key={item.q}
          className="group rounded-tile border border-line bg-raised px-4 py-3 open:bg-raised-2"
        >
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-small font-medium text-ink focus-ring [&::-webkit-details-marker]:hidden">
            {item.q}
            <span className="text-muted" aria-hidden="true">
              <span className="group-open:hidden">+</span>
              <span className="hidden group-open:inline">–</span>
            </span>
          </summary>
          <p className="mt-2 max-w-[68ch] text-body leading-body text-muted">
            {item.a}
          </p>
        </details>
      ))}
    </div>
  );
}
