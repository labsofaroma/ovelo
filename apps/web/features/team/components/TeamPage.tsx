import { Section, Stack } from "@ovelo/ui";
import { linkButton, pageContainer, textLink } from "../../shared/styles";
import { teamCopy } from "../content";

const tile =
  "flex min-w-0 flex-col gap-2 rounded-tile border border-line bg-raised p-4 md:p-5";

/** Public team page. Only the names, roles and locations that have been published. */
export function TeamPage() {
  return (
    <main
      id="main-content"
      className={`${pageContainer} flex flex-col gap-4 pt-4 pb-6 md:gap-5 md:pt-10`}
    >
      <Section
        variant="hero"
        headingLevel="h1"
        eyebrow={teamCopy.eyebrow}
        title={teamCopy.heading}
        description={teamCopy.introduction}
      >
        <div className="flex flex-col gap-6">
          <ul className="grid gap-3 sm:grid-cols-3">
            {teamCopy.highlights.map((item) => (
              <li
                key={item.label}
                className="rounded-tile border border-line bg-raised px-4 py-3"
              >
                <p className="text-caption text-muted">{item.label}</p>
                <p className="mt-1 text-small font-medium text-ink">
                  {item.value}
                </p>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-2">
            <a
              className={linkButton.primary}
              href={teamCopy.xHref}
              target="_blank"
              rel="noopener noreferrer"
            >
              {teamCopy.xHandle} on X
            </a>
            <a
              className={linkButton.secondary}
              href={teamCopy.productXHref}
              target="_blank"
              rel="noopener noreferrer"
            >
              {teamCopy.productXHandle} on X
            </a>
          </div>
        </div>
      </Section>

      <Stack>
        <Section title={teamCopy.peopleHeading}>
          <div className="grid gap-3 md:grid-cols-2">
            <article className={tile}>
              <h3 className="text-caption font-medium tracking-(--ovelo-tracking-eyebrow) text-muted uppercase">
                {teamCopy.ceoLabel}
              </h3>
              <p className="font-display text-title font-medium tracking-[-0.02em] text-ink">
                {teamCopy.ceoName}
              </p>
              <p className="text-body leading-body text-muted">
                {teamCopy.ceoDetail}
              </p>
              <p className="text-body leading-body text-ink">
                <a
                  className={textLink}
                  href={teamCopy.xHref}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {teamCopy.xHandle}
                </a>
              </p>
            </article>
            <article className={tile}>
              <h3 className="text-caption font-medium tracking-(--ovelo-tracking-eyebrow) text-muted uppercase">
                {teamCopy.contractorsHeading}
              </h3>
              <p className="font-display text-title font-medium tracking-[-0.02em] text-ink">
                {teamCopy.contractorsTitle}
              </p>
              <p className="text-body leading-body text-muted">
                {teamCopy.contractors}
              </p>
            </article>
          </div>
        </Section>
      </Stack>
    </main>
  );
}
