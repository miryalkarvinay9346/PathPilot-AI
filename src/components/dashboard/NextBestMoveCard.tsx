import React, { memo } from 'react';
import { ArrowRight, RefreshCw } from 'lucide-react';
import { useAsyncAction } from '../../hooks/useAsyncAction';
import type { NavTab, NextBestMove } from '../../types';
import { ErrorBanner, SurfaceCard } from '../ui/Primitives';

interface LocalMoveFallback {
  headline: string;
  rationale: string;
  actionLabel: string;
  targetTab: NavTab;
  estimatedTime: string;
}

interface NextBestMoveCardProps {
  nextBestMove: NextBestMove | null;
  localFallback: LocalMoveFallback;
  onGenerateNextMove: (forceRefresh?: boolean) => Promise<void>;
  onNavigate: (tab: NavTab) => void;
}

export const NextBestMoveCard = memo(function NextBestMoveCard({
  nextBestMove,
  localFallback,
  onGenerateNextMove,
  onNavigate,
}: NextBestMoveCardProps) {
  const { loading, slowRequest, error, clearError, run } = useAsyncAction<[boolean?]>();

  const activeHeadline = nextBestMove?.headline ?? localFallback.headline;
  const activeRationale = nextBestMove?.rationale ?? localFallback.rationale;
  const activeLabel = nextBestMove?.actionLabel ?? localFallback.actionLabel;
  const activeTab = nextBestMove?.targetTab ?? localFallback.targetTab;
  const activeTime = nextBestMove?.estimatedTime ?? localFallback.estimatedTime;

  return (
    <SurfaceCard variant="highlight" className="p-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1.5 max-w-3xl">
          <div className="flex items-center gap-2 text-xs">
            <span className="font-medium text-cyan-400">Your Next Best Move</span>
            <span className="text-slate-600" aria-hidden="true">
              ·
            </span>
            <span className="text-slate-400">
              {nextBestMove ? 'AI-generated guidance' : 'Profile-grounded recommendation'}
            </span>
            {activeTime && (
              <>
                <span className="text-slate-600" aria-hidden="true">
                  ·
                </span>
                <span className="font-mono text-slate-300 tabular-nums">{activeTime}</span>
              </>
            )}
          </div>

          <h3 className="font-display text-xl font-semibold text-slate-100">{activeHeadline}</h3>
          <p className="text-sm text-slate-300 leading-relaxed">{activeRationale}</p>

          {slowRequest && (
            <p className="text-xs text-cyan-300/90" role="status">
              Still analyzing your saved skills and progress with Gemini...
            </p>
          )}

          {error && (
            <ErrorBanner message={error} onDismiss={clearError} compact className="mt-2" />
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() =>
              run(onGenerateNextMove, 'Unable to generate AI insight.', Boolean(nextBestMove))
            }
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 px-4 py-2 text-sm font-medium text-slate-200 disabled:opacity-50 transition-colors whitespace-nowrap"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>
              {loading
                ? 'Analyzing...'
                : nextBestMove
                  ? 'Refresh AI Move'
                  : 'Generate AI Insight'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate(activeTab)}
            className="inline-flex items-center gap-2 rounded-lg bg-violet-600 hover:bg-violet-500 px-4 py-2 text-sm font-medium text-white transition-colors whitespace-nowrap"
          >
            <span>{activeLabel}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </SurfaceCard>
  );
});
