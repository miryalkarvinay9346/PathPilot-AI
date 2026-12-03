import React, { memo, useCallback, useEffect, useRef } from 'react';
import {
  Bot,
  Briefcase,
  Compass,
  FolderGit2,
  LayoutDashboard,
  Map,
  Radar,
  SlidersHorizontal,
  UserCircle2,
  X,
} from 'lucide-react';
import { useCareerOSData, useCareerOSUI } from '../context/CareerOSContext';
import type { NavTab } from '../types';

const NAV_ITEMS: Array<{
  id: NavTab;
  label: string;
  icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
}> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'discover', label: 'Discover Careers', icon: Compass },
  { id: 'roadmap', label: 'My Roadmap', icon: Map },
  { id: 'skills', label: 'Skill Analyzer', icon: SlidersHorizontal },
  { id: 'projects', label: 'Project Studio', icon: FolderGit2 },
  { id: 'opportunities', label: 'Opportunities', icon: Radar },
  { id: 'prep', label: 'Career Prep', icon: Briefcase },
  { id: 'agent', label: 'AI Career Agent', icon: Bot },
  { id: 'profile', label: 'My Profile', icon: UserCircle2 },
];

interface SidebarProps {
  onPrefetchTab?: (tab: NavTab) => void;
}

export const Sidebar = memo(function Sidebar({ onPrefetchTab }: SidebarProps) {
  const { state } = useCareerOSData();
  const { activeTab, setActiveTab, mobileMenuOpen, setMobileMenuOpen } = useCareerOSUI();
  const profile = state.profile;
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLDivElement>(null);
  const wasOpenRef = useRef(false);

  const closeMobile = useCallback(() => setMobileMenuOpen(false), [setMobileMenuOpen]);

  useEffect(() => {
    if (mobileMenuOpen) {
      wasOpenRef.current = true;
      closeButtonRef.current?.focus();

      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          closeMobile();
          return;
        }
        if (e.key === 'Tab' && drawerRef.current) {
          const focusables = drawerRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
          );
          if (focusables.length === 0) return;
          const first = focusables[0];
          const last = focusables[focusables.length - 1];
          if (e.shiftKey && document.activeElement === first) {
            e.preventDefault();
            last.focus();
          } else if (!e.shiftKey && document.activeElement === last) {
            e.preventDefault();
            first.focus();
          }
        }
      };

      document.addEventListener('keydown', handleKeyDown);
      return () => document.removeEventListener('keydown', handleKeyDown);
    }

    if (wasOpenRef.current) {
      wasOpenRef.current = false;
      document.getElementById('mobile-menu-trigger')?.focus();
    }
    return undefined;
  }, [mobileMenuOpen, closeMobile]);

  const renderNavContent = (isMobile: boolean) => (
    <div className="flex h-full flex-col justify-between bg-[#0A1122] border-r border-slate-800/80 px-4 py-5">
      <div>
        <div className="flex items-center justify-between px-2 pb-5 border-b border-slate-800/80">
          <div className="flex items-center gap-2.5">
            <div
              aria-hidden="true"
              className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-600/20 border border-violet-500/30 text-violet-300 font-display font-bold text-sm"
            >
              P
            </div>
            <span className="font-display text-base font-semibold tracking-tight text-slate-100 whitespace-nowrap">
              PathPilot AI
            </span>
          </div>
          {isMobile && (
            <button
              ref={closeButtonRef}
              type="button"
              onClick={closeMobile}
              aria-label="Close navigation menu"
              className="lg:hidden rounded-lg p-2 text-slate-300 hover:bg-slate-800/70 hover:text-slate-100"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <p className="px-2 pt-4 pb-2 text-[11px] leading-relaxed text-slate-400">
          Discover · Plan · Learn · Build · Explore · Prepare
        </p>

        <nav aria-label={isMobile ? 'Mobile Navigation' : 'Primary Navigation'} className="mt-1 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            const locked = !profile && item.id !== 'dashboard';
            return (
              <button
                key={item.id}
                type="button"
                disabled={locked}
                title={locked ? 'Complete onboarding or load Demo Alex first' : undefined}
                onClick={() => {
                  setActiveTab(item.id);
                  closeMobile();
                }}
                onMouseEnter={() => {
                  if (!locked) onPrefetchTab?.(item.id);
                }}
                onFocus={() => {
                  if (!locked) onPrefetchTab?.(item.id);
                }}
                aria-current={isActive ? 'page' : undefined}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors text-left whitespace-nowrap ${
                  locked
                    ? 'text-slate-500 cursor-not-allowed border border-transparent'
                    : isActive
                      ? 'bg-violet-500/15 text-slate-100 border border-violet-500/30'
                      : 'text-slate-300 hover:text-slate-100 hover:bg-slate-800/50 border border-transparent'
                }`}
              >
                <Icon
                  aria-hidden={true}
                  className={`h-4 w-4 shrink-0 ${
                    locked
                      ? 'text-slate-500'
                      : isActive
                        ? 'text-cyan-400'
                        : 'text-slate-400'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {profile && (
        <div className="pt-4 border-t border-slate-800/80">
          <button
            type="button"
            onClick={() => {
              setActiveTab('profile');
              closeMobile();
            }}
            aria-label={`Open profile for ${profile.name}`}
            className="w-full flex items-center gap-3 rounded-lg px-2 py-2 text-left hover:bg-slate-800/50 transition-colors"
          >
            {profile.avatarUrl ? (
              <img
                src={profile.avatarUrl}
                alt=""
                width={36}
                height={36}
                decoding="async"
                referrerPolicy="no-referrer"
                className="h-9 w-9 rounded-lg object-cover border border-slate-700/80 shrink-0"
              />
            ) : (
              <div
                aria-hidden="true"
                className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-800 text-slate-200 font-semibold text-sm shrink-0"
              >
                {profile.name.slice(0, 1).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <p className="text-sm font-medium text-slate-100 truncate">{profile.name}</p>
              <p className="text-xs text-slate-400 truncate">
                {profile.targetCareer || profile.branch}
              </p>
            </div>
          </button>
        </div>
      )}
    </div>
  );

  return (
    <>
      <aside aria-label="Sidebar" className="hidden lg:block w-[260px] shrink-0 h-screen sticky top-0">
        {renderNavContent(false)}
      </aside>

      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/75 backdrop-blur-xs"
            onClick={closeMobile}
            aria-hidden="true"
          />
          <div
            id="mobile-navigation-drawer"
            ref={drawerRef}
            role="dialog"
            aria-modal="true"
            aria-label="Navigation menu"
            className="relative z-10 w-[270px] max-w-[85vw] h-full"
          >
            {renderNavContent(true)}
          </div>
        </div>
      )}
    </>
  );
});
