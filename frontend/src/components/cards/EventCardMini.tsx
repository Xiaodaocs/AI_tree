'use client';

import { CalendarDays, GitFork, Landmark, Network } from 'lucide-react';

import { withAlpha } from '@/lib/colors';
import {
  COUNTRY_LABELS,
  OPEN_SOURCE_LABELS,
  TRUNK_LABELS,
  type Event,
} from '@/types/event';

interface EventCardMiniProps {
  event: Event;
  accentColor: string;
  visible?: boolean;
}

export function EventCardMini({
  event,
  accentColor,
  visible = true,
}: EventCardMiniProps) {
  if (!visible) return null;

  return (
    <article
      role="tooltip"
      aria-label={`${event.title} 节点摘要`}
      className="w-[238px] overflow-hidden rounded-2xl border text-left shadow-2xl backdrop-blur-xl"
      style={{
        color: 'var(--scene-card-text)',
        backgroundColor: 'var(--scene-card-bg)',
        borderColor: 'var(--scene-card-border)',
        boxShadow: `var(--scene-card-shadow), 0 0 28px ${withAlpha(accentColor, 0.21)}`,
      }}
    >
      <div
        className="h-1 w-full"
        style={{
          background: `linear-gradient(90deg, ${accentColor}, transparent)`,
        }}
      />
      <div className="p-3.5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-[10px] font-medium uppercase tracking-[0.18em] text-[var(--scene-card-muted)]">
              {TRUNK_LABELS[event.trunk]} · {event.category}
            </p>
            <h3 className="mt-1 line-clamp-2 text-sm font-semibold leading-5 text-[var(--scene-card-text)]">
              {event.title}
            </h3>
          </div>
          <span
            className="grid h-7 w-7 shrink-0 place-items-center rounded-full border text-xs font-black"
            style={{
              borderColor:
                event.milestone_level === 'S' ? '#FFD700' : accentColor,
              color: event.milestone_level === 'S' ? '#FFD700' : accentColor,
              backgroundColor: withAlpha(accentColor, 0.125),
            }}
          >
            {event.milestone_level}
          </span>
        </div>

        <p className="mt-2 line-clamp-2 text-[11px] leading-[1.55] text-[var(--scene-card-secondary)]">
          {event.summary}
        </p>

        <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 text-[10px] text-[var(--scene-card-secondary)]">
          <div className="flex min-w-0 items-center gap-1.5">
            <CalendarDays aria-hidden size={11} color={accentColor} />
            <dt className="sr-only">日期</dt>
            <dd className="truncate">{event.date}</dd>
          </div>
          <div className="flex min-w-0 items-center gap-1.5">
            <GitFork aria-hidden size={11} color={accentColor} />
            <dt className="sr-only">开源属性</dt>
            <dd className="truncate">
              {OPEN_SOURCE_LABELS[event.open_source]}
            </dd>
          </div>
          <div className="flex min-w-0 items-center gap-1.5">
            <Landmark aria-hidden size={11} color={accentColor} />
            <dt className="sr-only">所属国家</dt>
            <dd className="truncate">{COUNTRY_LABELS[event.country]}</dd>
          </div>
          <div className="flex min-w-0 items-center gap-1.5">
            <Network aria-hidden size={11} color={accentColor} />
            <dt className="sr-only">底层架构</dt>
            <dd className="truncate">{event.architecture}</dd>
          </div>
        </dl>

        <div className="mt-3 flex flex-wrap gap-1">
          {event.core_techs.slice(0, 3).map((technology) => (
            <span
              key={technology}
              className="max-w-full truncate rounded-full border px-2 py-0.5 text-[9px] font-medium"
              style={{
                borderColor: withAlpha(accentColor, 0.28),
                backgroundColor: withAlpha(accentColor, 0.09),
                color: 'var(--scene-card-text)',
              }}
            >
              {technology}
            </span>
          ))}
        </div>
      </div>
    </article>
  );
}

export default EventCardMini;
