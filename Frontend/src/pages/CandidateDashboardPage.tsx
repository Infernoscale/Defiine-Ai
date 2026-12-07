import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Bell,
  Briefcase,
  Building2,
  Calendar,
  CalendarClock,
  CheckCircle2,
  Compass,
  ExternalLink,
  FileCheck2,
  History,
  LogOut,
  MapPin,
  Menu,
  Search,
  Settings as SettingsIcon,
  Sparkles,
  User as UserIcon,
  Video,
  Volume2,
  X,
} from 'lucide-react';
import { DefineLogo, GradientButton } from '../components/layout/BrandPrimitives';
import { useAuth } from '../context/AuthContext';
import { usePlatform } from '../context/PlatformContext';
import type { InterviewTemplate, TranscriptTurn } from '../types/domain';

type CandidateTab =
  | 'browse'
  | 'applied'
  | 'upcoming'
  | 'history'
  | 'profile'
  | 'settings';

const NAV_ITEMS: {
  id: CandidateTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'browse', label: 'Browse Jobs', icon: Compass },
  { id: 'applied', label: 'Applied Jobs', icon: Briefcase },
  { id: 'upcoming', label: 'Upcoming Interviews', icon: CalendarClock },
  { id: 'history', label: 'Interview History', icon: History },
  { id: 'profile', label: 'Profile', icon: UserIcon },
  { id: 'settings', label: 'Settings', icon: SettingsIcon },
];

function formatSalaryRange(job: InterviewTemplate): string | null {
  if (!job.salaryMin && !job.salaryMax) return null;
  const currency = job.salaryCurrency || 'USD';
  const locale = currency === 'INR' ? 'en-IN' : 'en-US';
  const fmt = (val: number) => {
    try {
      return new Intl.NumberFormat(locale, {
        style: 'currency',
        currency,
        maximumFractionDigits: 0,
      }).format(val);
    } catch {
      return `${currency} ${val.toLocaleString()}`;
    }
  };
  if (job.salaryMin && job.salaryMax) {
    return `${fmt(job.salaryMin)} – ${fmt(job.salaryMax)}`;
  }
  return job.salaryMin ? `From ${fmt(job.salaryMin)}` : `Up to ${fmt(job.salaryMax!)}`;
}

