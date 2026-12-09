// components/leads/ConvertedLeadsExplorer.tsx
// Replaces the old "Top paths to conversion" list on /platform/conversions.
// One card per converted lead (see ConvertedLeadCard), each showing only
// its own start-of-session → conversion path, filterable by date range and
// paginated — not every conversion ever rendered onto one page at once.
//
// Fetches raw rows itself (client component calling the server action
// directly, same pattern NewReachChart/ReferrerDonutChart etc. already
// use) rather than being handed everything by the server page.
//
// Cached client-side (lib/convertedLeadsCache.ts, its own module — see
// that file's top for the actual refresh-interval constant, kept separate
// from chartRangeCache.ts's shared TTL specifically so this one can be
// tuned independently). A fresh (non-stale) hit means the chart loads
// from localStorage, not a database round trip — only a cache MISS or a
// STALE entry ever calls getConvertedLeadSessions. Raw rows are what's
// cached (same split LeadSessionExplorer/leadSessionsCache.js already
// established): buildSessionsRaw/truncateSessionToSubmission re-derive the
// actual chart data from them fresh on every render via useMemo, never
// stored pre-built.
"use client";

import * as React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { DateRangeField } from "@/components/ui/DateRangeField";
import { getConvertedLeadSessions } from "@/lib/actions/conversionLeads.action";
import { getCachedConvertedLeads, setCachedConvertedLeads } from "@/lib/convertedLeadsCache";
import { buildSessionsRaw, truncateSessionToSubmission } from "@/lib/leadSessions/transform";
import { formatLocal } from "@/lib/dateLocal";
import { oneOf, useUrlState } from "@/lib/urlState";
import { ConvertedLeadCard, type ConvertedSubmission } from "./ConvertedLeadCard";
import type { SessionRaw } from "@/framePlate";

interface RawConvertedLeadsData {
  submissions: ConvertedSubmission[];
  sessions: unknown[];
  pageViews: unknown[];
  pageStructure: unknown[];
  formEngagement: unknown[];
}

type RangePreset = "3d" | "7d" | "30d" | "all" | "custom";

const PAGE_SIZE = 5;

// "Now" is rounded down to 5 minutes. presetToRange used to read Date.now() to the millisecond on EVERY render, so the
// "last 3 days" start changed on every render; the fetch effect depends on it, set "loading", re-rendered, saw a new
// start, and fetched again, forever ("Loading conversions..." in an endless loop; "All time" has no start, so it was
// fine). The range is now computed once per selection (useMemo below) and from a rounded clock, which also lets the
// local cache (keyed by the range) actually hit instead of creating a new entry on every pass.
const RANGE_ROUND_MS = 5 * 60_000;

function presetToRange(preset: RangePreset, customStart: string, customEnd: string): { startIso: string | null; endIso: string | null } {
  if (preset === "all") return { startIso: null, endIso: null };
  if (preset === "custom") {
    return {
      startIso: customStart ? new Date(customStart).toISOString() : null,
      endIso: customEnd ? new Date(customEnd).toISOString() : null,
    };
  }
  const days = preset === "3d" ? 3 : preset === "7d" ? 7 : 30;
  const now = Math.floor(Date.now() / RANGE_ROUND_MS) * RANGE_ROUND_MS;
  return { startIso: new Date(now - days * 86_400_000).toISOString(), endIso: null };
}

const RANGE_PRESETS = ["3d", "7d", "30d", "all", "custom"] as const;

