import React, { Suspense, lazy, useCallback } from 'react';
import { DashboardView } from './components/DashboardView';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { ErrorBanner, SkeletonList } from './components/ui/Primitives';
import {
  CareerOSProvider,
  useCareerOSData,
  useCareerOSUI,
} from './context/CareerOSContext';
import type { NavTab } from './types';

const loadOnboardingWizard = () =>
  import('./components/OnboardingWizard').then((m) => ({ default: m.OnboardingWizard }));
const loadDiscoverCareers = () =>
  import('./components/DiscoverCareersView').then((m) => ({ default: m.DiscoverCareersView }));
const loadRoadmap = () =>
  import('./components/RoadmapView').then((m) => ({ default: m.RoadmapView }));
const loadSkillAnalyzer = () =>
  import('./components/SkillAnalyzerView').then((m) => ({ default: m.SkillAnalyzerView }));
const loadProjectStudio = () =>
  import('./components/ProjectStudioView').then((m) => ({ default: m.ProjectStudioView }));
const loadOpportunities = () =>
  import('./components/OpportunitiesView').then((m) => ({ default: m.OpportunitiesView }));
const loadCareerPrep = () =>
  import('./components/CareerPrepView').then((m) => ({ default: m.CareerPrepView }));
const loadCareerAgent = () =>
  import('./components/CareerAgentView').then((m) => ({ default: m.CareerAgentView }));
const loadProfile = () =>
  import('./components/ProfileView').then((m) => ({ default: m.ProfileView }));

const OnboardingWizard = lazy(loadOnboardingWizard);
const DiscoverCareersView = lazy(loadDiscoverCareers);
const RoadmapView = lazy(loadRoadmap);
const SkillAnalyzerView = lazy(loadSkillAnalyzer);
const ProjectStudioView = lazy(loadProjectStudio);
const OpportunitiesView = lazy(loadOpportunities);
const CareerPrepView = lazy(loadCareerPrep);
const CareerAgentView = lazy(loadCareerAgent);
const ProfileView = lazy(loadProfile);

const PREFETCH_MAP: Partial<Record<NavTab, () => Promise<unknown>>> = {
  discover: loadDiscoverCareers,
  roadmap: loadRoadmap,
  skills: loadSkillAnalyzer,
  projects: loadProjectStudio,
  opportunities: loadOpportunities,
  prep: loadCareerPrep,
  agent: loadCareerAgent,
  profile: loadProfile,
};

const VIEW_MAP: Record<NavTab, React.ComponentType> = {
  dashboard: DashboardView,
  discover: DiscoverCareersView,
  roadmap: RoadmapView,
  skills: SkillAnalyzerView,
  projects: ProjectStudioView,
  opportunities: OpportunitiesView,
  prep: CareerPrepView,
  agent: CareerAgentView,
  profile: ProfileView,
};

class ViewErrorBoundary extends React.Component<
  { children: React.ReactNode; onResetDemo: () => void },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: React.ReactNode; onResetDemo: () => void }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: unknown) {
    return {
      hasError: true,
      message: error instanceof Error ? error.message : 'An unexpected display error occurred.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="rounded-xl border border-rose-500/30 bg-[#0D1528] p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold text-slate-100">
            Something went wrong displaying this section
          </h2>
          <p className="text-sm text-slate-400">{this.state.message}</p>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, message: '' })}
              className="rounded-lg bg-violet-600 hover:bg-violet-500 px-4 py-2 text-xs font-medium text-white"
            >
              Retry View
            </button>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                this.props.onResetDemo();
              }}
              className="rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 px-4 py-2 text-xs font-medium text-slate-200"
            >
              Restore Demo Profile
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function CareerOSShell() {
  const { state, loadDemo } = useCareerOSData();
  const { activeTab, storageWarning, dismissStorageWarning } = useCareerOSUI();
  const ActiveView = VIEW_MAP[activeTab];

  const handlePrefetchTab = useCallback((tab: NavTab) => {
    const loader = PREFETCH_MAP[tab];
    if (loader) {
      void loader();
    }
  }, []);

  return (
    <div className="min-h-screen bg-[#070C18] text-slate-100 flex">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-cyan-400 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-slate-950 focus:shadow-lg"
      >
        Skip to main content
      </a>
      <Sidebar onPrefetchTab={handlePrefetchTab} />

      <div className="flex-1 flex flex-col min-w-0">
        <TopBar />

        <main
          id="main-content"
          tabIndex={-1}
          className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1320px] w-full mx-auto focus:outline-none"
        >
          {storageWarning && (
            <ErrorBanner
              message={storageWarning}
              onDismiss={dismissStorageWarning}
              compact
              className="mb-5"
            />
          )}

          <ViewErrorBoundary onResetDemo={loadDemo}>
            <Suspense fallback={<SkeletonList count={3} itemHeightClass="h-40" />}>
              {!state.profile ? <OnboardingWizard /> : <ActiveView />}
            </Suspense>
          </ViewErrorBoundary>
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <CareerOSProvider>
      <CareerOSShell />
    </CareerOSProvider>
  );
}
