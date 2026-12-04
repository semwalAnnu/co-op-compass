"use client";

import { useState } from "react";
import type { Application } from "@/shared/contract";
import { Board } from "@/components/board/board";
import { buildSeed } from "@/lib/repo/seed";

const PICK = ["demo-07", "demo-11", "demo-24", "demo-08", "demo-02", "demo-05", "demo-18", "demo-09", "demo-06", "demo-13", "demo-14", "demo-01", "demo-03", "demo-04"];

export default function PreviewBoard() {
  const [now] = useState(() => new Date());
  const [apps, setApps] = useState<Application[]>(() => {
    const seed = buildSeed(now).applications;
    return PICK.map((id) => seed.find((a) => a.id === id)).filter((a): a is Application => !!a);
  });

  return (
    <Board
      className="h-full [&>div]:h-full"
      applications={apps}
      now={now}
      onMove={(id, status, position) =>
        setApps((list) =>
          list.map((a) => (a.id === id ? { ...a, status, position, statusChangedAt: a.status === status ? a.statusChangedAt : new Date().toISOString() } : a)),
        )
      }
    />
  );
}