export function ConvertedLeadsExplorer({ siteId }: { siteId: string }) {
  // The view lives in the URL, only when it isn't the default (lib/urlState.ts):
  //   ?range=7d | 3d | 30d | custom      default: all
  //   &from=2026-10-01T09:30&to=...      local date-times, with range=custom
  //   &page=2                            default: 1
  // so a refresh, the back button or a shared link keep the same view.
  const [url, setUrl] = useUrlState({ range: "all", from: "", to: "", page: "1" });
  const preset: RangePreset = oneOf(url.range, RANGE_PRESETS, "all");
  const customStart = url.from;
  const customEnd = url.to;
  const page = Math.max(1, Number.parseInt(url.page, 10) || 1);
  const setPage = (next: number | ((p: number) => number)) => setUrl({ page: String(typeof next === "function" ? next(page) : next) });
  const setPreset = (next: RangePreset) => {
    // choosing "Custom range" seeds the last 7 days, so the link is complete at once
    if (next === "custom") setUrl({ range: next, from: formatLocal(new Date(Date.now() - 7 * 86_400_000)), to: formatLocal(new Date()), page: "1" });
    else setUrl({ range: next, from: "", to: "", page: "1" });
  };

  // Raw rows only — never the built SessionRaw[]. See this file's header
  // comment for why that split matters for caching.
  const [rawData, setRawData] = React.useState<RawConvertedLeadsData | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  // bumped by "Try again" after a failed load, to run the fetch below once more
  const [attempt, setAttempt] = React.useState(0);

  // stable between renders: only a new selection (or custom dates) produces a new range
  const { startIso, endIso } = React.useMemo(() => presetToRange(preset, customStart, customEnd), [preset, customStart, customEnd]);

  // Cache read/write happens INSIDE the effect (post-mount), never in a
  // lazy useState initializer — this component is server-rendered once
  // before hydration, and localStorage doesn't exist during that pass.
  // Same hydration-safety reasoning as every other cache in this codebase
  // (see lib/chartRangeCache.ts's identical comment).
  React.useEffect(() => {
    let cancelled = false;
    // Starting a load for a new range (or a retry) is the effect's job: these two resets are not a cascade.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLoading(true);
    setError(null);

    const cached = getCachedConvertedLeads<RawConvertedLeadsData>(siteId, startIso, endIso);
    if (cached && !cached.isStale) {
      // One-shot sync from an external system — not a cascading-render
      // risk, same justification as every other cache read in this app.
      setRawData(cached.data);
      setLoading(false);
      return; // fresh enough — zero network request, not just a fast one
    }

    getConvertedLeadSessions(siteId, startIso, endIso)
      .then((raw) => {
        if (cancelled) return;
        setRawData(raw);
        setCachedConvertedLeads(siteId, startIso, endIso, raw);
      })
      .catch((err) => {
        console.error("[ConvertedLeadsExplorer] fetch failed:", err);
        if (!cancelled) setError(err?.message || "Failed to load conversions");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [siteId, startIso, endIso, attempt]);

  const sessionsRaw = React.useMemo(() => {
    if (!rawData) return [];
    return buildSessionsRaw({
      sessions: rawData.sessions,
      pageViews: rawData.pageViews,
      submissions: rawData.submissions,
      pageStructure: rawData.pageStructure,
      formEngagement: rawData.formEngagement,
    }) as SessionRaw[];
  }, [rawData]);

  const cards = React.useMemo(() => {
    if (!rawData) return [];
    const sessionsById = new Map(sessionsRaw.map((s) => [s.id, s]));
    return rawData.submissions.map((sub) => {
      const fullSession = sub.session_id ? sessionsById.get(sub.session_id) ?? null : null;
      const truncated = fullSession ? truncateSessionToSubmission(fullSession, sub) : null;
      return { submission: sub, session: truncated };
    });
  }, [rawData, sessionsRaw]);

  const totalPages = Math.max(1, Math.ceil(cards.length / PAGE_SIZE));
  const clampedPage = Math.min(page, totalPages);
  const visibleCards = cards.slice((clampedPage - 1) * PAGE_SIZE, clampedPage * PAGE_SIZE);

  return (
    <Card>
      <CardContent className="p-4">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="text-base font-semibold text-foreground">Converted leads</div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={preset}
              onChange={(e) => setPreset(e.target.value as RangePreset)}
              aria-label="Converted between"
              className="h-9 rounded-md border border-input bg-background px-2.5 text-sm text-foreground"
            >
              <option value="3d">Last 3 days</option>
              <option value="7d">Last week</option>
              <option value="30d">Last month</option>
              <option value="all">All time</option>
              <option value="custom">Custom range</option>
            </select>
            {preset === "custom" && (
              <>
                <DateRangeField
                  start={customStart}
                  end={customEnd}
                  onChange={(s, e) => setUrl({ from: s, to: e, page: "1" })}
                  max={new Date()}
                  placeholder="Pick a range"
                  className="h-9 text-sm"
                  aria-label="Custom date range"
                />
              </>
            )}
          </div>
        </div>

        {loading && <div className="py-10 text-center text-sm text-muted-foreground">Loading conversions…</div>}
        {/* A failed load can be retried in place, and an empty range offers the way out (2026-12-07). Before: the raw
            error with no retry, and "No conversions in this range." with nothing to click. */}
        {!loading && error && (
          <div className="py-10 text-center text-sm">
            <p className="text-destructive">Could not load conversions. {error}</p>
            <Button variant="outline" size="sm" className="mt-3" onClick={() => setAttempt((n) => n + 1)}>
              Try again
            </Button>
          </div>
        )}
        {!loading && !error && cards.length === 0 && (
          <div className="py-10 text-center text-sm text-muted-foreground">
            {preset === "all" ? (
              "No conversions yet. A lead appears here once a visitor sends one of your lead forms."
            ) : (
              <>
                <p>No conversions in this range.</p>
                <button type="button" onClick={() => setPreset("all")} className="mt-2 text-xs font-medium text-primary underline-offset-4 hover:underline">
                  Show all time
                </button>
              </>
            )}
          </div>
        )}

        {!loading && !error && visibleCards.length > 0 && (
          <div className="space-y-3">
            {visibleCards.map(({ submission, session }) => (
              <ConvertedLeadCard key={submission.id} submission={submission} session={session} />
            ))}
          </div>
        )}

        {!loading && !error && totalPages > 1 && (
          <div className="mt-4 flex items-center justify-between text-xs text-muted-foreground">
            <span>
              Showing {(clampedPage - 1) * PAGE_SIZE + 1}–{Math.min(clampedPage * PAGE_SIZE, cards.length)} of {cards.length} conversions
            </span>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={clampedPage <= 1}>
                <ChevronLeft className="mr-1 h-3.5 w-3.5" />
                Previous
              </Button>
              <span>
                Page {clampedPage} of {totalPages}
              </span>
              <Button variant="outline" size="sm" onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={clampedPage >= totalPages}>
                Next
                <ChevronRight className="ml-1 h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
