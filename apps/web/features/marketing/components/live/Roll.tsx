"use client";

import { useState } from "react";
import { cn } from "@ovelo/ui";
import styles from "./live.module.css";

/** Two names for the slide: switching restarts it, and the character's element stays. */
function RollChar({ char }: { char: string }) {
  const [last, setLast] = useState({ char, again: false });
  if (last.char !== char) setLast({ char, again: !last.again });
  return (
    <span className={cn(styles.char, last.again && styles.again)}>{char}</span>
  );
}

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
          <RollChar key={chars.length - index} char={char} />
        ))}
      </span>
    </span>
  );
}
