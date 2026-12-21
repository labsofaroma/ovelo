import styles from "./live.module.css";

/**
 * A figure whose changed characters slide in. Only the observed text is ever printed: it never
 * counts through values in between. Screen readers get the plain text.
 */
export function Roll({ text }: { text: string }) {
  const chars = [...text];
  return (
    <span className={styles.roll}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {chars.map((char, index) => (
          // Keyed from the right, so "$99.10" to "$101.10" keeps its cents still.
          <span key={`${chars.length - index}${char}`} className={styles.char}>
            {char}
          </span>
        ))}
      </span>
    </span>
  );
}
