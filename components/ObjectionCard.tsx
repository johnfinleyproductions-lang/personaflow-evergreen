"use client";

import { useState } from "react";
import type { ObjectionResponse } from "@/lib/types";

export function ObjectionCard({
  item,
  accent,
}: {
  item: ObjectionResponse;
  accent: string;
}) {
  const [flipped, setFlipped] = useState(false);

  return (
    <div
      className={`flip-card h-56 cursor-pointer select-none ${flipped ? "is-flipped" : ""}`}
      onClick={() => setFlipped((f) => !f)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          setFlipped((f) => !f);
        }
      }}
    >
      <div className="flip-card-inner">
        {/* FRONT: the objection */}
        <div
          className="flip-card-face pf-card p-4"
          style={{ borderTop: `3px solid ${accent}` }}
        >
          <span className="text-[10px] font-bold uppercase tracking-wide" style={{ color: accent }}>
            Objection
          </span>
          <p className="mt-2 flex-1 text-sm font-medium leading-snug">
            &ldquo;{item.objection}&rdquo;
          </p>
          <span className="mt-2 text-[11px] pf-muted">Tap to reveal the play &rarr;</span>
        </div>

        {/* BACK: response + next question */}
        <div
          className="flip-card-back flip-card-face p-4 text-white"
          style={{ background: accent }}
        >
          <span className="text-[10px] font-bold uppercase tracking-wide opacity-90">
            Response
          </span>
          <p className="mt-1 flex-1 overflow-auto text-[12px] leading-snug">
            {item.response}
          </p>
          <div className="mt-2 border-t border-white/30 pt-2">
            <span className="text-[10px] font-bold uppercase tracking-wide opacity-90">
              Next question
            </span>
            <p className="text-[12px] leading-snug">{item.nextQuestion}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
