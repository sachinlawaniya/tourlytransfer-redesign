"use client";

import { useEffect } from "react";

const allowedScripts = new Set(["site.js", "data.js", "app.js", "hero-scenes.js"]);
const loaded = new Map<string, Promise<void>>();

function loadScript(name: string) {
  if (!allowedScripts.has(name)) return Promise.reject(new Error("Unexpected interaction script"));
  const previous = loaded.get(name);
  if (previous) return previous;
  const task = new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "/scripts/" + name;
    script.async = false;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Could not load " + name));
    document.body.appendChild(script);
  });
  loaded.set(name, task);
  return task;
}

/** Preserve the original carefully scoped booking/menu scripts without running them during SSR.
 * Normal anchors intentionally perform document navigation, resetting their event handlers.
 * The ordered loader starts only after React hydration, including TOUR_DATA before booking.
 */
export function LegacyInteractions({ scripts }: { scripts: string[] }) {
  useEffect(() => {
    void (async () => {
      for (const script of scripts) await loadScript(script);
    })().catch((error: unknown) => console.error("TourlyTransfer interactions failed", error));
  }, [scripts]);
  return null;
}
