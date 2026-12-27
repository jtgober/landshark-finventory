"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

/** Admin: ask Strava to start sending this site activities again. */
export default function RegisterSubscriptionButton() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  const register = () => {
    setError("");
    startTransition(async () => {
      try {
        const res = await fetch("/api/admin/strava-subscription", { method: "POST" });
        const data = (await res.json()) as { error?: string };
        if (!res.ok) {
          setError(data.error ?? "Something went wrong.");
          return;
        }
        router.refresh();
      } catch {
        setError("Couldn't reach the site. Check your connection.");
      }
    });
  };

  return (
    <div className="mt-3">
      <button
        type="button"
        onClick={register}
        disabled={isPending}
        className="min-h-11 rounded-full border border-shark-700 bg-shark-700 px-4 py-2 text-sm font-medium text-white hover:bg-shark-800 disabled:opacity-50"
      >
        {isPending ? "Registering…" : "Register with Strava"}
      </button>
      <p role="status" className="mt-2 text-sm text-red-600">
        {error}
      </p>
    </div>
  );
}