export function CandidateDashboardPage() {
  const { user, isAuthenticated, isAuthLoading, logout } = useAuth();
  const { templates, candidates, voiceSettings, updateVoiceSettings, completeInterview } = usePlatform();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<CandidateTab>('browse');
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showAllJobs, setShowAllJobs] = useState(false);
  const [selectedJob, setSelectedJob] = useState<InterviewTemplate | null>(null);
  const [appliedRoleIds, setAppliedRoleIds] = useState<string[]>([]);
  const [appliedDates, setAppliedDates] = useState<Record<string, string>>({});
  const [applyToast, setApplyToast] = useState<string | null>(null);
  const [activeInterviewJob, setActiveInterviewJob] = useState<InterviewTemplate | null>(null);
  const [interviewStep, setInterviewStep] = useState(0);
  const [interviewAnswer, setInterviewAnswer] = useState('');
  const [interviewTurns, setInterviewTurns] = useState<TranscriptTurn[]>([]);

  useEffect(() => {
    if (!isAuthLoading && !isAuthenticated) {
      navigate('/login?role=candidate', { replace: true });
    }
  }, [isAuthLoading, isAuthenticated, navigate]);

  const query = searchQuery.trim().toLowerCase();

  const filteredJobs = useMemo(() => {
    if (!query) return templates;
    return templates.filter((job) => {
      const skills = [
        ...(job.requiredSkills ?? []),
        ...(job.preferredSkills ?? []),
        ...job.questions.flatMap((q) => q.expectedSignals),
      ];
      return (
        job.roleTitle.toLowerCase().includes(query) ||
        job.department.toLowerCase().includes(query) ||
        job.location.toLowerCase().includes(query) ||
        skills.some((s) => s.toLowerCase().includes(query))
      );
    });
  }, [templates, query]);

  // Match candidate's own records (or fallback to showcase sample if newly registered)
  const myRecords = useMemo(() => {
    const email = user?.email?.toLowerCase();
    if (!email) return [];
    return candidates.filter((c) => c.email.toLowerCase() === email);
  }, [candidates, user?.email]);

  const appliedJobs = useMemo(() => {
    const recordRoleIds = new Set(myRecords.map((r) => r.roleId));
    const combined = new Set([...appliedRoleIds, ...recordRoleIds]);
    return templates.filter((t) => combined.has(t.id));
  }, [templates, appliedRoleIds, myRecords]);

  const kpis = useMemo(() => {
    const completed = myRecords.filter((c) => c.overallScore > 0);
    const avgScore =
      completed.length > 0
        ? Math.round(
            completed.reduce((sum, c) => sum + c.overallScore, 0) / completed.length
          )
        : 0;
    return {
      applications: appliedJobs.length,
      invites: appliedRoleIds.length,
      completed: completed.length,
      avgScore,
    };
  }, [appliedJobs.length, appliedRoleIds.length, myRecords]);

  const handleApplyJob = (job: InterviewTemplate) => {
    if (!appliedRoleIds.includes(job.id)) {
      setAppliedRoleIds((prev) => [...prev, job.id]);
      const now = new Date();
      const formatted = `${String(now.getDate()).padStart(2, '0')}/${String(
        now.getMonth() + 1
      ).padStart(2, '0')}/${now.getFullYear()}`;
      setAppliedDates((prev) => ({ ...prev, [job.id]: formatted }));
    }
    setSelectedJob(null);
    setApplyToast(`Application submitted for "${job.roleTitle}".`);
    setTimeout(() => setApplyToast(null), 3500);
  };

  const handleStartInterview = (job: InterviewTemplate) => {
    const url = `/candidate/interview/${encodeURIComponent(job.id)}`;
    const popup = window.open(url, '_blank', 'noopener,noreferrer');
    if (!popup) {
      navigate(url);
    }
  };

  const handleSubmitInterviewTurn = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeInterviewJob) return;
    const answer = interviewAnswer.trim();
    if (!answer) return;

    const questions = activeInterviewJob.questions;
    const currentQ = questions[interviewStep];
    const wordScore = Math.min(95, Math.max(68, 65 + Math.floor(answer.split(/\s+/).length / 2)));

    const newTurn: TranscriptTurn = {
      id: `turn-${Date.now()}-${interviewStep}`,
      questionIndex: interviewStep,
      question: currentQ?.prompt ?? 'Tell us about your relevant experience.',
      isFollowUp: false,
      candidateAnswer: answer,
      responseMode: 'tts',
      durationSeconds: Math.max(15, answer.split(/\s+/).length * 2),
      turnScore: wordScore,
      rubricSignal:
        currentQ?.expectedSignals.slice(0, 2).join(', ') || 'Structured response',
      timestamp: new Date().toISOString(),
    };

    const nextTurns = [...interviewTurns, newTurn];
    setInterviewTurns(nextTurns);
    setInterviewAnswer('');

    if (interviewStep + 1 < questions.length) {
      setInterviewStep((prev) => prev + 1);
      return;
    }

    const avg = Math.round(
      nextTurns.reduce((sum, t) => sum + t.turnScore, 0) / nextTurns.length
    );
    completeInterview({
      name: user?.name || 'Candidate',
      email: user?.email || 'candidate@define.ai',
      roleId: activeInterviewJob.id,
      roleTitle: activeInterviewJob.roleTitle,
      overallScore: avg,
      scores: {
        technical: avg,
        communication: Math.min(98, avg + 3),
        problemSolving: avg,
        roleAlignment: Math.max(70, avg - 2),
      },
      summary: `Completed ${nextTurns.length} structured AI interview questions for ${activeInterviewJob.roleTitle}.`,
      strengths: ['Clear structured communication', 'Relevant role experience'],
      improvements: ['Include concrete latency or scale metrics'],
      integrityNote: 'Verified candidate session',
      transcript: nextTurns,
    });

    setActiveInterviewJob(null);
    setActiveTab('history');
    setApplyToast(`Interview completed for "${activeInterviewJob.roleTitle}" — Score: ${avg}%.`);
    setTimeout(() => setApplyToast(null), 4000);
  };

  const handleLogout = async () => {
    await logout();
    navigate('/', { replace: true });
  };

  if (isAuthLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#fafafa] text-sm font-medium text-[#4c3f4e]">
        Loading candidate workspace...
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  const displayName = user?.name || 'Candidate';
  const avatarInitial = displayName.charAt(0).toUpperCase();
  const visibleJobs = showAllJobs ? filteredJobs : filteredJobs.slice(0, 3);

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

        <nav aria-label="Candidate dashboard navigation" className="space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setSelectedJob(null);
                  setActiveInterviewJob(null);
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

      <div className="space-y-2 border-t border-[#ece5eb] pt-4">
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
              className="lg:hidden rounded-full border border-[#ece5eb] p-2 text-[#4c3f4e] hover:bg-[#f7f3f7]"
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
                placeholder="Search jobs, skills, locations..."
                aria-label="Search jobs"
                className="w-full rounded-full border border-[#ece5eb] bg-[#fafafa] py-2 pl-10 pr-4 text-sm text-[#1b141c] placeholder:text-[#68586a]/80 focus:border-[#c81e1e] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setActiveTab('upcoming')}
              aria-label="View interview invites"
              className="relative rounded-full border border-[#ece5eb] bg-white p-2 text-[#4c3f4e] hover:bg-[#f7f3f7] cursor-pointer"
            >
              <Bell className="h-4 w-4" aria-hidden="true" />
              {kpis.invites > 0 && (
                <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[#c81e1e]" />
              )}
            </button>

            <div
              data-testid="auth-user-badge"
              className="flex items-center gap-2.5 rounded-full border border-[#ece5eb] bg-[#fafafa] py-1 pl-1.5 pr-3.5"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#ece5eb] text-xs font-bold text-[#c81e1e]">
                {avatarInitial}
              </span>
              <div className="hidden sm:block text-left leading-tight">
                <p className="text-xs font-semibold text-[#1b141c]">{displayName}</p>
                <p className="text-[10px] text-[#68586a]">Candidate</p>
              </div>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 px-4 py-7 sm:px-8 lg:px-10 max-w-[1440px] w-full mx-auto space-y-6">
          {applyToast && (
            <div className="flex items-center gap-2 rounded-2xl border border-[#bb8dc1]/40 bg-white px-4 py-3 text-sm font-medium text-[#1b141c] shadow-xs">
              <CheckCircle2 className="h-4 w-4 text-[#c81e1e]" aria-hidden="true" />
              <span>{applyToast}</span>
            </div>
          )}

          {activeInterviewJob ? (
            <div className="space-y-6 max-w-3xl">
              <button
                type="button"
                onClick={() => setActiveInterviewJob(null)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4c3f4e] hover:text-[#1b141c] cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Back to interviews
              </button>

              <div className="border-b border-[#ece5eb] pb-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="font-display text-2xl font-bold text-[#1b141c]">
                    {activeInterviewJob.roleTitle}
                  </h1>
                  <p className="mt-0.5 text-xs text-[#68586a]">
                    Question {interviewStep + 1} of{' '}
                    {Math.max(1, activeInterviewJob.questions.length)} · Structured AI Interview
                  </p>
                </div>
                {typeof window !== 'undefined' && 'speechSynthesis' in window && (
                  <button
                    type="button"
                    onClick={() => {
                      const prompt =
                        activeInterviewJob.questions[interviewStep]?.prompt ??
                        'Tell us about your relevant experience.';
                      window.speechSynthesis.cancel();
                      window.speechSynthesis.speak(new SpeechSynthesisUtterance(prompt));
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#ece5eb] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#1b141c] hover:border-[#bb8dc1] cursor-pointer"
                  >
                    <Volume2 className="h-3.5 w-3.5 text-[#c81e1e]" aria-hidden="true" />
                    Listen to Question
                  </button>
                )}
              </div>

              <form
                onSubmit={handleSubmitInterviewTurn}
                className="rounded-2xl border border-[#ece5eb] bg-white p-6 space-y-4"
              >
                <div className="rounded-xl bg-[#fafafa] border border-[#ece5eb] p-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#c81e1e] mb-1">
                    AI Interviewer Prompt
                  </p>
                  <p className="text-base font-medium text-[#1b141c] leading-relaxed">
                    {activeInterviewJob.questions[interviewStep]?.prompt ??
                      'Walk through a challenging project you led and the impact you delivered.'}
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="candidate-interview-answer"
                    className="block text-xs font-semibold text-[#1b141c] mb-1.5"
                  >
                    Your Response
                  </label>
                  <textarea
                    id="candidate-interview-answer"
                    rows={5}
                    required
                    value={interviewAnswer}
                    onChange={(e) => setInterviewAnswer(e.target.value)}
                    placeholder="Type your structured answer here..."
                    className="w-full rounded-xl border border-[#e2dbe4] bg-white p-3.5 text-sm text-[#1b141c] placeholder:text-[#68586a]/60 focus:border-[#c81e1e] focus:outline-none"
                  />
                </div>

                <div className="flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setActiveInterviewJob(null)}
                    className="rounded-lg border border-[#e2dbe4] bg-white px-4 py-2 text-xs font-semibold text-[#4c3f4e] hover:bg-[#fafafa] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <GradientButton type="submit" variant="primary" size="sm">
                    {interviewStep + 1 < activeInterviewJob.questions.length
                      ? 'Submit & Next Question →'
                      : 'Finish & Submit Interview'}
                  </GradientButton>
                </div>
              </form>
            </div>
          ) : selectedJob ? (
            <div className="space-y-6">
              <button
                type="button"
                onClick={() => setSelectedJob(null)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4c3f4e] hover:text-[#1b141c] cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Back to jobs
              </button>

              {/* Header */}
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#ece5eb] pb-5">
                <div>
                  <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#1b141c]">
                    {selectedJob.roleTitle}
                  </h1>
                  <p className="mt-1 text-sm text-[#68586a]">
                    {selectedJob.department} · {selectedJob.seniority}
                  </p>
                </div>
                <GradientButton
                  type="button"
                  variant={appliedRoleIds.includes(selectedJob.id) ? 'secondary' : 'primary'}
                  size="sm"
                  onClick={() => handleApplyJob(selectedJob)}
                >
                  {appliedRoleIds.includes(selectedJob.id) ? 'Applied ✓' : 'Apply Now'}
                </GradientButton>
              </div>

              {/* 2-Column Full Job Detail View (Questions hidden from candidates) */}
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-3 items-start">
                {/* Left Main Details Card */}
                <div className="lg:col-span-2 rounded-2xl border border-[#ece5eb] bg-white p-6 sm:p-7 space-y-6 text-sm text-[#4c3f4e]">
                  {/* Meta Pills */}
                  <div className="flex flex-wrap gap-2">
                    {selectedJob.employmentType && (
                      <span className="rounded-full border border-[#ece5eb] bg-[#fafafa] px-3 py-1 text-xs font-semibold text-[#1b141c]">
                        {selectedJob.employmentType}
                      </span>
                    )}
                    {selectedJob.workMode && (
                      <span className="rounded-full border border-[#ece5eb] bg-[#fafafa] px-3 py-1 text-xs font-semibold text-[#1b141c]">
                        {selectedJob.workMode}
                      </span>
                    )}
                    <span className="rounded-full border border-[#ece5eb] bg-[#fafafa] px-3 py-1 text-xs font-semibold text-[#1b141c]">
                      {selectedJob.experienceRequired || selectedJob.seniority}
                    </span>
                  </div>

                  {/* About the role */}
                  <div className="space-y-1.5">
                    <h2 className="font-display text-sm font-bold text-[#1b141c]">
                      About the role
                    </h2>
                    <p className="leading-relaxed">
                      {selectedJob.description ||
                        `Join our ${selectedJob.department} team as a ${selectedJob.roleTitle} based in ${selectedJob.location}.`}
                    </p>
                  </div>

                  {/* Responsibilities */}
                  <div className="space-y-2">
                    <h2 className="font-display text-sm font-bold text-[#1b141c]">
                      Responsibilities
                    </h2>
                    {selectedJob.responsibilities &&
                    selectedJob.responsibilities.length > 0 ? (
                      <ul className="list-disc pl-5 space-y-1.5">
                        {selectedJob.responsibilities.map((item, idx) => (
                          <li key={idx}>{item}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-xs text-[#68586a]">
                        Collaborate across engineering, product, and hiring teams to deliver high-impact outcomes.
                      </p>
                    )}
                  </div>

                  {/* Requirements */}
                  <div className="space-y-2">
                    <h2 className="font-display text-sm font-bold text-[#1b141c]">
                      Requirements
                    </h2>
                    {selectedJob.requirements && selectedJob.requirements.length > 0 ? (
                      <ul className="list-disc pl-5 space-y-1.5">
                        {selectedJob.requirements.map((item, idx) => (
                          <li key={idx}>{item}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-xs text-[#68586a]">
                        {selectedJob.experienceRequired || selectedJob.seniority} experience in {selectedJob.department}.
                      </p>
                    )}
                  </div>

                  {/* Skills */}
                  <div className="space-y-2">
                    <h2 className="font-display text-sm font-bold text-[#1b141c]">
                      Skills
                    </h2>
                    <div className="flex flex-wrap gap-2">
                      {(selectedJob.requiredSkills &&
                      selectedJob.requiredSkills.length > 0
                        ? selectedJob.requiredSkills
                        : Array.from(
                            new Set(
                              selectedJob.questions.flatMap((q) => q.expectedSignals)
                            )
                          )
                      ).map((skill) => (
                        <span
                          key={skill}
                          className="rounded-lg border border-[#ece5eb] bg-[#fafafa] px-2.5 py-1 text-xs font-medium text-[#1b141c]"
                        >
                          {skill}
                        </span>
                      ))}
                      {selectedJob.preferredSkills?.map((skill) => (
                        <span
                          key={`pref-${skill}`}
                          className="rounded-lg border border-[#bb8dc1]/35 bg-[#f7f3f7] px-2.5 py-1 text-xs font-medium text-[#4c3f4e]"
                        >
                          {skill} (Preferred)
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Education */}
                  {selectedJob.education && (
                    <div className="space-y-1">
                      <h2 className="font-display text-sm font-bold text-[#1b141c]">
                        Education
                      </h2>
                      <p className="text-sm text-[#4c3f4e]">{selectedJob.education}</p>
                    </div>
                  )}
                </div>

                {/* Right Overview Card */}
                <div className="rounded-2xl border border-[#ece5eb] bg-white p-6 space-y-5">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#f7f3f7] text-[#c81e1e] shrink-0">
                      <Building2 className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="font-display text-sm font-bold text-[#1b141c]">
                        {selectedJob.department}
                      </p>
                      <p className="text-xs text-[#68586a]">Role Overview</p>
                    </div>
                  </div>

                  <div className="space-y-3.5 text-xs">
                    <div className="flex items-start gap-2.5">
                      <MapPin
                        className="h-4 w-4 text-[#68586a] mt-0.5 shrink-0"
                        aria-hidden="true"
                      />
                      <div>
                        <p className="text-[#68586a]">Location</p>
                        <p className="font-semibold text-[#1b141c] mt-0.5">
                          {selectedJob.location}
                          {selectedJob.workMode ? ` · ${selectedJob.workMode}` : ''}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-2.5">
                      <Briefcase
                        className="h-4 w-4 text-[#68586a] mt-0.5 shrink-0"
                        aria-hidden="true"
                      />
                      <div>
                        <p className="text-[#68586a]">Experience</p>
                        <p className="font-semibold text-[#1b141c] mt-0.5">
                          {selectedJob.experienceRequired || selectedJob.seniority}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-2.5">
                      <Calendar
                        className="h-4 w-4 text-[#68586a] mt-0.5 shrink-0"
                        aria-hidden="true"
                      />
                      <div>
                        <p className="text-[#68586a]">Deadline</p>
                        <p className="font-semibold text-[#1b141c] mt-0.5">
                          {selectedJob.applicationDeadline || 'Open until filled'}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="border-t border-[#ece5eb] pt-4 space-y-4">
                    <div>
                      <p className="text-xs text-[#68586a]">Salary</p>
                      <p className="font-display text-xl font-bold text-[#1b141c] mt-0.5">
                        {formatSalaryRange(selectedJob) || 'Competitive'}
                      </p>
                    </div>

                    <GradientButton
                      type="button"
                      variant={
                        appliedRoleIds.includes(selectedJob.id) ? 'secondary' : 'primary'
                      }
                      size="sm"
                      className="w-full"
                      onClick={() => handleApplyJob(selectedJob)}
                    >
                      {appliedRoleIds.includes(selectedJob.id)
                        ? 'Applied ✓'
                        : 'Apply Now'}
                    </GradientButton>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <>
              {activeTab === 'browse' && (
            <div className="space-y-6">
              {/* Greeting Header */}
              <div className="border-b border-[#ece5eb] pb-5">
                <h1 className="font-display text-2xl font-bold tracking-tight text-[#1b141c]">
                  Welcome back
                </h1>
                <p className="mt-0.5 text-sm text-[#68586a]">
                  Here&apos;s your hiring journey
                </p>
              </div>

              {/* 4 KPI Cards */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <div className="rounded-2xl border border-[#ece5eb] bg-white p-5 flex items-center justify-between transition-colors hover:border-[#bb8dc1]/50">
                  <div>
                    <p className="font-brand text-[11px] font-semibold uppercase tracking-[0.12em] text-[#68586a]">
                      Applications
                    </p>
                    <p className="mt-1.5 font-display text-[28px] leading-none font-bold tabular-nums text-[#1b141c]">
                      {kpis.applications}
                    </p>
                  </div>
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#f7f3f7] text-[#c81e1e]">
                    <Briefcase className="h-5 w-5" aria-hidden="true" />
                  </span>
                </div>

                <div className="rounded-2xl border border-[#ece5eb] bg-white p-5 flex items-center justify-between transition-colors hover:border-[#bb8dc1]/50">
                  <div>
                    <p className="font-brand text-[11px] font-semibold uppercase tracking-[0.12em] text-[#68586a]">
                      Interview Invites
                    </p>
                    <p className="mt-1.5 font-display text-[28px] leading-none font-bold tabular-nums text-[#1b141c]">
                      {kpis.invites}
                    </p>
                  </div>
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#eb7b5c]/12 text-[#d94d2b]">
                    <CalendarClock className="h-5 w-5" aria-hidden="true" />
                  </span>
                </div>

                <div className="rounded-2xl border border-[#ece5eb] bg-white p-5 flex items-center justify-between transition-colors hover:border-[#bb8dc1]/50">
                  <div>
                    <p className="font-brand text-[11px] font-semibold uppercase tracking-[0.12em] text-[#68586a]">
                      Completed
                    </p>
                    <p className="mt-1.5 font-display text-[28px] leading-none font-bold tabular-nums text-[#1b141c]">
                      {kpis.completed}
                    </p>
                  </div>
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#bb8dc1]/16 text-[#6f3e76]">
                    <FileCheck2 className="h-5 w-5" aria-hidden="true" />
                  </span>
                </div>

                <div className="rounded-2xl border border-[#ece5eb] bg-white p-5 flex items-center justify-between transition-colors hover:border-[#bb8dc1]/50">
                  <div>
                    <p className="font-brand text-[11px] font-semibold uppercase tracking-[0.12em] text-[#68586a]">
                      AI Avg Score
                    </p>
                    <p className="mt-1.5 font-display text-[28px] leading-none font-bold tabular-nums text-[#1b141c]">
                      {kpis.avgScore > 0 ? `${kpis.avgScore}%` : '—'}
                    </p>
                  </div>
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#c81e1e]/10 text-[#c81e1e]">
                    <Sparkles className="h-5 w-5" aria-hidden="true" />
                  </span>
                </div>
              </div>

              {/* Recommended Jobs */}
              <div className="rounded-2xl border border-[#ece5eb] bg-white p-6 space-y-5">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-base font-bold text-[#1b141c]">
                    Recommended jobs
                  </h2>
                  {filteredJobs.length > 3 && (
                    <button
                      type="button"
                      onClick={() => setShowAllJobs((prev) => !prev)}
                      className="text-xs font-semibold text-[#c81e1e] hover:underline cursor-pointer"
                    >
                      {showAllJobs ? 'Show fewer' : 'See all'}
                    </button>
                  )}
                </div>

                {visibleJobs.length === 0 ? (
                  <p className="text-sm text-[#68586a] py-6 text-center">
                    No open roles match your search yet.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                    {visibleJobs.map((job) => {
                      const tags =
                        job.requiredSkills && job.requiredSkills.length > 0
                          ? job.requiredSkills.slice(0, 3)
                          : Array.from(
                              new Set(
                                job.questions.flatMap((q) => q.expectedSignals)
                              )
                            ).slice(0, 3);
                      const salary = formatSalaryRange(job);
                      const isApplied = appliedRoleIds.includes(job.id);
                      return (
                        <div
                          key={job.id}
                          className="flex flex-col justify-between rounded-2xl border border-[#ece5eb] bg-white p-5 transition-colors hover:border-[#bb8dc1]/60 space-y-4"
                        >
                          <div className="space-y-2.5">
                            <div>
                              <h3 className="font-display text-base font-bold text-[#1b141c] line-clamp-1">
                                {job.roleTitle}
                              </h3>
                              <p className="text-xs text-[#68586a] mt-0.5">
                                {job.department} · {job.seniority}
                              </p>
                            </div>

                            <div className="flex items-center gap-1.5 text-xs text-[#4c3f4e]">
                              <MapPin
                                className="h-3.5 w-3.5 text-[#68586a] shrink-0"
                                aria-hidden="true"
                              />
                              <span className="truncate">
                                {job.location}
                                {job.workMode ? ` · ${job.workMode}` : ''}
                              </span>
                            </div>

                            {salary && (
                              <p className="text-xs font-semibold text-[#1b141c]">
                                {salary}
                              </p>
                            )}

                            {tags.length > 0 && (
                              <div className="flex flex-wrap gap-1.5 pt-1">
                                {tags.map((tag) => (
                                  <span
                                    key={tag}
                                    className="rounded-md border border-[#ece5eb] bg-[#fafafa] px-2 py-0.5 text-[11px] font-medium text-[#4c3f4e]"
                                  >
                                    {tag}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>

                          <GradientButton
                            type="button"
                            variant={isApplied ? 'secondary' : 'primary'}
                            size="sm"
                            className="w-full"
                            onClick={() => setSelectedJob(job)}
                          >
                            {isApplied ? 'Applied ✓' : 'View'}
                          </GradientButton>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'applied' && (
            <div className="space-y-5">
              <div className="border-b border-[#ece5eb] pb-5">
                <h1 className="font-display text-2xl font-bold text-[#1b141c]">
                  Applied Jobs
                </h1>
                <p className="mt-0.5 text-sm text-[#68586a]">
                  Track the roles you&apos;ve applied to
                </p>
              </div>
              {appliedJobs.length === 0 ? (
                <div className="rounded-2xl border border-[#ece5eb] bg-white p-8 text-center space-y-3">
                  <p className="text-sm text-[#68586a]">
                    You haven&apos;t applied to any roles yet.
                  </p>
                  <GradientButton
                    type="button"
                    variant="primary"
                    size="sm"
                    onClick={() => setActiveTab('browse')}
                  >
                    Browse Recommended Jobs
                  </GradientButton>
                </div>
              ) : (
                <div className="rounded-2xl border border-[#ece5eb] bg-white overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="border-b border-[#ece5eb] text-xs font-medium text-[#68586a]">
                          <th className="px-6 py-3.5">Job</th>
                          <th className="px-4 py-3.5">Status</th>
                          <th className="px-4 py-3.5">Applied</th>
                          <th className="px-4 py-3.5">Resume Score</th>
                          <th className="px-4 py-3.5">Interview</th>
                          <th className="px-6 py-3.5">AI Feedback</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#ece5eb]">
                        {appliedJobs.map((job) => {
                          const rec = myRecords.find((r) => r.roleId === job.id);
                          const statusLabel = rec?.status ?? 'New';
                          const appliedDate =
                            rec?.appliedAt?.slice(0, 10) ??
                            appliedDates[job.id] ??
                            'Today';
                          const score = rec?.overallScore ?? 0;
                          const interviewDone = Boolean(
                            rec && rec.transcript.length > 0
                          );
                          const feedback = rec?.summary || 'Under review';
                          return (
                            <tr
                              key={job.id}
                              onClick={() => setSelectedJob(job)}
                              className="hover:bg-[#fafafa] transition-colors cursor-pointer"
                            >
                              <td className="px-6 py-4">
                                <p className="font-semibold text-[#1b141c]">
                                  {job.roleTitle}
                                </p>
                                <p className="text-xs text-[#68586a]">
                                  {job.department} · {job.location}
                                </p>
                              </td>
                              <td className="px-4 py-4">
                                <span className="inline-flex rounded-full border border-[#bb8dc1]/40 bg-[#f7f3f7] px-2.5 py-0.5 text-xs font-semibold text-[#633469]">
                                  {statusLabel}
                                </span>
                              </td>
                              <td className="px-4 py-4 text-xs tabular-nums text-[#4c3f4e]">
                                {appliedDate}
                              </td>
                              <td className="px-4 py-4">
                                <div className="flex items-center gap-2.5">
                                  <div className="h-1.5 w-16 overflow-hidden rounded-full bg-[#f4eff5]">
                                    <div
                                      className="h-full rounded-full bg-[#c81e1e]"
                                      style={{
                                        width: `${Math.min(100, Math.max(0, score))}%`,
                                      }}
                                    />
                                  </div>
                                  <span className="text-xs font-semibold tabular-nums text-[#1b141c]">
                                    {score}
                                  </span>
                                </div>
                              </td>
                              <td className="px-4 py-4">
                                <span
                                  className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                                    interviewDone
                                      ? 'border-[#bb8dc1]/45 bg-[#bb8dc1]/15 text-[#633469]'
                                      : 'border-[#eb7b5c]/40 bg-[#eb7b5c]/12 text-[#b8462a]'
                                  }`}
                                >
                                  {interviewDone ? 'Completed' : 'Pending'}
                                </span>
                              </td>
                              <td className="px-6 py-4 text-xs text-[#4c3f4e] max-w-xs truncate">
                                {feedback}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'upcoming' && (
            <div className="space-y-5">
              <div className="border-b border-[#ece5eb] pb-5">
                <h1 className="font-display text-2xl font-bold text-[#1b141c]">
                  Upcoming Interviews
                </h1>
                <p className="mt-0.5 text-sm text-[#68586a]">
                  Get ready for your next AI interview
                </p>
              </div>
              {appliedJobs.length === 0 ? (
                <div className="rounded-2xl border border-[#ece5eb] bg-white p-8 text-center text-sm text-[#68586a]">
                  Apply to a recommended role to unlock your structured AI interview invite.
                </div>
              ) : (
                <div className="space-y-3">
                  {appliedJobs.map((job) => {
                    const rec = myRecords.find((r) => r.roleId === job.id);
                    const score = rec?.overallScore ?? 0;
                    const statusLabel = rec?.status ?? 'Invited';
                    return (
                      <div
                        key={job.id}
                        className="rounded-2xl border border-[#ece5eb] bg-white px-6 py-5 flex flex-wrap items-center justify-between gap-4"
                      >
                        <div className="space-y-1">
                          <h3 className="font-display text-base font-bold text-[#1b141c]">
                            {job.roleTitle}
                          </h3>
                          <p className="text-xs text-[#68586a]">
                            {job.department} · AI Interview
                          </p>
                          <p className="text-xs font-medium text-[#4c3f4e]">
                            Resume Score: {score > 0 ? `${score}%` : 'Pending'}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-3">
                          <span className="inline-flex items-center gap-1.5 text-xs text-[#68586a]">
                            <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                            Deadline: {job.applicationDeadline || 'Not set'}
                          </span>
                          <span className="rounded-full border border-[#bb8dc1]/40 bg-[#f7f3f7] px-2.5 py-0.5 text-xs font-semibold text-[#633469]">
                            {statusLabel}
                          </span>
                          <GradientButton
                            type="button"
                            variant="primary"
                            size="sm"
                            onClick={() => handleStartInterview(job)}
                          >
                            <Video className="h-3.5 w-3.5" aria-hidden="true" />
                            Start Interview
                          </GradientButton>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {activeTab === 'history' && (
            <div className="space-y-5">
              <div className="border-b border-[#ece5eb] pb-5">
                <h1 className="font-display text-2xl font-bold text-[#1b141c]">
                  Interview History
                </h1>
                <p className="mt-0.5 text-sm text-[#68586a]">
                  Completed interviews and AI rubric feedback
                </p>
              </div>
              {myRecords.length === 0 ? (
                <div className="rounded-2xl border border-[#ece5eb] bg-white p-8 text-center text-sm text-[#68586a]">
                  No completed interviews recorded for {user?.email} yet.
                </div>
              ) : (
                <div className="space-y-3">
                  {myRecords.map((rec) => (
                    <div
                      key={rec.id}
                      className="rounded-2xl border border-[#ece5eb] bg-white p-5 space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <h3 className="font-display text-base font-bold text-[#1b141c]">
                          {rec.roleTitle}
                        </h3>
                        <span className="font-display text-sm font-bold text-[#c81e1e]">
                          {rec.overallScore}%
                        </span>
                      </div>
                      <p className="text-xs text-[#4c3f4e]">{rec.summary}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'profile' && (
            <div className="space-y-5 max-w-2xl">
              <div className="border-b border-[#ece5eb] pb-5">
                <h1 className="font-display text-2xl font-bold text-[#1b141c]">
                  Candidate Profile
                </h1>
                <p className="mt-0.5 text-sm text-[#68586a]">
                  Your Define.ai account details
                </p>
              </div>
              <div className="rounded-2xl border border-[#ece5eb] bg-white p-6 space-y-4 text-sm">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#68586a]">
                    Full Name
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
                    Account Role
                  </p>
                  <p className="mt-1 font-medium text-[#1b141c] capitalize">
                    {user?.role}
                  </p>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'settings' && (
            <div className="space-y-5 max-w-2xl">
              <div className="border-b border-[#ece5eb] pb-5">
                <h1 className="font-display text-2xl font-bold text-[#1b141c]">
                  Interview Preferences
                </h1>
                <p className="mt-0.5 text-sm text-[#68586a]">
                  Configure voice and Text-to-Speech settings
                </p>
              </div>
              <div className="rounded-2xl border border-[#ece5eb] bg-white p-6 space-y-5">
                <label className="flex items-center justify-between gap-4 cursor-pointer">
                  <div>
                    <p className="text-sm font-semibold text-[#1b141c]">
                      Auto-speak AI interview questions
                    </p>
                    <p className="text-xs text-[#68586a]">
                      Read prompts aloud automatically during voice screening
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
              </div>
            </div>
          )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}

export default CandidateDashboardPage;
