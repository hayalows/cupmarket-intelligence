"use client";

import { WarningCircleIcon } from "@phosphor-icons/react";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="error-shell">
      <section className="error-panel">
        <WarningCircleIcon size={30} weight="duotone" aria-hidden="true" />
        <h1>The intelligence feed is unavailable</h1>
        <p>The source repository could not be read as one consistent snapshot. Try again shortly.</p>
        <button type="button" onClick={reset}>
          Try again
        </button>
      </section>
    </main>
  );
}
