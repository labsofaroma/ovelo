import { Section, Stack } from "@ovelo/ui";
import { linkButton, pageContainer } from "../../shared/styles";
import { ambassadorCopy } from "../content";
import {
  ApplyActions,
  ApplySteps,
  ChannelButtons,
  FactTile,
  FaqList,
  PageNav,
  PointList,
  ResourceTile,
  TitledTile,
} from "./AmbassadorParts";

/** Public ambassador program. Facts only: no roster or invented review time. */
export function AmbassadorPage() {
  return (
    <main
      id="main-content"
      className={`${pageContainer} flex flex-col gap-4 pt-4 pb-6 md:gap-5 md:pt-10`}
    >
      <Section
        variant="hero"
        headingLevel="h1"
        eyebrow={ambassadorCopy.eyebrow}
        title={ambassadorCopy.heading}
      >
        <div className="flex flex-col gap-6">
          <div className="flex max-w-[62ch] flex-col gap-3">
            {ambassadorCopy.introduction.map((paragraph, index) => (
              <p
                key={paragraph}
                className={
                  index === 0
                    ? "text-body leading-body text-muted md:text-title md:leading-snug"
                    : "text-body leading-body text-muted"
                }
              >
                {paragraph}
              </p>
            ))}
          </div>
          <ul className="grid gap-3 sm:grid-cols-3">
            {ambassadorCopy.highlights.map((item) => (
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
            <a className={linkButton.primary} href="#apply">
              Apply
            </a>
            <ChannelButtons />
          </div>
        </div>
      </Section>

      <PageNav />

      <Stack>
        <Section
          id="published"
          title={ambassadorCopy.statusHeading}
          description={ambassadorCopy.statusIntro}
        >
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {ambassadorCopy.status.map((item) => (
              <FactTile key={item.label} label={item.label} body={item.body} />
            ))}
          </div>
        </Section>

        <Section id="who" title={ambassadorCopy.whoHeading}>
          <div className="grid gap-3 lg:grid-cols-3">
            {ambassadorCopy.who.map((item) => (
              <TitledTile
                key={item.title}
                title={item.title}
                body={item.body}
              />
            ))}
          </div>
        </Section>

        <Section
          id="tracks"
          title={ambassadorCopy.tracksHeading}
          description={ambassadorCopy.tracksIntro}
        >
          <div className="grid gap-3 lg:grid-cols-3">
            {ambassadorCopy.tracks.map((track) => (
              <article
                key={track.id}
                className="flex min-w-0 flex-col gap-4 rounded-tile border border-line bg-raised p-4 md:p-5"
              >
                <h3 className="font-display text-title font-medium tracking-[-0.02em] text-ink">
                  {track.title}
                </h3>
                <PointList points={track.points} />
              </article>
            ))}
          </div>
        </Section>

        <Section id="work" title={ambassadorCopy.dutiesHeading}>
          <div className="grid gap-3 md:grid-cols-2">
            {ambassadorCopy.duties.map((item) => (
              <TitledTile
                key={item.title}
                title={item.title}
                body={item.body}
              />
            ))}
          </div>
        </Section>

        <Section
          id="rules"
          title={ambassadorCopy.rulesHeading}
          description={ambassadorCopy.rulesIntro}
        >
          <div className="grid gap-3 md:grid-cols-2">
            {ambassadorCopy.rules.map((item) => (
              <TitledTile
                key={item.title}
                title={item.title}
                body={item.body}
              />
            ))}
          </div>
        </Section>

        <Section
          id="resources"
          title={ambassadorCopy.provideHeading}
          description={ambassadorCopy.provideIntro}
        >
          <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {ambassadorCopy.resources.map((resource) => (
              <li key={resource.label}>
                <ResourceTile
                  href={resource.href}
                  label={resource.label}
                  note={resource.note}
                />
              </li>
            ))}
          </ul>
        </Section>

        <Section
          id="apply"
          variant="hero"
          title={ambassadorCopy.applyHeading}
          description={ambassadorCopy.applyIntro}
        >
          <div className="flex flex-col gap-5">
            <ApplySteps />
            <ApplyActions />
          </div>
        </Section>

        <Section id="questions" title={ambassadorCopy.faqHeading}>
          <FaqList />
        </Section>
      </Stack>
    </main>
  );
}
