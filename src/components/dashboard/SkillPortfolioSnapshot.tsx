import React, { memo, useMemo } from 'react';
import { FolderGit2, SlidersHorizontal } from 'lucide-react';
import type { NavTab, ProjectIdea, SkillGapAnalysis, StudentProfile } from '../../types';
import { ProgressBar, SurfaceCard } from '../ui/Primitives';

interface SkillPortfolioSnapshotProps {
  profile: StudentProfile;
  skillGap: SkillGapAnalysis | null;
  savedProjects: ProjectIdea[];
  onNavigate: (tab: NavTab) => void;
}

export const SkillPortfolioSnapshot = memo(function SkillPortfolioSnapshot({
  profile,
  skillGap,
  savedProjects,
  onNavigate,
}: SkillPortfolioSnapshotProps) {
  const priorityGaps = useMemo(
    () =>
      skillGap
        ? skillGap.items.filter((item) => item.currentLevel < item.targetLevel).slice(0, 4)
        : [],
    [skillGap]
  );

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <SurfaceCard className="p-6 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-800/80">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="h-4 w-4 text-cyan-400" aria-hidden="true" />
              <h3 className="font-display text-base font-semibold text-slate-100">
                {skillGap ? 'Priority Skill Gaps' : 'Current Skill Baseline'}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('skills')}
              className="text-xs font-medium text-cyan-400 hover:text-cyan-300"
            >
              Analyze
            </button>
          </div>

          {skillGap ? (
            priorityGaps.length > 0 ? (
              <div className="mt-3 space-y-3">
                {priorityGaps.map((item) => {
                  const pct = Math.min(
                    100,
                    Math.round((item.currentLevel / Math.max(1, item.targetLevel)) * 100)
                  );
                  return (
                    <div key={item.id}>
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="text-slate-200 font-medium truncate">
                          {item.skill}
                        </span>
                        <span className="font-mono text-slate-400 tabular-nums shrink-0">
                          {item.currentLevel}/{item.targetLevel} · {item.priority}
                        </span>
                      </div>
                      <ProgressBar
                        percentage={pct}
                        tone="violet"
                        label={`${item.skill} proficiency`}
                        valueText={`${item.currentLevel} of ${item.targetLevel} (${pct}%)`}
                      />
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="mt-4 text-xs text-emerald-300">
                All analyzed skills currently meet or exceed target expectations.
              </p>
            )
          ) : (
            <div className="mt-3 space-y-2.5">
              {profile.skills.slice(0, 4).map((sk) => (
                <div key={sk.id} className="flex items-center justify-between text-xs">
                  <span className="text-slate-300">{sk.name}</span>
                  <span className="font-mono text-cyan-400 tabular-nums">
                    {sk.proficiency}/5
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => onNavigate('skills')}
          className="mt-4 w-full rounded-lg border border-slate-800 bg-slate-900/70 hover:bg-slate-800 px-3 py-2 text-xs font-medium text-slate-200 transition-colors"
        >
          {skillGap ? 'Update Skill Proficiencies' : 'Run AI Skill Gap Analyzer'}
        </button>
      </SurfaceCard>

      <SurfaceCard className="p-6 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-800/80">
            <div className="flex items-center gap-2">
              <FolderGit2 className="h-4 w-4 text-violet-400" aria-hidden="true" />
              <h3 className="font-display text-base font-semibold text-slate-100">
                Portfolio Shortlist
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('projects')}
              className="text-xs font-medium text-cyan-400 hover:text-cyan-300"
            >
              Studio
            </button>
          </div>

          {savedProjects.length > 0 ? (
            <div className="mt-3 divide-y divide-slate-800/80">
              {savedProjects.slice(0, 3).map((proj) => (
                <div key={proj.id} className="py-2 first:pt-0">
                  <p className="text-xs font-medium text-slate-100 truncate">
                    {proj.title}
                  </p>
                  <p className="text-[11px] text-slate-400 truncate mt-0.5">
                    {proj.difficulty} · {proj.technologies.slice(0, 3).join(', ')}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-4 text-xs text-slate-400 leading-relaxed">
              Generate tailored Beginner, Intermediate, or Advanced portfolio projects in Project
              Studio and save your favorites here.
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={() => onNavigate('projects')}
          className="mt-4 w-full rounded-lg border border-slate-800 bg-slate-900/70 hover:bg-slate-800 px-3 py-2 text-xs font-medium text-slate-200 transition-colors"
        >
          {savedProjects.length > 0 ? 'Manage Saved Projects' : 'Generate Portfolio Projects'}
        </button>
      </SurfaceCard>
    </div>
  );
});
