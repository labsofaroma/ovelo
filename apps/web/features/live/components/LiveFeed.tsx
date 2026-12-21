"use client";

import { useEffect } from "react";
import { follow } from "../connection";

/** Asks for live figures while mounted. Renders nothing; the figures read the shared store. */
export function LiveFeed({
  mints = [],
  pulse = false,
}: {
  mints?: readonly string[];
  pulse?: boolean;
}) {
  const key = mints.join(",");
  useEffect(
    () => follow({ mints: key ? key.split(",") : [], pulse }),
    [key, pulse],
  );
  return null;
}
