import React, { useMemo } from 'react';
import { useCareerOSData, useCareerOSUI } from '../context/CareerOSContext';
import { SAMPLE_OPPORTUNITIES } from '../data/demoData';
import type { NavTab } from '../types';
import {
  calculateCareerReadinessBreakdown,
  calculateRoadmapProgress,
  calculateSkillMetrics,
  calculateWeeklyProgress,
  computeLocalNextBestMove,
  scoreOpportunityMatch,
} from '../utils/careerMetrics';
import { DashboardHeroSection } from './dashboard/DashboardHeroSection';
import { DashboardSidebarWidgets } from './dashboard/DashboardSidebarWidgets';
import { NextBestMoveCard } from './dashboard/NextBestMoveCard';
import { SkillPortfolioSnapshot } from './dashboard/SkillPortfolioSnapshot';
import { WeeklyPlannerCard } from './dashboard/WeeklyPlannerCard';

export function DashboardView() {
  const {
    state,
    generateNextMove,
    generateWeeklyPlan,
    toggleWeeklyTask,
  } = useCareerOSData();
  const { setActiveTab } = useCareerOSUI();

  const profile = state.profile;

  const roadmapProgress = useMemo(
    () => calculateRoadmapProgress(state.roadmap),
    [state.roadmap]
  );

  const skillMetrics = useMemo(
    () => calculateSkillMetrics(profile, state.skillGap),
    [profile, state.skillGap]
  );

  const weeklyProgress = useMemo(
    () => calculateWeeklyProgress(state.weeklyPlan),
    [state.weeklyPlan]
  );

  const readinessBreakdown = useMemo(
    () =>
      calculateCareerReadinessBreakdown(
        profile,
        state.roadmap,
        state.skillGap,
        state.projects,
        state.weeklyPlan
      ),
    [profile, state.roadmap, state.skillGap, state.projects, state.weeklyPlan]
  );

  const localNextBestMove = useMemo(() => computeLocalNextBestMove(state), [state]);

  const savedProjects = useMemo(
    () => state.projects.filter((p) => p.saved),
    [state.projects]
  );

  const allOpportunities = useMemo(
    () => [...(state.opportunityTracking.customOpportunities ?? []), ...SAMPLE_OPPORTUNITIES],
    [state.opportunityTracking.customOpportunities]
  );

  const matchedOpportunities = useMemo(() => {
    if (!profile) return [];
    return allOpportunities
      .map((opp) => ({
        opp,
        match: scoreOpportunityMatch(opp, profile),
      }))
      .sort((a, b) => {
        const aBookmarked = state.opportunityTracking.bookmarkedIds.includes(a.opp.id) ? 1 : 0;
        const bBookmarked = state.opportunityTracking.bookmarkedIds.includes(b.opp.id) ? 1 : 0;
        if (aBookmarked !== bBookmarked) return bBookmarked - aBookmarked;
        return b.match.matchScore - a.match.matchScore;
      })
      .slice(0, 3);
  }, [allOpportunities, profile, state.opportunityTracking.bookmarkedIds]);

  const upcomingReminders = useMemo(() => {
    const reminders = state.opportunityTracking.reminderById ?? {};
    const notes = state.opportunityTracking.notesById ?? {};
    return Object.entries(reminders)
      .map(([oppId, date]) => {
        const opp = allOpportunities.find((o) => o.id === oppId);
        if (!opp) return null;
        return { opp, date, note: notes[oppId] };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null)
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [allOpportunities, state.opportunityTracking.reminderById, state.opportunityTracking.notesById]);

  const journeyStages = useMemo<
    Array<{
      num: string;
      label: string;
      detail: string;
      done: boolean;
      tab: NavTab;
    }>
  >(() => {
    if (!profile) return [];
    return [
      {
        num: '01',
        label: 'Discover',
        detail:
          state.careerRecommendations.length > 0
            ? `${state.careerRecommendations.length} paths matched`
            : 'Analyze fit',
        done: state.careerRecommendations.length > 0,
        tab: 'discover',
      },
      {
        num: '02',
        label: 'Plan',
        detail:
          state.roadmap.length > 0
            ? `${roadmapProgress.completedTasks}/${roadmapProgress.totalTasks} tasks`
            : 'Build roadmap',
        done: roadmapProgress.completedTasks > 0,
        tab: 'roadmap',
      },
      {
        num: '03',
        label: 'Learn',
        detail: state.skillGap
          ? `${skillMetrics.completedSkillsCount}/${skillMetrics.completedSkillsCount + skillMetrics.remainingSkillsCount} ready`
          : `${profile.skills.length} skills logged`,
        done: Boolean(state.skillGap),
        tab: 'skills',
      },
      {
        num: '04',
        label: 'Build',
        detail:
          savedProjects.length > 0
            ? `${savedProjects.length} saved`
            : state.projects.length > 0
              ? `${state.projects.length} ideas ready`
              : 'Design projects',
        done: savedProjects.length > 0,
        tab: 'projects',
      },
      {
        num: '05',
        label: 'Explore',
        detail:
          upcomingReminders.length > 0
            ? `${upcomingReminders.length} reminder${upcomingReminders.length === 1 ? '' : 's'}`
            : `${state.opportunityTracking.bookmarkedIds.length} bookmarked`,
        done: state.opportunityTracking.bookmarkedIds.length > 0,
        tab: 'opportunities',
      },
      {
        num: '06',
        label: 'Prepare',
        detail: state.careerPrep ? 'Kit ready' : `${readinessBreakdown.total}% ready`,
        done: Boolean(state.careerPrep),
        tab: 'prep',
      },
    ];
  }, [
    profile,
    state.careerRecommendations.length,
    state.roadmap.length,
    roadmapProgress.completedTasks,
    roadmapProgress.totalTasks,
    state.skillGap,
    skillMetrics.completedSkillsCount,
    skillMetrics.remainingSkillsCount,
    savedProjects.length,
    state.projects.length,
    upcomingReminders.length,
    state.opportunityTracking.bookmarkedIds.length,
    state.careerPrep,
    readinessBreakdown.total,
  ]);

  if (!profile) return null;

  return (
    <div className="space-y-6">
      <DashboardHeroSection
        profile={profile}
        readinessBreakdown={readinessBreakdown}
        roadmapProgress={roadmapProgress}
        skillMetrics={skillMetrics}
        weeklyProgress={weeklyProgress}
        hasSkillGap={Boolean(state.skillGap)}
        journeyStages={journeyStages}
        onNavigate={setActiveTab}
      />

      <NextBestMoveCard
        nextBestMove={state.nextBestMove}
        localFallback={localNextBestMove}
        onGenerateNextMove={generateNextMove}
        onNavigate={setActiveTab}
      />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-7 space-y-6">
          <WeeklyPlannerCard
            profile={profile}
            weeklyPlan={state.weeklyPlan}
            weeklyProgress={weeklyProgress}
            onGenerateWeeklyPlan={generateWeeklyPlan}
            onToggleWeeklyTask={toggleWeeklyTask}
            onNavigate={setActiveTab}
          />

          <SkillPortfolioSnapshot
            profile={profile}
            skillGap={state.skillGap}
            savedProjects={savedProjects}
            onNavigate={setActiveTab}
          />
        </div>

        <DashboardSidebarWidgets
          roadmapCount={state.roadmap.length}
          roadmapCareer={state.roadmapCareer}
          targetCareer={profile.targetCareer}
          roadmapProgress={roadmapProgress}
          matchedOpportunities={matchedOpportunities}
          upcomingReminders={upcomingReminders}
          opportunityTracking={state.opportunityTracking}
          activities={state.activities}
          onNavigate={setActiveTab}
        />
      </div>
    </div>
  );
}
