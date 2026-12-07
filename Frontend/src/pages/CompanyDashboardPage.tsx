import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Bell,
  Briefcase,
  Building2,
  CalendarClock,
  CheckCircle2,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareText,
  Plus,
  Search,
  Settings as SettingsIcon,
  Star,
  Users,
  X,
} from 'lucide-react';
import { DefineLogo, GradientButton } from '../components/layout/BrandPrimitives';
import { DeadlineDatePicker } from '../components/ui/DeadlineDatePicker';
import { SelectDropdown } from '../components/ui/SelectDropdown';
import { useAuth } from '../context/AuthContext';
import { usePlatform } from '../context/PlatformContext';
import type { CandidateStatus, InterviewTemplate } from '../types/domain';

type SidebarTab =
  | 'dashboard'
  | 'jobs'
  | 'shortlisted'
  | 'interviews'
  | 'reports'
  | 'profile'
  | 'settings';

const NAV_ITEMS: { id: SidebarTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'jobs', label: 'Jobs', icon: Briefcase },
  { id: 'shortlisted', label: 'Shortlisted', icon: Star },
  { id: 'interviews', label: 'Interviews', icon: CalendarClock },
  { id: 'reports', label: 'Reports', icon: BarChart3 },
  { id: 'profile', label: 'Company Profile', icon: Building2 },
  { id: 'settings', label: 'Settings', icon: SettingsIcon },
];

const STATUS_BADGE_CLASSES: Record<CandidateStatus, string> = {
  New: 'bg-[#f7f3f7] text-[#4c3f4e] border-[#bb8dc1]/35',
  'AI Interviewed': 'bg-[#eb7b5c]/12 text-[#b8462a] border-[#eb7b5c]/35',
  Shortlisted: 'bg-[#bb8dc1]/18 text-[#633469] border-[#bb8dc1]/45',
  Advanced: 'bg-[#c81e1e]/10 text-[#c81e1e] border-[#c81e1e]/30',
  Rejected: 'bg-zinc-100 text-zinc-500 border-zinc-200',
};

interface CurrencyOption {
  code: string;
  symbol: string;
  label: string;
}

const WORLD_CURRENCIES: CurrencyOption[] = (() => {
  const fallbackCodes = [
    'USD', 'INR', 'EUR', 'GBP', 'AED', 'AUD', 'CAD', 'CHF', 'CNY', 'HKD',
    'IDR', 'ILS', 'JPY', 'KRW', 'MXN', 'MYR', 'NOK', 'NZD', 'PHP', 'PLN',
    'QAR', 'SAR', 'SEK', 'SGD', 'THB', 'TRY', 'TWD', 'ZAR',
  ];
  const intlAny = Intl as typeof Intl & {
    supportedValuesOf?: (key: 'currency') => string[];
  };
  const codes =
    typeof intlAny.supportedValuesOf === 'function'
      ? intlAny.supportedValuesOf('currency')
      : fallbackCodes;
  const displayNames =
    typeof Intl.DisplayNames === 'function'
      ? new Intl.DisplayNames(['en'], { type: 'currency' })
      : null;

  return codes.map((code) => {
    let symbol = code;
    try {
      const parts = new Intl.NumberFormat('en', {
        style: 'currency',
        currency: code,
        currencyDisplay: 'narrowSymbol',
      }).formatToParts(0);
      symbol = parts.find((p) => p.type === 'currency')?.value ?? code;
    } catch {
      symbol = code;
    }
    const name = displayNames?.of(code) ?? code;
    return {
      code,
      symbol,
      label: `${code} (${symbol}) — ${name}`,
    };
  });
})();

