import React, { memo } from 'react';
import { Bot, Menu, UserPlus } from 'lucide-react';
import { useCareerOSData, useCareerOSUI } from '../context/CareerOSContext';
import type { NavTab } from '../types';

const TAB_TITLES: Record<NavTab, string> = {
  dashboard: 'Dashboard',
  discover: 'Discover Careers',
  roadmap: 'My Roadmap',
  skills: 'Skill Analyzer',
  projects: 'Project Studio',
  opportunities: 'Opportunities',
  prep: 'Career Prep',
  agent: 'AI Career Agent',
  profile: 'My Profile',
};

export const TopBar = memo(function TopBar() {
  const { state, resetAll } = useCareerOSData();
  const { activeTab, setActiveTab, mobileMenuOpen, setMobileMenuOpen } = useCareerOSUI();
  const hasProfile = Boolean(state.profile);

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-slate-800/80 bg-[#070C18]/90 backdrop-blur-md px-4 sm:px-6 lg:px-8 h-16">
      <div className="flex items-center gap-3 min-w-0">
        <button
          id="mobile-menu-trigger"
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          aria-label="Open navigation menu"
          aria-expanded={mobileMenuOpen}
          aria-controls="mobile-navigation-drawer"
          className="lg:hidden rounded-lg p-2 text-slate-300 hover:bg-slate-800/70 hover:text-slate-100"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>

        <div className="flex items-center gap-2 text-sm min-w-0">
          <span className="text-slate-400 hidden sm:inline whitespace-nowrap">
            PathPilot AI
          </span>
          <span className="text-slate-500 hidden sm:inline" aria-hidden="true">
            /
          </span>
          <h1 className="font-display text-base sm:text-lg font-semibold text-slate-100 truncate">
            {hasProfile ? TAB_TITLES[activeTab] : 'Student Onboarding'}
          </h1>
        </div>
      </div>

      <div className="flex items-center gap-2.5 shrink-0">
        {!hasProfile ? (
          <span className="text-xs text-slate-400 whitespace-nowrap">Profile Setup</span>
        ) : (
          <>
            <button
              type="button"
              onClick={resetAll}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-800 bg-slate-900/90 hover:bg-slate-800 text-slate-300 hover:text-slate-100 text-xs font-medium transition-colors whitespace-nowrap shrink-0"
            >
              <UserPlus className="h-3.5 w-3.5 text-cyan-400" aria-hidden="true" />
              <span>New Student</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('agent')}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0"
            >
              <Bot className="h-4 w-4" aria-hidden="true" />
              <span>Ask Career Agent</span>
            </button>
          </>
        )}
      </div>
    </header>
  );
});
