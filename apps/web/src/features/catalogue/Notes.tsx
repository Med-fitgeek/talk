/** The long explanation of a corpus item. */
export function Notes({ title, body }: { title: string; body: string }) {
  if (body.trim() === "") return null;
  return (
    <>
      <h3>{title}</h3>
      {body
        .split(/\n\s*\n/)
        .map((paragraph) => paragraph.trim())
        .filter((paragraph) => paragraph !== "")
        .map((paragraph) => (
          // The body is Markdown; inline code marks are dropped for reading.
          <p key={paragraph}>{paragraph.replaceAll("`", "")}</p>
        ))}
    </>
  );
}
