"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

/** Admin: re-read one member's Strava photo, name and city now, then redraw the page with the result. */
export default function RefreshProfileButton({ userId }: { userId: string }) {
  const router = useRouter();
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);
  const [isPending, startTransition] = useTransition();

  const refresh = () => {
    setMessage(null);
    startTransition(async () => {
      try {
        const res = await fetch("/api/admin/profile-refresh", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ userId }),
        });
        const data = (await res.json()) as { hasPhoto?: boolean; error?: string };
        if (!res.ok) {
          setMessage({ text: data.error ?? "Something went wrong.", error: true });
          return;
        }
        setMessage({
          text: data.hasPhoto ? "Updated from Strava." : "Updated. They have no photo on Strava.",
          error: false,
        });
        router.refresh();
      } catch {
        setMessage({ text: "Couldn't reach the site. Check your connection.", error: true });
      }
    });
  };

  return (
    <span className="flex flex-wrap items-center gap-x-2 text-sm">
      <button
        type="button"
        onClick={refresh}
        disabled={isPending}
        className="-my-2 min-h-11 font-medium text-shark-700 underline-offset-2 hover:underline disabled:opacity-50"
      >
        {isPending ? "Refreshing…" : "Refresh from Strava"}
      </button>
      <span role="status" className={message?.error ? "text-red-600" : "text-gray-500"}>
        {message?.text}
      </span>
    </span>
  );
}
