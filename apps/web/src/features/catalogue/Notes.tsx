import { Section } from "./Section.tsx";

/** The long explanation of a corpus item. */
export function Notes({
  title,
  body,
  folded = false,
}: {
  title: string;
  body: string;
  folded?: boolean;
}) {
  if (body.trim() === "") return null;
  return (
    <Section title={title} folded={folded}>
      {body
        .split(/\n\s*\n/)
        .map((paragraph) => paragraph.trim())
        .filter((paragraph) => paragraph !== "")
        .map((paragraph) => (
          // The body is Markdown; inline code marks are dropped for reading.
          <p key={paragraph}>{paragraph.replaceAll("`", "")}</p>
        ))}
    </Section>
  );
}
