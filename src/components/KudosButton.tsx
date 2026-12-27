"use client";

import { useState, useTransition } from "react";

export default function KudosButton({
  activityId,
  initialCount,
  initialGiven,
}: {
  activityId: string;
  initialCount: number;
  initialGiven: boolean;
}) {
  const [count, setCount] = useState(initialCount);
  const [given, setGiven] = useState(initialGiven);
  const [isPending, startTransition] = useTransition();

  const toggle = () => {
    startTransition(async () => {
      const res = await fetch("/api/kudos", {
        method: given ? "DELETE" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ activityId }),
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
      onClick={toggle}
      disabled={isPending}
      className={`flex min-h-11 items-center gap-1 whitespace-nowrap rounded-full border px-3 py-2 text-sm transition-colors ${
        given ? "border-brand-600 bg-brand-50 font-medium text-brand-800" : "border-gray-300 text-gray-600 hover:border-brand-600"
      } disabled:opacity-50`}
    >
      <span>👏</span>
      <span>{count}</span>
    </button>
  );
}
