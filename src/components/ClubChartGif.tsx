"use client";

import { useEffect, useState } from "react";
import { renderClubChartGif, type ChartKind } from "@/lib/clubChartGif";
import type { ClubChartData } from "@/lib/clubCharts";

/** A button that builds one animated club chart in the browser, then offers it to save. */
export default function ClubChartGif({ data, kind, label }: { data: ClubChartData; kind: ChartKind; label: string }) {
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => () => URL.revokeObjectURL(url), [url]);

  function make() {
    setBusy(true);
    setError("");
    // Let the button repaint before the encoder takes the main thread.
    setTimeout(() => {
      try {
        const gif = renderClubChartGif(document.createElement("canvas"), data, kind);
        setUrl(URL.createObjectURL(new Blob([gif], { type: "image/gif" })));
      } catch (err) {
        console.error("Club GIF failed", err);
        setError("Couldn't make the GIF on this device.");
      } finally {
        setBusy(false);
      }
    }, 50);
  }

  const buttonClass =
    "inline-flex min-h-11 items-center rounded-full border border-shark-600 px-4 py-2 text-sm font-medium text-shark-700 hover:bg-shark-50";

  return (
    <div className="mt-3">
      {url ? (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={url} alt={label} className="mb-2 w-full max-w-md rounded-lg border" />
          <a href={url} download={`landsharks-${data.year}-${kind}.gif`} className={buttonClass}>
            Save GIF
          </a>
        </>
      ) : (
        <button type="button" onClick={make} disabled={busy} className={buttonClass}>
          {busy ? "Making your GIF..." : label}
        </button>
      )}
      {error && <p className="mt-2 text-sm text-red-700">{error}</p>}
    </div>
  );
}