export function CompanyDashboardPage() {
  const { user, isAuthenticated, isAuthLoading, logout } = useAuth();
  const {
    templates,
    candidates,
    requisitions,
    voiceSettings,
    backendStatus,
    saveTemplate,
    updateCandidateStatus,
    updateVoiceSettings,
  } = usePlatform();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<SidebarTab>('dashboard');
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [expandedCandidateId, setExpandedCandidateId] = useState<string | null>(null);

  // New Job modal state (empty by default, no pre-filled dummy data)
  const [showNewJobForm, setShowNewJobForm] = useState(false);
  const [jobTitle, setJobTitle] = useState('');
  const [jobDept, setJobDept] = useState('');
  const [jobEmploymentType, setJobEmploymentType] = useState('');
  const [jobWorkMode, setJobWorkMode] = useState('');
  const [jobLocation, setJobLocation] = useState('');
  const [jobExperience, setJobExperience] = useState('');
  const [jobSalaryCurrency, setJobSalaryCurrency] = useState('USD');
  const [jobSalaryMin, setJobSalaryMin] = useState('');
  const [jobSalaryMax, setJobSalaryMax] = useState('');
  const [requiredSkillInput, setRequiredSkillInput] = useState('');
  const [requiredSkills, setRequiredSkills] = useState<string[]>([]);
  const [preferredSkillInput, setPreferredSkillInput] = useState('');
  const [preferredSkills, setPreferredSkills] = useState<string[]>([]);
  const [jobEducation, setJobEducation] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [jobResponsibilities, setJobResponsibilities] = useState('');
  const [jobRequirements, setJobRequirements] = useState('');
  const [jobDeadline, setJobDeadline] = useState('');
  const [customQuestionInput, setCustomQuestionInput] = useState('');
  const [customQuestions, setCustomQuestions] = useState<string[]>([]);
  const [jobModalStep, setJobModalStep] = useState<1 | 2 | 3>(1);
  const [jobSavedBanner, setJobSavedBanner] = useState<string | null>(null);

  useEffect(() => {
    if (!isAuthLoading && !isAuthenticated) {
      navigate('/login?role=recruiter', { replace: true });
    }
  }, [isAuthLoading, isAuthenticated, navigate]);

  const query = searchQuery.trim().toLowerCase();

  const filteredRequisitions = useMemo(() => {
    if (!query) return requisitions;
    return requisitions.filter(
      (r) =>
        r.roleTitle.toLowerCase().includes(query) ||
        r.department.toLowerCase().includes(query) ||
        r.location.toLowerCase().includes(query)
    );
  }, [requisitions, query]);

  const filteredCandidates = useMemo(() => {
    if (!query) return candidates;
    return candidates.filter(
      (c) =>
        c.name.toLowerCase().includes(query) ||
        c.email.toLowerCase().includes(query) ||
        c.roleTitle.toLowerCase().includes(query) ||
        c.status.toLowerCase().includes(query)
    );
  }, [candidates, query]);

  const kpis = useMemo(() => {
    const activeJobs = templates.length;
    const applications = candidates.length;
    const scheduledInterviews = candidates.filter(
      (c) => c.status === 'AI Interviewed' || c.status === 'New'
    ).length;
    const aiShortlisted = candidates.filter(
      (c) => c.status === 'Shortlisted' || c.status === 'Advanced'
    ).length;
    return { activeJobs, applications, scheduledInterviews, aiShortlisted };
  }, [templates.length, candidates]);

  const statusBreakdown = useMemo(() => {
    const total = Math.max(candidates.length, 1);
    const items: { label: string; count: number; color: string }[] = [
      {
        label: 'AI Shortlisted',
        count: candidates.filter((c) => c.status === 'Shortlisted').length,
        color: '#c81e1e',
      },
      {
        label: 'Advanced',
        count: candidates.filter((c) => c.status === 'Advanced').length,
        color: '#eb7b5c',
      },
      {
        label: 'AI Interviewed',
        count: candidates.filter((c) => c.status === 'AI Interviewed').length,
        color: '#bb8dc1',
      },
      {
        label: 'Pending Review',
        count: candidates.filter((c) => c.status === 'New').length,
        color: '#68586a',
      },
    ];
    return items.map((item) => ({
      ...item,
      pct: Math.round((item.count / total) * 100),
    }));
  }, [candidates]);

  const chartMax = useMemo(() => {
    const highest = requisitions.reduce(
      (max, r) => Math.max(max, r.totalCandidates),
      0
    );
    return Math.max(highest, 4);
  }, [requisitions]);

  const avgScores = useMemo(() => {
    const scored = candidates.filter((c) => c.overallScore > 0);
    if (scored.length === 0) {
      return { overall: 0, technical: 0, communication: 0, problemSolving: 0, roleAlignment: 0 };
    }
    const sum = scored.reduce(
      (acc, c) => ({
        overall: acc.overall + c.overallScore,
        technical: acc.technical + c.scores.technical,
        communication: acc.communication + c.scores.communication,
        problemSolving: acc.problemSolving + c.scores.problemSolving,
        roleAlignment: acc.roleAlignment + c.scores.roleAlignment,
      }),
      { overall: 0, technical: 0, communication: 0, problemSolving: 0, roleAlignment: 0 }
    );
    const n = scored.length;
    return {
      overall: Math.round(sum.overall / n),
      technical: Math.round(sum.technical / n),
      communication: Math.round(sum.communication / n),
      problemSolving: Math.round(sum.problemSolving / n),
      roleAlignment: Math.round(sum.roleAlignment / n),
    };
  }, [candidates]);

  const handleAddSkill = (
    e: React.KeyboardEvent<HTMLInputElement>,
    value: string,
    setValue: (v: string) => void,
    list: string[],
    setList: (items: string[]) => void
  ) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    const trimmed = value.trim();
    if (!trimmed) return;
    if (!list.some((item) => item.toLowerCase() === trimmed.toLowerCase())) {
      setList([...list, trimmed]);
    }
    setValue('');
  };

  const handleAddQuestion = () => {
    const trimmed = customQuestionInput.trim();
    if (!trimmed) return;
    setCustomQuestions((prev) => [...prev, trimmed]);
    setCustomQuestionInput('');
  };

  const handleCreateJob = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = jobTitle.trim();
    if (!cleanTitle) return;
    const baseTemplate = templates[0];
    const parsedQuestions =
      customQuestions.length > 0
        ? customQuestions.map((prompt, idx) => ({
            id: `q-${Date.now().toString(36)}-${idx}`,
            prompt,
            competency: 'roleAlignment' as const,
            expectedSignals: requiredSkills.slice(0, 3),
            timeLimitSec: 120,
          }))
        : baseTemplate?.questions ?? [];

    const newTpl: InterviewTemplate = {
      id: `role-${Date.now().toString(36)}`,
      roleTitle: cleanTitle,
      department: jobDept.trim() || 'General',
      seniority: jobExperience.trim() || 'Mid-Senior',
      location: jobLocation.trim() || jobWorkMode || 'Remote',
      employmentType: jobEmploymentType || undefined,
      workMode: jobWorkMode || undefined,
      experienceRequired: jobExperience.trim() || undefined,
      salaryCurrency: jobSalaryMin || jobSalaryMax ? jobSalaryCurrency : undefined,
      salaryMin: jobSalaryMin ? Number(jobSalaryMin) : undefined,
      salaryMax: jobSalaryMax ? Number(jobSalaryMax) : undefined,
      requiredSkills: requiredSkills.length > 0 ? requiredSkills : undefined,
      preferredSkills: preferredSkills.length > 0 ? preferredSkills : undefined,
      education: jobEducation.trim() || undefined,
      description: jobDescription.trim() || undefined,
      responsibilities: jobResponsibilities
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean),
      requirements: jobRequirements
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean),
      applicationDeadline: jobDeadline || undefined,
      followUpDepth: baseTemplate?.followUpDepth ?? 'Standard',
      openPositions: 1,
      questions: parsedQuestions,
    };
    saveTemplate(newTpl);
    setJobTitle('');
    setJobDept('');
    setJobEmploymentType('');
    setJobWorkMode('');
    setJobLocation('');
    setJobExperience('');
    setJobSalaryCurrency('USD');
    setJobSalaryMin('');
    setJobSalaryMax('');
    setRequiredSkillInput('');
    setRequiredSkills([]);
    setPreferredSkillInput('');
    setPreferredSkills([]);
    setJobEducation('');
    setJobDescription('');
    setJobResponsibilities('');
    setJobRequirements('');
    setJobDeadline('');
    setCustomQuestionInput('');
    setCustomQuestions([]);
    setJobModalStep(1);
    setShowNewJobForm(false);
    setActiveTab('jobs');
    setJobSavedBanner(`Published "${newTpl.roleTitle}" to active jobs.`);
    setTimeout(() => setJobSavedBanner(null), 3500);
  };

  const handleLogout = async () => {
    await logout();
    navigate('/', { replace: true });
  };

  if (isAuthLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f7f3f7] text-sm font-medium text-[#4c3f4e]">
        Loading company workspace...
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  const displayName = user?.name || 'Hiring Team';
  const companyLabel = user?.company?.trim() || 'Define.ai Workspace';
  const avatarInitial = displayName.charAt(0).toUpperCase();

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col justify-between bg-white px-4 py-6">
      <div className="space-y-6">
        <div className="flex items-center justify-between px-2">
          <Link to="/" aria-label="Define.ai Home" className="inline-flex">
            <DefineLogo size="sm" />
          </Link>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close sidebar"
            className="lg:hidden rounded-full p-1.5 text-[#4c3f4e] hover:bg-[#f7f3f7]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <nav aria-label="Company dashboard navigation" className="space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#ece5eb] text-[#1b141c] font-semibold'
                    : 'text-[#4c3f4e] hover:bg-[#f7f3f7] hover:text-[#1b141c]'
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    active ? 'text-[#c81e1e]' : 'text-[#68586a]'
                  }`}
                  aria-hidden="true"
                />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="space-y-2 border-t border-[#bb8dc1]/25 pt-4">
        <Link
          to="/"
          className="flex w-full items-center justify-between rounded-xl px-3.5 py-2 text-xs font-semibold text-[#4c3f4e] hover:bg-[#f7f3f7] hover:text-[#1b141c] transition-colors"
        >
          <span>Public Website</span>
          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
        <button
          type="button"
          onClick={() => void handleLogout()}
          className="flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-[#c81e1e] hover:bg-[#c81e1e]/8 transition-colors cursor-pointer"
        >
          <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Log out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#fafafa] text-[#1b141c]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-60 shrink-0 border-r border-[#ece5eb] bg-white">
        <div className="sticky top-0 h-screen">{renderSidebarContent()}</div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#1b141c]/35 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-64 max-w-[80vw] border-r border-[#ece5eb] bg-white shadow-xl">
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-[#ece5eb] bg-white px-4 py-3 sm:px-8">
          <div className="flex items-center gap-3 flex-1 max-w-md">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden rounded-full border border-[#bb8dc1]/35 p-2 text-[#4c3f4e] hover:bg-[#f7f3f7]"
            >
              <Menu className="h-4 w-4" aria-hidden="true" />
            </button>
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#68586a]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search jobs, candidates..."
                aria-label="Search jobs and candidates"
                className="w-full rounded-full border border-[#bb8dc1]/35 bg-[#f7f3f7] py-2 pl-10 pr-4 text-sm text-[#1b141c] placeholder:text-[#68586a]/80 focus:border-[#c81e1e] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setActiveTab('shortlisted')}
              aria-label="View shortlisted notifications"
              className="relative rounded-full border border-[#bb8dc1]/30 bg-white p-2 text-[#4c3f4e] hover:bg-[#f7f3f7] cursor-pointer"
            >
              <Bell className="h-4 w-4" aria-hidden="true" />
              {kpis.aiShortlisted > 0 && (
                <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[#c81e1e]" />
              )}
            </button>

            <div
              data-testid="auth-user-badge"
              className="flex items-center gap-2.5 rounded-full border border-[#bb8dc1]/35 bg-[#f7f3f7] py-1 pl-1.5 pr-3.5"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#ece5eb] text-xs font-bold text-[#c81e1e]">
                {avatarInitial}
              </span>
              <div className="hidden sm:block text-left leading-tight">
                <p className="text-xs font-semibold text-[#1b141c]">{displayName}</p>
                <p className="text-[10px] text-[#68586a]">{companyLabel}</p>
              </div>
            </div>
          </div>
        </header>

        {/* Workspace Content */}
        <main className="flex-1 px-4 py-7 sm:px-8 lg:px-10 max-w-[1440px] w-full mx-auto space-y-6">
          {jobSavedBanner && (
            <div className="flex items-center gap-2 rounded-2xl border border-[#bb8dc1]/40 bg-white px-4 py-3 text-sm font-medium text-[#1b141c] shadow-xs">
              <CheckCircle2 className="h-4 w-4 text-[#c81e1e]" aria-hidden="true" />
              <span>{jobSavedBanner}</span>
            </div>
          )}

          {activeTab === 'dashboard' && (
            <div className="space-y-6">
              {/* Page Header */}
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#ece5eb] pb-5">
                <div>
                  <h1 className="font-display text-2xl font-bold tracking-tight text-[#1b141c]">
                    Dashboard
                  </h1>
                  <p className="mt-0.5 text-sm text-[#68586a]">
                    Overview of your hiring pipeline
                  </p>
                </div>
                <GradientButton
                  variant="primary"
                  size="sm"
                  onClick={() => setShowNewJobForm(true)}
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Post a Job
                </GradientButton>
              </div>

              {/* 4 KPI Stat Cards */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <div className="rounded-2xl border border-[#ece5eb] bg-white p-5 transition-colors hover:border-[#bb8dc1]/50 flex items-center justify-between">
                  <div>
                    <p className="font-brand text-[11px] font-semibold uppercase tracking-[0.12em] text-[#68586a]">
                      Active Jobs
                    </p>
                    <p className="mt-1.5 font-display text-[28px] leading-none font-bold tabular-nums text-[#1b141c]">
                      {kpis.activeJobs}
                    </p>
                  </div>
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#f7f3f7] text-[#c81e1e]">
                    <Briefcase className="h-5 w-5" aria-hidden="true" />
                  </span>
                </div>

                <div className="rounded-2xl border border-[#ece5eb] bg-white p-5 transition-colors hover:border-[#bb8dc1]/50 flex items-center justify-between">
                  <div>
                    <p className="font-brand text-[11px] font-semibold uppercase tracking-[0.12em] text-[#68586a]">
                      Applications
                    </p>
                    <p className="mt-1.5 font-display text-[28px] leading-none font-bold tabular-nums text-[#1b141c]">
                      {kpis.applications}
                    </p>
                  </div>
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#eb7b5c]/12 text-[#d94d2b]">
                    <Users className="h-5 w-5" aria-hidden="true" />
                  </span>
                </div>

                <div className="rounded-2xl border border-[#ece5eb] bg-white p-5 transition-colors hover:border-[#bb8dc1]/50 flex items-center justify-between">
                  <div>
                    <p className="font-brand text-[11px] font-semibold uppercase tracking-[0.12em] text-[#68586a]">
                      Scheduled Interviews
                    </p>
                    <p className="mt-1.5 font-display text-[28px] leading-none font-bold tabular-nums text-[#1b141c]">
                      {kpis.scheduledInterviews}
                    </p>
                  </div>
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#bb8dc1]/16 text-[#6f3e76]">
                    <CalendarClock className="h-5 w-5" aria-hidden="true" />
                  </span>
                </div>

                <div className="rounded-2xl border border-[#ece5eb] bg-white p-5 transition-colors hover:border-[#bb8dc1]/50 flex items-center justify-between">
                  <div>
                    <p className="font-brand text-[11px] font-semibold uppercase tracking-[0.12em] text-[#68586a]">
                      AI Shortlisted
                    </p>
                    <p className="mt-1.5 font-display text-[28px] leading-none font-bold tabular-nums text-[#1b141c]">
                      {kpis.aiShortlisted}
                    </p>
                  </div>
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#c81e1e]/10 text-[#c81e1e]">
                    <Star className="h-5 w-5" aria-hidden="true" />
                  </span>
                </div>
              </div>

              {/* Charts Row */}
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
                {/* Applications per Job Bar Chart */}
                <div className="lg:col-span-2 rounded-2xl border border-[#ece5eb] bg-white p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
                    <div>
                      <h2 className="font-display text-base font-bold text-[#1b141c]">
                        Applications per Job
                      </h2>
                      <p className="text-xs text-[#68586a]">
                        Applicants vs. AI shortlisted across active roles
                      </p>
                    </div>
                    <div className="flex items-center gap-4 text-xs font-medium text-[#4c3f4e]">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-sm bg-[#c81e1e]" />
                        Applications
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-sm bg-[#bb8dc1]" />
                        Shortlisted
                      </span>
                    </div>
                  </div>

                  <div className="flex gap-3">
                    {/* Y-Axis Labels */}
                    <div className="flex h-56 flex-col justify-between pb-0.5 text-right text-[11px] font-medium tabular-nums text-[#68586a] select-none">
                      {[1, 0.75, 0.5, 0.25, 0].map((tick) => (
                        <span key={tick} className="leading-none">
                          {Math.round(chartMax * tick)}
                        </span>
                      ))}
                    </div>

                    {/* Plot Area */}
                    <div className="relative flex-1 h-56 flex items-end gap-4 border-b border-[#ece5eb] px-3">
                      {/* Horizontal dashed gridlines */}
                      <div className="pointer-events-none absolute inset-0 flex flex-col justify-between">
                        {[1, 0.75, 0.5, 0.25, 0].map((tick) => (
                          <div
                            key={tick}
                            className={`w-full ${
                              tick === 0
                                ? 'border-t border-transparent'
                                : 'border-t border-dashed border-[#ece5eb]'
                            }`}
                          />
                        ))}
                      </div>

                      {filteredRequisitions.map((req) => {
                        const totalPct =
                          req.totalCandidates > 0
                            ? Math.max(6, Math.round((req.totalCandidates / chartMax) * 100))
                            : 0;
                        const shortCount = req.shortlistedCount + req.advancedCount;
                        const shortPct =
                          shortCount > 0
                            ? Math.max(6, Math.round((shortCount / chartMax) * 100))
                            : 0;
                        return (
                          <div
                            key={req.templateId}
                            className="group relative z-10 flex flex-1 flex-col items-center justify-end h-full min-w-[40px]"
                          >
                            <div className="flex items-end gap-1.5 h-full w-full justify-center">
                              <div
                                title={`${req.roleTitle}: ${req.totalCandidates} applications`}
                                style={{ height: `${totalPct}%` }}
                                className="w-6 sm:w-8 rounded-t-md bg-[#c81e1e] group-hover:bg-[#f03737] transition-all"
                              />
                              <div
                                title={`${req.roleTitle}: ${shortCount} shortlisted`}
                                style={{ height: `${shortPct}%` }}
                                className="w-5 sm:w-7 rounded-t-md bg-[#bb8dc1] group-hover:bg-[#a976b0] transition-all"
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* X-Axis Labels */}
                  <div className="mt-3 flex gap-4 pl-8 pr-3">
                    {filteredRequisitions.map((req) => {
                      const shortLabel = req.roleTitle.split('(')[0].trim();
                      return (
                        <div
                          key={req.templateId}
                          className="flex-1 text-center text-[11px] font-medium text-[#4c3f4e] leading-snug line-clamp-2"
                          title={req.roleTitle}
                        >
                          {shortLabel}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Interview Status Donut + Breakdown */}
                <div className="rounded-2xl border border-[#ece5eb] bg-white p-6 flex flex-col justify-between">
                  <div>
                    <h2 className="font-display text-base font-bold text-[#1b141c]">
                      Interview Status
                    </h2>
                    <p className="text-xs text-[#68586a] mt-0.5">
                      Pipeline stage distribution
                    </p>

                    {/* Clean SVG Donut Ring */}
                    <div className="my-5 flex items-center justify-center">
                      <div className="relative h-36 w-36">
                        <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
                          <circle
                            cx="60"
                            cy="60"
                            r="46"
                            fill="none"
                            stroke="#f4eff5"
                            strokeWidth="12"
                          />
                          {(() => {
                            const circumference = 2 * Math.PI * 46;
                            const total = Math.max(
                              statusBreakdown.reduce((acc, s) => acc + s.count, 0),
                              1
                            );
                            let offset = 0;
                            return statusBreakdown.map((seg) => {
                              const dash = (seg.count / total) * circumference;
                              const el = (
                                <circle
                                  key={seg.label}
                                  cx="60"
                                  cy="60"
                                  r="46"
                                  fill="none"
                                  stroke={seg.color}
                                  strokeWidth="12"
                                  strokeDasharray={`${dash} ${circumference - dash}`}
                                  strokeDashoffset={-offset}
                                  strokeLinecap="butt"
                                />
                              );
                              offset += dash;
                              return el;
                            });
                          })()}
                        </svg>
                        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                          <span className="font-display text-2xl font-bold tabular-nums text-[#1b141c]">
                            {avgScores.overall}%
                          </span>
                          <span className="text-[10px] font-semibold uppercase tracking-wider text-[#68586a]">
                            Avg Score
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2.5">
                      {statusBreakdown.map((item) => (
                        <div
                          key={item.label}
                          className="flex items-center justify-between text-xs"
                        >
                          <span className="inline-flex items-center gap-2 font-medium text-[#1b141c]">
                            <span
                              className="h-2.5 w-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: item.color }}
                            />
                            {item.label}
                          </span>
                          <span className="font-semibold tabular-nums text-[#4c3f4e]">
                            {item.count} ({item.pct}%)
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Recent Applicants Table */}
              <div className="rounded-2xl border border-[#ece5eb] bg-white p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-display text-base font-bold text-[#1b141c]">
                    Recent Candidates
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('shortlisted')}
                    className="text-xs font-semibold text-[#c81e1e] hover:underline cursor-pointer"
                  >
                    View all →
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-[#bb8dc1]/25 text-xs font-semibold uppercase tracking-wider text-[#68586a]">
                        <th className="py-2.5 pr-4">Candidate</th>
                        <th className="py-2.5 pr-4">Role</th>
                        <th className="py-2.5 pr-4">Score</th>
                        <th className="py-2.5 pr-4">Status</th>
                        <th className="py-2.5 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#ece5eb]">
                      {filteredCandidates.slice(0, 6).map((c) => (
                        <tr key={c.id} className="hover:bg-[#f7f3f7]/60">
                          <td className="py-3 pr-4">
                            <p className="font-semibold text-[#1b141c]">{c.name}</p>
                            <p className="text-xs text-[#68586a]">{c.email}</p>
                          </td>
                          <td className="py-3 pr-4 text-[#4c3f4e]">{c.roleTitle}</td>
                          <td className="py-3 pr-4 font-display font-bold text-[#1b141c]">
                            {c.overallScore > 0 ? `${c.overallScore}%` : '—'}
                          </td>
                          <td className="py-3 pr-4">
                            <span
                              className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                                STATUS_BADGE_CLASSES[c.status]
                              }`}
                            >
                              {c.status}
                            </span>
                          </td>
                          <td className="py-3 text-right">
                            <button
                              type="button"
                              onClick={() => {
                                setExpandedCandidateId(c.id);
                                setActiveTab('interviews');
                              }}
                              className="text-xs font-semibold text-[#c81e1e] hover:underline cursor-pointer"
                            >
                              Review
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'jobs' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#ece5eb] pb-5">
                <div>
                  <h1 className="font-display text-2xl font-bold text-[#1b141c]">
                    Jobs &amp; Requisitions
                  </h1>
                  <p className="mt-0.5 text-sm text-[#68586a]">
                    Manage open roles and structured AI interview templates
                  </p>
                </div>
                <GradientButton
                  variant="primary"
                  size="sm"
                  onClick={() => setShowNewJobForm(true)}
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Post a Job
                </GradientButton>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {filteredRequisitions.map((req) => (
                  <div
                    key={req.templateId}
                    className="rounded-2xl border border-[#ece5eb] bg-white p-5 space-y-3 transition-colors hover:border-[#bb8dc1]/50"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="font-display text-lg font-bold text-[#1b141c]">
                          {req.roleTitle}
                        </h3>
                        <p className="text-xs text-[#68586a]">
                          {req.department} · {req.seniority} · {req.location}
                        </p>
                      </div>
                      <span className="rounded-full bg-[#ece5eb] px-3 py-1 text-xs font-semibold text-[#1b141c]">
                        {req.openPositions} open
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#ece5eb] text-xs">
                      <div>
                        <p className="text-[#68586a]">Applicants</p>
                        <p className="font-display text-base font-bold text-[#1b141c]">
                          {req.totalCandidates}
                        </p>
                      </div>
                      <div>
                        <p className="text-[#68586a]">Shortlisted</p>
                        <p className="font-display text-base font-bold text-[#c81e1e]">
                          {req.shortlistedCount + req.advancedCount}
                        </p>
                      </div>
                      <div>
                        <p className="text-[#68586a]">Avg. Score</p>
                        <p className="font-display text-base font-bold text-[#1b141c]">
                          {req.avgScore > 0 ? `${req.avgScore}%` : '—'}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'shortlisted' && (
            <div className="space-y-6">
              <div className="border-b border-[#bb8dc1]/25 pb-5">
                <h1 className="font-display text-2xl font-bold text-[#1b141c]">
                  Shortlisted &amp; Pipeline Candidates
                </h1>
                <p className="mt-1 text-sm text-[#4c3f4e]">
                  Update candidate stages based on structured AI rubric scores
                </p>
              </div>

              <div className="space-y-3">
                {filteredCandidates.map((c) => (
                  <div
                    key={c.id}
                    className="rounded-2xl border border-[#bb8dc1]/30 bg-white p-5 shadow-xs flex flex-wrap items-center justify-between gap-4"
                  >
                    <div className="space-y-1 max-w-xl">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <h3 className="font-display text-base font-bold text-[#1b141c]">
                          {c.name}
                        </h3>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                            STATUS_BADGE_CLASSES[c.status]
                          }`}
                        >
                          {c.status}
                        </span>
                        {c.overallScore > 0 && (
                          <span className="text-xs font-bold text-[#c81e1e]">
                            Score: {c.overallScore}%
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#68586a]">
                        {c.roleTitle} · {c.email}
                      </p>
                      <p className="text-sm text-[#4c3f4e] pt-1">{c.summary}</p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {(['Shortlisted', 'Advanced', 'Rejected'] as CandidateStatus[]).map(
                        (nextStatus) => (
                          <button
                            key={nextStatus}
                            type="button"
                            onClick={() => updateCandidateStatus(c.id, nextStatus)}
                            className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                              c.status === nextStatus
                                ? 'border-[#c81e1e] bg-[#c81e1e] text-white'
                                : 'border-[#bb8dc1]/40 bg-[#f7f3f7] text-[#1b141c] hover:bg-[#ece5eb]'
                            }`}
                          >
                            {nextStatus}
                          </button>
                        )
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'interviews' && (
            <div className="space-y-6">
              <div className="border-b border-[#bb8dc1]/25 pb-5">
                <h1 className="font-display text-2xl font-bold text-[#1b141c]">
                  AI Interviews &amp; Transcripts
                </h1>
                <p className="mt-1 text-sm text-[#4c3f4e]">
                  Inspect rubric evaluations and turn-by-turn interview transcripts
                </p>
              </div>

              <div className="space-y-4">
                {filteredCandidates.map((c) => {
                  const isOpen = expandedCandidateId === c.id;
                  return (
                    <div
                      key={c.id}
                      className="rounded-2xl border border-[#bb8dc1]/30 bg-white p-5 shadow-xs space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <h3 className="font-display text-base font-bold text-[#1b141c]">
                            {c.name} — {c.roleTitle}
                          </h3>
                          <p className="text-xs text-[#68586a]">
                            Overall: {c.overallScore}% · Technical {c.scores.technical}% ·
                            Communication {c.scores.communication}% · Problem Solving{' '}
                            {c.scores.problemSolving}%
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedCandidateId(isOpen ? null : c.id)
                          }
                          className="inline-flex items-center gap-1.5 rounded-full border border-[#bb8dc1]/40 bg-[#f7f3f7] px-3.5 py-1.5 text-xs font-semibold text-[#1b141c] hover:bg-[#ece5eb] cursor-pointer"
                        >
                          <MessageSquareText className="h-3.5 w-3.5" aria-hidden="true" />
                          {isOpen ? 'Hide Transcript' : `View Transcript (${c.transcript.length})`}
                        </button>
                      </div>

                      {isOpen && (
                        <div className="space-y-2.5 border-t border-[#ece5eb] pt-3">
                          {c.transcript.length === 0 ? (
                            <p className="text-xs text-[#68586a]">
                              No interview turns recorded yet.
                            </p>
                          ) : (
                            c.transcript.map((turn) => (
                              <div
                                key={turn.id}
                                className="rounded-xl bg-[#f7f3f7] p-3.5 text-xs space-y-1.5"
                              >
                                <p className="font-semibold text-[#1b141c]">
                                  Q{turn.questionIndex + 1}: {turn.question}
                                </p>
                                <p className="text-[#4c3f4e]">{turn.candidateAnswer}</p>
                                <p className="text-[11px] font-medium text-[#68586a]">
                                  Turn Score: {turn.turnScore}% · {turn.rubricSignal}
                                </p>
                              </div>
                            ))
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === 'reports' && (
            <div className="space-y-6">
              <div className="border-b border-[#bb8dc1]/25 pb-5">
                <h1 className="font-display text-2xl font-bold text-[#1b141c]">
                  Hiring Reports
                </h1>
                <p className="mt-1 text-sm text-[#4c3f4e]">
                  Average competency performance across all interviewed candidates
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  { label: 'Technical Depth', val: avgScores.technical },
                  { label: 'Communication', val: avgScores.communication },
                  { label: 'Problem Solving', val: avgScores.problemSolving },
                  { label: 'Role Alignment', val: avgScores.roleAlignment },
                ].map((metric) => (
                  <div
                    key={metric.label}
                    className="rounded-2xl border border-[#bb8dc1]/30 bg-white p-5 shadow-xs space-y-2"
                  >
                    <p className="font-brand text-[11px] font-semibold uppercase tracking-[0.14em] text-[#68586a]">
                      {metric.label}
                    </p>
                    <p className="font-display text-3xl font-bold text-[#1b141c]">
                      {metric.val}%
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'profile' && (
            <div className="space-y-6 max-w-2xl">
              <div className="border-b border-[#bb8dc1]/25 pb-5">
                <h1 className="font-display text-2xl font-bold text-[#1b141c]">
                  Company Profile
                </h1>
                <p className="mt-1 text-sm text-[#4c3f4e]">
                  Authenticated organization details for this workspace
                </p>
              </div>
              <div className="rounded-2xl border border-[#bb8dc1]/30 bg-white p-6 shadow-xs space-y-4 text-sm">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#68586a]">
                    Organization
                  </p>
                  <p className="mt-1 font-semibold text-[#1b141c]">{companyLabel}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#68586a]">
                    Account Owner
                  </p>
                  <p className="mt-1 font-semibold text-[#1b141c]">{displayName}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#68586a]">
                    Email
                  </p>
                  <p className="mt-1 text-[#4c3f4e]">{user?.email}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#68586a]">
                    Backend Sync Status
                  </p>
                  <p className="mt-1 font-medium text-[#1b141c] capitalize">
                    {backendStatus}
                  </p>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'settings' && (
            <div className="space-y-6 max-w-2xl">
              <div className="border-b border-[#bb8dc1]/25 pb-5">
                <h1 className="font-display text-2xl font-bold text-[#1b141c]">
                  Workspace Settings
                </h1>
                <p className="mt-1 text-sm text-[#4c3f4e]">
                  Configure AI voice interview defaults
                </p>
              </div>
              <div className="rounded-2xl border border-[#bb8dc1]/30 bg-white p-6 shadow-xs space-y-5">
                <label className="flex items-center justify-between gap-4 cursor-pointer">
                  <div>
                    <p className="text-sm font-semibold text-[#1b141c]">
                      Auto-speak interview questions
                    </p>
                    <p className="text-xs text-[#68586a]">
                      Play AI voice prompts automatically when a question loads
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={voiceSettings.autoSpeakQuestions}
                    onChange={(e) =>
                      updateVoiceSettings({
                        ...voiceSettings,
                        autoSpeakQuestions: e.target.checked,
                      })
                    }
                    className="h-4 w-4 accent-[#c81e1e]"
                  />
                </label>

                <label className="flex items-center justify-between gap-4 cursor-pointer">
                  <div>
                    <p className="text-sm font-semibold text-[#1b141c]">
                      Speak candidate answers on submit
                    </p>
                    <p className="text-xs text-[#68586a]">
                      Read back candidate TTS submissions during review
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={voiceSettings.speakCandidateOnSubmit}
                    onChange={(e) =>
                      updateVoiceSettings({
                        ...voiceSettings,
                        speakCandidateOnSubmit: e.target.checked,
                      })
                    }
                    className="h-4 w-4 accent-[#c81e1e]"
                  />
                </label>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Post a Job Modal Box */}
      {showNewJobForm && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="post-job-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div
            className="fixed inset-0 bg-[#1b141c]/40 backdrop-blur-xs"
            onClick={() => setShowNewJobForm(false)}
          />
          <div className="relative z-10 flex max-h-[90vh] w-full max-w-2xl flex-col rounded-2xl border border-[#e5dde7] bg-white shadow-2xl">
            {/* Clean Modal Header */}
            <div className="flex items-start justify-between gap-4 px-6 pt-5 pb-4">
              <div>
                <h2
                  id="post-job-modal-title"
                  className="font-display text-lg font-bold text-[#1b141c]"
                >
                  Post a New Job
                </h2>
                <p className="mt-0.5 text-xs text-[#68586a]">
                  Add role details, required skills, and screening questions
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowNewJobForm(false)}
                aria-label="Close modal"
                className="rounded-lg p-1.5 text-[#68586a] hover:bg-[#f7f3f7] hover:text-[#1b141c] cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {/* Clean Underline Tabs */}
            <div className="flex gap-6 border-b border-[#ece5eb] px-6">
              {[
                { step: 1 as const, label: 'Role & Compensation' },
                { step: 2 as const, label: 'Skills & Description' },
                { step: 3 as const, label: 'AI Questions' },
              ].map((item) => {
                const active = jobModalStep === item.step;
                return (
                  <button
                    key={item.step}
                    type="button"
                    onClick={() => setJobModalStep(item.step)}
                    className={`border-b-2 pb-3 text-xs font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'border-[#c81e1e] text-[#1b141c]'
                        : 'border-transparent text-[#68586a] hover:text-[#1b141c]'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>

            <form
              onSubmit={handleCreateJob}
              className="flex min-h-0 flex-1 flex-col"
            >
              <div
                className={`flex-1 px-6 py-5 space-y-4 ${
                  jobModalStep === 1 ? 'overflow-visible' : 'overflow-y-auto'
                }`}
              >
                {jobModalStep === 1 && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="modal-job-title"
                          className="block text-xs font-medium text-[#1b141c] mb-1.5"
                        >
                          Job Title
                        </label>
                        <input
                          id="modal-job-title"
                          type="text"
                          required
                          value={jobTitle}
                          onChange={(e) => setJobTitle(e.target.value)}
                          placeholder="e.g. Staff Backend Engineer"
                          className="w-full rounded-lg border border-[#e2dbe4] bg-white px-3.5 py-2 text-sm text-[#1b141c] placeholder:text-[#68586a]/55 focus:border-[#c81e1e] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="modal-job-dept"
                          className="block text-xs font-medium text-[#1b141c] mb-1.5"
                        >
                          Department
                        </label>
                        <input
                          id="modal-job-dept"
                          type="text"
                          required
                          value={jobDept}
                          onChange={(e) => setJobDept(e.target.value)}
                          placeholder="e.g. Engineering"
                          className="w-full rounded-lg border border-[#e2dbe4] bg-white px-3.5 py-2 text-sm text-[#1b141c] placeholder:text-[#68586a]/55 focus:border-[#c81e1e] focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="modal-job-emp-type"
                          className="block text-xs font-medium text-[#1b141c] mb-1.5"
                        >
                          Employment Type
                        </label>
                        <SelectDropdown
                          id="modal-job-emp-type"
                          value={jobEmploymentType}
                          onChange={setJobEmploymentType}
                          placeholder="Select…"
                          options={[
                            { value: 'Full-time', label: 'Full-time' },
                            { value: 'Part-time', label: 'Part-time' },
                            { value: 'Contract', label: 'Contract' },
                            { value: 'Internship', label: 'Internship' },
                          ]}
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="modal-job-work-mode"
                          className="block text-xs font-medium text-[#1b141c] mb-1.5"
                        >
                          Work Mode
                        </label>
                        <SelectDropdown
                          id="modal-job-work-mode"
                          value={jobWorkMode}
                          onChange={setJobWorkMode}
                          placeholder="Select…"
                          options={[
                            { value: 'Remote', label: 'Remote' },
                            { value: 'Hybrid', label: 'Hybrid' },
                            { value: 'On-site', label: 'On-site' },
                          ]}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="modal-job-location"
                          className="block text-xs font-medium text-[#1b141c] mb-1.5"
                        >
                          Location
                        </label>
                        <input
                          id="modal-job-location"
                          type="text"
                          value={jobLocation}
                          onChange={(e) => setJobLocation(e.target.value)}
                          placeholder="e.g. San Francisco, CA"
                          className="w-full rounded-lg border border-[#e2dbe4] bg-white px-3.5 py-2 text-sm text-[#1b141c] placeholder:text-[#68586a]/55 focus:border-[#c81e1e] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="modal-job-experience"
                          className="block text-xs font-medium text-[#1b141c] mb-1.5"
                        >
                          Experience Required
                        </label>
                        <input
                          id="modal-job-experience"
                          type="text"
                          value={jobExperience}
                          onChange={(e) => setJobExperience(e.target.value)}
                          placeholder="3+ years"
                          className="w-full rounded-lg border border-[#e2dbe4] bg-white px-3.5 py-2 text-sm text-[#1b141c] placeholder:text-[#68586a]/55 focus:border-[#c81e1e] focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
                      <div className="sm:col-span-3">
                        <label
                          htmlFor="modal-job-currency"
                          className="block text-xs font-medium text-[#1b141c] mb-1.5"
                        >
                          Currency
                        </label>
                        <SelectDropdown
                          id="modal-job-currency"
                          value={jobSalaryCurrency}
                          onChange={setJobSalaryCurrency}
                          searchable
                          searchPlaceholder="Search currency (USD, INR...)"
                          openUpward
                          options={WORLD_CURRENCIES.map((c) => ({
                            value: c.code,
                            label: c.label,
                            displayLabel: `${c.code} (${c.symbol})`,
                          }))}
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <label
                          htmlFor="modal-job-salary-min"
                          className="block text-xs font-medium text-[#1b141c] mb-1.5"
                        >
                          Salary Min ({WORLD_CURRENCIES.find((c) => c.code === jobSalaryCurrency)?.symbol ?? jobSalaryCurrency})
                        </label>
                        <input
                          id="modal-job-salary-min"
                          type="text"
                          inputMode="numeric"
                          value={jobSalaryMin}
                          onChange={(e) =>
                            setJobSalaryMin(e.target.value.replace(/[^\d]/g, ''))
                          }
                          placeholder={jobSalaryCurrency === 'INR' ? '1200000' : '90000'}
                          className="w-full rounded-lg border border-[#e2dbe4] bg-white px-3.5 py-2 text-sm text-[#1b141c] placeholder:text-[#68586a]/55 focus:border-[#c81e1e] focus:outline-none"
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <label
                          htmlFor="modal-job-salary-max"
                          className="block text-xs font-medium text-[#1b141c] mb-1.5"
                        >
                          Salary Max ({WORLD_CURRENCIES.find((c) => c.code === jobSalaryCurrency)?.symbol ?? jobSalaryCurrency})
                        </label>
                        <input
                          id="modal-job-salary-max"
                          type="text"
                          inputMode="numeric"
                          value={jobSalaryMax}
                          onChange={(e) =>
                            setJobSalaryMax(e.target.value.replace(/[^\d]/g, ''))
                          }
                          placeholder={jobSalaryCurrency === 'INR' ? '2400000' : '140000'}
                          className="w-full rounded-lg border border-[#e2dbe4] bg-white px-3.5 py-2 text-sm text-[#1b141c] placeholder:text-[#68586a]/55 focus:border-[#c81e1e] focus:outline-none"
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <label
                          htmlFor="modal-job-deadline"
                          className="block text-xs font-medium text-[#1b141c] mb-1.5"
                        >
                          Deadline
                        </label>
                        <DeadlineDatePicker
                          id="modal-job-deadline"
                          value={jobDeadline}
                          onChange={setJobDeadline}
                          placeholder="Select date"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {jobModalStep === 2 && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="modal-job-req-skills"
                          className="block text-xs font-medium text-[#1b141c] mb-1.5"
                        >
                          Required Skills
                        </label>
                        <input
                          id="modal-job-req-skills"
                          type="text"
                          value={requiredSkillInput}
                          onChange={(e) => setRequiredSkillInput(e.target.value)}
                          onKeyDown={(e) =>
                            handleAddSkill(
                              e,
                              requiredSkillInput,
                              setRequiredSkillInput,
                              requiredSkills,
                              setRequiredSkills
                            )
                          }
                          placeholder="Type and press Enter"
                          className="w-full rounded-lg border border-[#e2dbe4] bg-white px-3.5 py-2 text-sm text-[#1b141c] placeholder:text-[#68586a]/55 focus:border-[#c81e1e] focus:outline-none"
                        />
                        {requiredSkills.length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {requiredSkills.map((skill) => (
                              <span
                                key={skill}
                                className="inline-flex items-center gap-1 rounded-md bg-[#f4eff5] px-2.5 py-0.5 text-xs font-medium text-[#1b141c]"
                              >
                                {skill}
                                <button
                                  type="button"
                                  onClick={() =>
                                    setRequiredSkills((prev) =>
                                      prev.filter((s) => s !== skill)
                                    )
                                  }
                                  aria-label={`Remove ${skill}`}
                                  className="text-[#68586a] hover:text-[#c81e1e] cursor-pointer"
                                >
                                  ×
                                </button>
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="modal-job-pref-skills"
                          className="block text-xs font-medium text-[#1b141c] mb-1.5"
                        >
                          Preferred Skills
                        </label>
                        <input
                          id="modal-job-pref-skills"
                          type="text"
                          value={preferredSkillInput}
                          onChange={(e) => setPreferredSkillInput(e.target.value)}
                          onKeyDown={(e) =>
                            handleAddSkill(
                              e,
                              preferredSkillInput,
                              setPreferredSkillInput,
                              preferredSkills,
                              setPreferredSkills
                            )
                          }
                          placeholder="Type and press Enter"
                          className="w-full rounded-lg border border-[#e2dbe4] bg-white px-3.5 py-2 text-sm text-[#1b141c] placeholder:text-[#68586a]/55 focus:border-[#c81e1e] focus:outline-none"
                        />
                        {preferredSkills.length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {preferredSkills.map((skill) => (
                              <span
                                key={skill}
                                className="inline-flex items-center gap-1 rounded-md border border-[#e2dbe4] bg-[#fafafa] px-2.5 py-0.5 text-xs font-medium text-[#4c3f4e]"
                              >
                                {skill}
                                <button
                                  type="button"
                                  onClick={() =>
                                    setPreferredSkills((prev) =>
                                      prev.filter((s) => s !== skill)
                                    )
                                  }
                                  aria-label={`Remove ${skill}`}
                                  className="text-[#68586a] hover:text-[#c81e1e] cursor-pointer"
                                >
                                  ×
                                </button>
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="modal-job-education"
                        className="block text-xs font-medium text-[#1b141c] mb-1.5"
                      >
                        Education
                      </label>
                      <input
                        id="modal-job-education"
                        type="text"
                        value={jobEducation}
                        onChange={(e) => setJobEducation(e.target.value)}
                        placeholder="Bachelor's degree"
                        className="w-full rounded-lg border border-[#e2dbe4] bg-white px-3.5 py-2 text-sm text-[#1b141c] placeholder:text-[#68586a]/55 focus:border-[#c81e1e] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="modal-job-desc"
                        className="block text-xs font-medium text-[#1b141c] mb-1.5"
                      >
                        Job Description
                      </label>
                      <textarea
                        id="modal-job-desc"
                        rows={3}
                        value={jobDescription}
                        onChange={(e) => setJobDescription(e.target.value)}
                        placeholder="Describe the role, team, and impact..."
                        className="w-full rounded-lg border border-[#e2dbe4] bg-white px-3.5 py-2 text-sm text-[#1b141c] placeholder:text-[#68586a]/55 focus:border-[#c81e1e] focus:outline-none"
                      />
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="modal-job-resp"
                          className="block text-xs font-medium text-[#1b141c] mb-1.5"
                        >
                          Responsibilities (one per line)
                        </label>
                        <textarea
                          id="modal-job-resp"
                          rows={3}
                          value={jobResponsibilities}
                          onChange={(e) => setJobResponsibilities(e.target.value)}
                          placeholder="Lead backend architecture&#10;Collaborate with product &amp; design"
                          className="w-full rounded-lg border border-[#e2dbe4] bg-white px-3.5 py-2 text-sm text-[#1b141c] placeholder:text-[#68586a]/55 focus:border-[#c81e1e] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="modal-job-reqs"
                          className="block text-xs font-medium text-[#1b141c] mb-1.5"
                        >
                          Requirements (one per line)
                        </label>
                        <textarea
                          id="modal-job-reqs"
                          rows={3}
                          value={jobRequirements}
                          onChange={(e) => setJobRequirements(e.target.value)}
                          placeholder="3+ years production Go or TypeScript&#10;Strong API design fundamentals"
                          className="w-full rounded-lg border border-[#e2dbe4] bg-white px-3.5 py-2 text-sm text-[#1b141c] placeholder:text-[#68586a]/55 focus:border-[#c81e1e] focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {jobModalStep === 3 && (
                  <div className="space-y-4">
                    <div>
                      <label
                        htmlFor="modal-job-question"
                        className="block text-xs font-medium text-[#1b141c] mb-1"
                      >
                        Interview Question to Ask Candidates
                      </label>
                      <p className="text-xs text-[#68586a] mb-2.5">
                        Add custom questions Define.ai will ask applicants for this role.
                      </p>

                      <div className="flex gap-2">
                        <input
                          id="modal-job-question"
                          type="text"
                          value={customQuestionInput}
                          onChange={(e) => setCustomQuestionInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleAddQuestion();
                            }
                          }}
                          placeholder="e.g. Walk me through a high-scale system you designed."
                          className="flex-1 rounded-lg border border-[#e2dbe4] bg-white px-3.5 py-2 text-sm text-[#1b141c] placeholder:text-[#68586a]/55 focus:border-[#c81e1e] focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={handleAddQuestion}
                          className="rounded-lg border border-[#e2dbe4] bg-[#fafafa] px-4 py-2 text-xs font-semibold text-[#1b141c] hover:border-[#c81e1e] hover:text-[#c81e1e] cursor-pointer"
                        >
                          Add
                        </button>
                      </div>

                      {customQuestions.length > 0 ? (
                        <ul className="mt-3 space-y-2">
                          {customQuestions.map((q, idx) => (
                            <li
                              key={`${q}-${idx}`}
                              className="flex items-center justify-between gap-3 rounded-lg border border-[#ece5eb] bg-[#fafafa] px-3.5 py-2.5 text-xs font-medium text-[#1b141c]"
                            >
                              <span>
                                <span className="font-semibold text-[#c81e1e] mr-1.5">
                                  Q{idx + 1}.
                                </span>
                                {q}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  setCustomQuestions((prev) =>
                                    prev.filter((_, i) => i !== idx)
                                  )
                                }
                                aria-label={`Remove question ${idx + 1}`}
                                className="text-[#68586a] hover:text-[#c81e1e] cursor-pointer"
                              >
                                ×
                              </button>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="mt-3 text-xs text-[#68586a]">
                          No custom questions added yet — default role questions will be used if left blank.
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="flex items-center justify-between gap-3 border-t border-[#ece5eb] px-6 py-4">
                <div>
                  {jobModalStep > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setJobModalStep((prev) => (prev === 3 ? 2 : 1))
                      }
                      className="rounded-lg border border-[#e2dbe4] bg-white px-3.5 py-2 text-xs font-semibold text-[#4c3f4e] hover:bg-[#fafafa] cursor-pointer"
                    >
                      Back
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setShowNewJobForm(false)}
                    className="rounded-lg border border-[#e2dbe4] bg-white px-3.5 py-2 text-xs font-semibold text-[#4c3f4e] hover:bg-[#fafafa] cursor-pointer"
                  >
                    Cancel
                  </button>
                  {jobModalStep < 3 ? (
                    <GradientButton
                      type="button"
                      variant="primary"
                      size="sm"
                      onClick={() =>
                        setJobModalStep((prev) => (prev === 1 ? 2 : 3))
                      }
                    >
                      Continue
                    </GradientButton>
                  ) : (
                    <GradientButton type="submit" variant="primary" size="sm">
                      Publish Job
                    </GradientButton>
                  )}
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default CompanyDashboardPage;
