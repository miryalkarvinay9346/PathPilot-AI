import React, { memo } from 'react';
import { CalendarClock } from 'lucide-react';
import type {
  ActivityLog,
  NavTab,
  Opportunity,
  OpportunityTracking,
} from '../../types';
import type { OpportunityMatchResult, RoadmapProgressResult } from '../../utils/careerMetrics';
import { ProgressBar, SurfaceCard } from '../ui/Primitives';

interface DashboardSidebarWidgetsProps {
  roadmapCount: number;
  roadmapCareer: string | null;
  targetCareer: string;
  roadmapProgress: RoadmapProgressResult;
  matchedOpportunities: Array<{ opp: Opportunity; match: OpportunityMatchResult }>;
  upcomingReminders: Array<{ opp: Opportunity; date: string; note?: string }>;
  opportunityTracking: OpportunityTracking;
  activities: ActivityLog[];
  onNavigate: (tab: NavTab) => void;
}

export const DashboardSidebarWidgets = memo(function DashboardSidebarWidgets({
  roadmapCount,
  roadmapCareer,
  targetCareer,
  roadmapProgress,
  matchedOpportunities,
  upcomingReminders,
  opportunityTracking,
  activities,
  onNavigate,
}: DashboardSidebarWidgetsProps) {
  return (
    <div className="xl:col-span-5 space-y-6">
      {/* Roadmap Phase Bars */}
      <SurfaceCard className="p-6">
        <div className="flex items-center justify-between pb-4 border-b border-slate-800/80">
          <div>
            <h3 className="font-display text-lg font-semibold text-slate-100">
              Roadmap Phase Breakdown
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              {roadmapCareer || targetCareer || 'Target career pending'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('roadmap')}
            className="text-xs font-medium text-cyan-400 hover:text-cyan-300"
          >
            Open Roadmap
          </button>
        </div>

        {roadmapCount === 0 ? (
          <div className="py-6 space-y-3">
            <p className="text-xs text-slate-400">
              Generate your 6-phase personalized roadmap to track Foundation, Core Skills, Advanced
              Skills, Projects, Portfolio, and Career Prep.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('roadmap')}
              className="rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-100"
            >
              Create Roadmap
            </button>
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            {roadmapProgress.phaseStats.map((stat) => (
              <div key={stat.phase}>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="text-slate-300">{stat.phase}</span>
                  <span className="font-mono text-slate-400 tabular-nums">
                    {stat.completed}/{stat.total} ({stat.percentage}%)
                  </span>
                </div>
                <ProgressBar
                  percentage={stat.percentage}
                  tone="violet"
                  label={`${stat.phase} phase completion`}
                  valueText={`${stat.completed} of ${stat.total} tasks (${stat.percentage}%)`}
                />
              </div>
            ))}
          </div>
        )}
      </SurfaceCard>

      {/* Opportunity Reminders (when set by student) */}
      {upcomingReminders.length > 0 && (
        <SurfaceCard className="p-6 border-cyan-500/30">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800/80">
            <div className="flex items-center gap-2">
              <CalendarClock className="h-4 w-4 text-cyan-400" aria-hidden="true" />
              <h3 className="font-display text-base font-semibold text-slate-100">
                Application &amp; Prep Reminders
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('opportunities')}
              className="text-xs font-medium text-cyan-400 hover:text-cyan-300"
            >
              Manage
            </button>
          </div>
          <div className="mt-2 divide-y divide-slate-800/80">
            {upcomingReminders.slice(0, 3).map(({ opp, date, note }) => (
              <div key={opp.id} className="py-2.5">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="text-xs font-medium text-slate-100 truncate">{opp.name}</p>
                  <span className="font-mono text-[11px] text-cyan-300 tabular-nums shrink-0">
                    {date}
                  </span>
                </div>
                {note && <p className="mt-0.5 text-[11px] text-slate-400 truncate">{note}</p>}
              </div>
            ))}
          </div>
        </SurfaceCard>
      )}

      {/* Matched Opportunities */}
      <SurfaceCard className="p-6">
        <div className="flex items-center justify-between pb-4 border-b border-slate-800/80">
          <div>
            <h3 className="font-display text-lg font-semibold text-slate-100">
              Matched Opportunities
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Ranked for your skills (sample &amp; student-verified records)
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('opportunities')}
            className="text-xs font-medium text-cyan-400 hover:text-cyan-300"
          >
            Explore Radar
          </button>
        </div>
        <div className="mt-2 divide-y divide-slate-800/80">
          {matchedOpportunities.map(({ opp, match }) => {
            const isBookmarked = opportunityTracking.bookmarkedIds.includes(opp.id);
            const status = opportunityTracking.statusById[opp.id] || 'Not Applied';
            const reminder = opportunityTracking.reminderById?.[opp.id];
            return (
              <div key={opp.id} className="py-3">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-medium text-slate-100">{opp.name}</p>
                  <span className="font-mono text-xs text-cyan-400 tabular-nums shrink-0">
                    {match.matchScore}% match
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-400">
                  {opp.category} · {opp.isSampleData ? 'Sample Data' : 'Verified'} · Status:{' '}
                  {status}
                  {isBookmarked ? ' · Bookmarked' : ''}
                  {reminder ? ` · Reminder: ${reminder}` : ''}
                </p>
              </div>
            );
          })}
        </div>
      </SurfaceCard>

      {/* Recent Activities */}
      <SurfaceCard className="p-6">
        <h3 className="font-display text-lg font-semibold text-slate-100 pb-3 border-b border-slate-800/80">
          Recent Activities
        </h3>
        {activities.length === 0 ? (
          <p className="pt-4 text-xs text-slate-400">
            Your progress updates, completed milestones, and generated plans will appear here.
          </p>
        ) : (
          <div className="mt-2 divide-y divide-slate-800/80">
            {activities.slice(0, 5).map((act) => (
              <div key={act.id} className="py-2.5 flex items-baseline justify-between gap-3">
                <p className="text-xs text-slate-300 leading-relaxed">{act.text}</p>
                <span className="text-[11px] font-mono text-slate-400 shrink-0 tabular-nums">
                  {new Date(act.timestamp).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </div>
            ))}
          </div>
        )}
      </SurfaceCard>
    </div>
  );
});
