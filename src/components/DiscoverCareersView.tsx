import React from 'react';
import { ArrowRight, Check, Compass, RefreshCw } from 'lucide-react';
import { useCareerOS } from '../context/CareerOSContext';
import { useAsyncAction } from '../hooks/useAsyncAction';
import type { CareerRecommendation } from '../types';
import {
  EmptyStateCard,
  ErrorBanner,
  ModuleHeader,
  SkeletonList,
  SurfaceCard,
} from './ui/Primitives';

export function DiscoverCareersView() {
  const { state, generateCareers, selectTargetCareer, setActiveTab } = useCareerOS();
  const { loading, slowRequest, error, clearError, run } = useAsyncAction<[boolean?]>();

  const profile = state.profile;
  if (!profile) return null;

  const handleAnalyze = () =>
    run(generateCareers, 'Unable to analyze careers.', state.careerRecommendations.length > 0);

  return (
    <div className="space-y-6">
      <ModuleHeader
        eyebrow="AI Career Discovery · Gemini Analysis"
        title={`Three personalized career paths for ${profile.name}`}
        description={`Analyzes your ${profile.academicYear} ${profile.branch} background, favorite subjects (${profile.favoriteSubjects.join(', ')}), strengths, and ${profile.skills.length} saved skills to explain why each path fits.`}
        actions={
          <button
            type="button"
            onClick={handleAnalyze}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-violet-600 hover:bg-violet-500 px-5 py-2.5 text-sm font-medium text-white disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
          >
            {loading ? (
              <RefreshCw className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Compass className="h-4 w-4" aria-hidden="true" />
            )}
            <span>
              {loading
                ? 'Analyzing Profile...'
                : state.careerRecommendations.length > 0
                  ? 'Re-analyze Career Fit'
                  : 'Analyze Profile with AI'}
            </span>
          </button>
        }
      >
        {error && <ErrorBanner message={error} onDismiss={clearError} className="mt-4" />}

        {state.careerDiscoveryOverview && state.careerRecommendations.length > 0 && !loading && (
          <div className="mt-5 pt-4 border-t border-slate-800/80 space-y-3">
            <div>
              <p className="text-xs font-medium text-cyan-400 mb-1">AI Profile Synthesis</p>
              <p className="text-sm text-slate-300 leading-relaxed">
                {state.careerDiscoveryOverview}
              </p>
            </div>
            {profile.targetCareer && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-4 py-2.5 text-xs">
                <span className="text-slate-200">
                  Target career set to{' '}
                  <strong className="text-cyan-300">{profile.targetCareer}</strong>. Ready for the
                  next stage in your Career OS.
                </span>
                <button
                  type="button"
                  onClick={() => setActiveTab('roadmap')}
                  className="inline-flex items-center gap-1.5 rounded-md bg-violet-600 hover:bg-violet-500 px-3 py-1.5 font-medium text-white transition-colors whitespace-nowrap"
                >
                  <span>Build My Roadmap</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        )}
      </ModuleHeader>

      {loading ? (
        <SkeletonList
          count={3}
          itemHeightClass="h-96"
          layout="grid-3"
          statusNote={
            slowRequest
              ? 'Still tailoring 3 career matches and profile evidence with Gemini...'
              : null
          }
        />
      ) : state.careerRecommendations.length === 0 ? (
        <EmptyStateCard
          title="Ready to discover your best-fit career options"
          description='Click "Analyze Profile with AI" to generate three evidence-backed recommendations with required skills, missing gaps, project ideas, and growth progression.'
          action={
            <button
              type="button"
              onClick={handleAnalyze}
              className="rounded-lg bg-violet-600 hover:bg-violet-500 px-5 py-2.5 text-sm font-medium text-white transition-colors"
            >
              Analyze Profile with AI
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {state.careerRecommendations.map((rec: CareerRecommendation) => {
            const isTarget =
              profile.targetCareer.toLowerCase() === rec.title.toLowerCase();
            return (
              <SurfaceCard
                key={rec.id}
                as="article"
                variant={isTarget ? 'selected' : 'default'}
                className="p-6 flex flex-col justify-between transition-colors"
              >
                <div className="space-y-4">
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-mono text-cyan-400 tabular-nums">
                        {rec.matchScore}% profile match
                      </span>
                      {isTarget && (
                        <span className="font-medium text-cyan-300">Current target</span>
                      )}
                    </div>
                    <h3 className="mt-1.5 font-display text-xl font-semibold text-slate-100">
                      {rec.title}
                    </h3>
                  </div>

                  <div className="pt-3 border-t border-slate-800/80 space-y-2">
                    <p className="text-xs font-medium text-slate-300">Why it matches you</p>
                    <p className="text-sm text-slate-300 leading-relaxed">{rec.whyItMatches}</p>
                    {rec.profileEvidence && rec.profileEvidence.length > 0 && (
                      <ul className="pt-1 space-y-1 text-xs text-cyan-300/90 list-disc list-inside">
                        {rec.profileEvidence.map((ev, eIdx) => (
                          <li key={eIdx}>{ev}</li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div className="pt-3 border-t border-slate-800/80">
                    <p className="text-xs font-medium text-slate-300 mb-1">Required skills</p>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      {rec.requiredSkills.join(' · ')}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-slate-800/80">
                    <p className="text-xs font-medium text-slate-300 mb-1">
                      Skills you currently lack
                    </p>
                    <p className="text-xs text-amber-300 leading-relaxed">
                      {rec.missingSkills.length > 0
                        ? rec.missingSkills.join(' · ')
                        : 'Core fundamentals aligned'}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-slate-800/80">
                    <p className="text-xs font-medium text-slate-300 mb-1">
                      Educational requirements
                    </p>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      {rec.educationalRequirements}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-slate-800/80">
                    <p className="text-xs font-medium text-slate-300 mb-1.5">
                      Potential projects
                    </p>
                    <ul className="space-y-1 text-xs text-slate-400 list-disc list-inside">
                      {rec.potentialProjects.map((proj, i) => (
                        <li key={i}>{proj}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="pt-3 border-t border-slate-800/80">
                    <p className="text-xs font-medium text-slate-300 mb-1">Future progression</p>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      {rec.futureProgression.join(' → ')}
                    </p>
                  </div>
                </div>

                <div className="mt-6 pt-4 border-t border-slate-800/80 flex items-center gap-2">
                  <button
                    type="button"
                    aria-pressed={isTarget}
                    onClick={() => selectTargetCareer(rec.title)}
                    className={`flex-1 inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition-colors ${
                      isTarget
                        ? 'bg-cyan-500/20 border border-cyan-500/40 text-cyan-200'
                        : 'bg-violet-600 hover:bg-violet-500 text-white'
                    }`}
                  >
                    {isTarget && <Check className="h-4 w-4" aria-hidden="true" />}
                    <span>
                      {isTarget ? 'Selected Target Career' : 'Set as Target Career'}
                    </span>
                  </button>
                  {isTarget && (
                    <button
                      type="button"
                      onClick={() => setActiveTab('roadmap')}
                      className="rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 px-3 py-2.5 text-xs font-medium text-slate-200 whitespace-nowrap"
                    >
                      Roadmap
                    </button>
                  )}
                </div>
              </SurfaceCard>
            );
          })}
        </div>
      )}
    </div>
  );
}
