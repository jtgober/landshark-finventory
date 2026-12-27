"use client";

import { useState, useTransition } from "react";

export default function RaceSignupButton({
  raceId,
  initialCount,
  initialGiven,
}: {
  raceId: string;
  initialCount: number;
  initialGiven: boolean;
}) {
  const [count, setCount] = useState(initialCount);
  const [given, setGiven] = useState(initialGiven);
  const [isPending, startTransition] = useTransition();

  const toggle = () => {
    startTransition(async () => {
      const res = await fetch("/api/race-signups", {
        method: given ? "DELETE" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ raceId }),
      });
      if (res.ok) {
        const data = (await res.json()) as { count: number; given: boolean };
        setCount(data.count);
        setGiven(data.given);
      }
    });
  };

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={isPending}
      aria-pressed={given}
      className={`flex min-h-11 items-center gap-1 whitespace-nowrap rounded-full border px-3 py-2 text-sm transition-colors ${
        given ? "border-shark-600 bg-shark-50 font-medium text-shark-800" : "border-gray-300 text-gray-600 hover:border-shark-600"
      } disabled:opacity-50`}
    >
      <span aria-hidden="true">🏁</span>
      <span>{given ? "Signed up" : "Sign up"}</span>
      <span className={given ? "text-shark-700" : "text-gray-500"}>
        <span aria-hidden="true">({count})</span>
        <span className="sr-only">, {count} racing</span>
      </span>
    </button>
  );
}
