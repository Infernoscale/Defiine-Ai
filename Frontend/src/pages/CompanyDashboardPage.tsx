import { WorkspaceOverview } from '../components/dashboard/WorkspaceOverview';
import overviewIllustration from '../assets/editorial/application-review-editorial.webp';
import './workspace-layout-options.css';
import { CandidatePipeline } from '../components/recruiter/CandidatePipeline';
import { WorkspaceNotifications } from '../components/dashboard/WorkspaceNotifications';
import { CandidateTable } from '../components/recruiter/CandidateTable';
import { CandidateScorecardDrawer } from '../components/recruiter/CandidateScorecardDrawer';
import { InterviewSetupPreview } from '../components/dashboard/InterviewSetupPreview';
import { WorkspaceSupport } from '../components/dashboard/WorkspaceSupport';
import { AccountMenu, WorkspaceMenuToggle, WorkspaceSidebarControls, useWorkspaceAppearance } from '../components/dashboard/WorkspaceNavigation';
import { ProfileSettings, ProfileSummary, type SettingsSection, CompanyLogo } from '../components/profile/AccountProfileEditor';
import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users, BarChart3,
  Bell,
  Briefcase,
  Building2,
  CalendarClock,
  CheckCircle2,
  LayoutDashboard,
  MessageSquareText,
  Plus,
  Search,
  Settings as SettingsIcon,
  Star,
  X,
} from 'lucide-react';
import { DefineLogo, GradientButton } from '../components/layout/BrandPrimitives';
import { RecruiterDashboardCanvas } from '../components/dashboard/RecruiterDashboardCanvas';
import { DeadlineDatePicker } from '../components/ui/DeadlineDatePicker';
import { SelectDropdown } from '../components/ui/SelectDropdown';
import { useAuth } from '../context/AuthContext';
import { usePlatform } from '../context/PlatformContext';
import { HiringReports } from '../components/recruiter/HiringReports';
import type { InterviewTemplate, JobImage } from '../types/domain';
import { jobPostingState } from '../utils/jobPosting';
import {JobImageEditor,JobImageThumb,type JobImageChanges} from '../components/dashboard/JobImages';
import {uploadJobImage,deleteJobImage} from '../api/client';

type SidebarTab =
  | 'dashboard'
  | 'jobs'
  | 'candidates'
  | 'shortlisted'
  | 'interviews'
  | 'reports'
  | 'insights'
  | 'profile'
  | 'settings'
  | 'support'
  | 'notifications';

const NAV_ITEMS: { id: SidebarTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'jobs', label: 'Jobs', icon: Briefcase },
  { id: 'candidates', label: 'All candidates', icon: Users },
  { id: 'shortlisted', label: 'Candidate Pipeline', icon: Star },
  { id: 'interviews', label: 'Interviews', icon: CalendarClock },
  { id: 'reports', label: 'Reports', icon: BarChart3 },
  { id: 'insights', label: 'Hiring Insights', icon: BarChart3 },
  { id: 'profile', label: 'Company Profile', icon: Building2 },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'settings', label: 'Settings', icon: SettingsIcon },
];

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
  const { user, token, isAuthenticated, isAuthLoading, logout } = useAuth();
  const {
    templates,
    candidates,
    requisitions,
    voiceSettings,
    savePosting,refreshFromBackend,
    scheduleInterview,
    updateCandidateStatus, updateCandidateNotes,
    updateVoiceSettings,
  } = usePlatform();
  const navigate = useNavigate();
  const appearance = useWorkspaceAppearance();
  const [settingsSection, setSettingsSection] = useState<SettingsSection|undefined>(()=>new URLSearchParams(window.location.search).get('section')==='security'?'security':undefined);
  const [profileId,setProfileId]=useState<string|null>(null);
  const [directoryRole,setDirectoryRole]=useState('all');
  const [roleApplicants,setRoleApplicants]=useState(false);

  const profileTrigger=React.useRef<HTMLElement|null>(null);
  const closeProfile=React.useCallback(()=>setProfileId(null),[]);
  function openProfile(id:string, trigger:HTMLElement|null) {
    profileTrigger.current=trigger;
    setProfileId(id);
  }

  const [activeTab, setActiveTab] = useState<SidebarTab>(() => {
    {
      const tab = new URLSearchParams(window.location.search).get('tab');
      const match = NAV_ITEMS.find(item => item.id === tab);
      if (match) return match.id;
      if (tab === 'support') return 'support';
    }
    return 'dashboard';
  });
  useEffect(() => {
    const url=new URL(window.location.href);
    if(url.pathname.replace(/\/$/,'') === '/company') {url.searchParams.set('tab',activeTab);window.history.replaceState(window.history.state,'',url);}
  },[activeTab]);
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
  const [jobStart,setJobStart]=useState('');
  const [internshipStart,setInternshipStart]=useState('');
  const [internshipWeeks,setInternshipWeeks]=useState('');
  const [jobLink,setJobLink]=useState('');
  const [editingJob,setEditingJob]=useState<InterviewTemplate|null>(null);
  const [imageChanges,setImageChanges]=useState<JobImageChanges>({});
  const [jobListView,setJobListView]=useState<'active'|'scheduled'|'history'|'hidden'|'draft'>('active');
  const [jobBusy,setJobBusy]=useState(false);
  const [jobError,setJobError]=useState('');
  const [deadlineJob,setDeadlineJob]=useState<InterviewTemplate|null>(null);
  const [newDeadline,setNewDeadline]=useState('');
  const [deadlineError,setDeadlineError]=useState('');
  const nowDate=new Date();
  const todayDate=nowDate.getFullYear()+'-'+String(nowDate.getMonth()+1).padStart(2,'0')+'-'+String(nowDate.getDate()).padStart(2,'0');
  const deadlineMin=deadlineJob?.postingStartDate&&deadlineJob.postingStartDate>todayDate?deadlineJob.postingStartDate:todayDate;
  const saveDeadline=async()=>{if(!deadlineJob||jobBusy)return;if(!newDeadline||newDeadline<deadlineMin){setDeadlineError('Choose a date on or after '+deadlineMin+'.');return;}setJobBusy(true);setDeadlineError('');try{await savePosting({...deadlineJob,applicationDeadline:newDeadline});setDeadlineJob(null);setJobSavedBanner('Application deadline updated. Existing applications retained.');}catch(err){setDeadlineError(err instanceof Error?err.message:'Unable to update application deadline.');}finally{setJobBusy(false);}};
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

  const aiShortlistedCount = useMemo(() => candidates.filter(
    c => c.status === 'Shortlisted' || c.status === 'Advanced'
  ).length, [candidates]);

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

  const openJobForm=(job:InterviewTemplate|null=null,relaunch=false)=>{
    setImageChanges({});
    setEditingJob(job?{...job, ...(relaunch?{closed:false,historyHidden:false,openPositions:Math.max(1,job.openPositions)}:{})}:null);
    setJobTitle(job?.roleTitle||'');setJobDept(job?.department||'');setJobEmploymentType(job?.employmentType||'');
    setJobWorkMode(job?.workMode||'');setJobLocation(job?.location||'');setJobExperience(job?.experienceRequired||job?.seniority||'');
    setJobSalaryCurrency(job?.salaryCurrency||'USD');setJobSalaryMin(job?.salaryMin?String(job.salaryMin):'');setJobSalaryMax(job?.salaryMax?String(job.salaryMax):'');
    setRequiredSkills(job?.requiredSkills||[]);setPreferredSkills(job?.preferredSkills||[]);
    setRequiredSkillInput('');setPreferredSkillInput('');setCustomQuestionInput('');
    setJobEducation(job?.education||'');setJobDescription(job?.description||'');
    setJobResponsibilities(job?.responsibilities?.join('\n')||'');setJobRequirements(job?.requirements?.join('\n')||'');
    setJobDeadline(relaunch?'':job?.applicationDeadline||'');setJobStart(relaunch?'':job?.postingStartDate||'');
    setInternshipStart(relaunch?'':job?.internshipStartDate||'');setInternshipWeeks(job?.internshipDurationWeeks?String(job.internshipDurationWeeks):'');
    setJobLink(job?.jobLink||'');setCustomQuestions(job?.questions.map(q=>q.prompt)||[]);setJobError('');setJobModalStep(1);setShowNewJobForm(true);
  };
  const changePosting=async(job:InterviewTemplate,patch:Partial<InterviewTemplate>)=>{
    if(jobBusy)return;setJobBusy(true);setJobError('');
    try{await savePosting({...job,...patch});setJobSavedBanner('Posting updated. Existing applications retained.');}
    catch(err){setJobError(err instanceof Error?err.message:'Unable to update posting.');}
    finally{setJobBusy(false);}
  };
  const handleCreateJob = async (e: React.SyntheticEvent,draftOnly=false) => {
    e.preventDefault();
    const cleanTitle = jobTitle.trim();
    if(jobBusy)return;
    setJobError('');
    if (!cleanTitle) {setJobError('Enter a job title.');setJobModalStep(1);return;}
    if(jobStart&&jobDeadline&&jobStart>jobDeadline){setJobError('Closing date must be on or after the posting start date.');setJobModalStep(1);return;}
    const baseTemplate = editingJob;
    const parsedQuestions =
      customQuestions.length > 0
        ? customQuestions.map((prompt, idx) => editingJob?.questions[idx]?.prompt===prompt?editingJob.questions[idx]:({
            id: `q-${Date.now().toString(36)}-${idx}`,
            prompt,
            competency: 'roleAlignment' as const,
            expectedSignals: requiredSkills.slice(0, 3),
            timeLimitSec: 120,
          }))
        : [];
    if(!draftOnly&&!parsedQuestions.length){setJobError('Add at least one interview question.');setJobModalStep(3);return;}

    const newTpl: InterviewTemplate = {
      ...editingJob,
      draft:draftOnly,
      id: editingJob?.id||`role-${crypto.randomUUID()}`,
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
      postingStartDate:jobStart||undefined,
      internshipStartDate:jobEmploymentType==='Internship'?internshipStart||undefined:undefined,
      internshipDurationWeeks:jobEmploymentType==='Internship'&&internshipWeeks?Number(internshipWeeks):undefined,
      jobLink:jobLink.trim()||undefined,
      followUpDepth: baseTemplate?.followUpDepth ?? 'Standard',
      openPositions: editingJob?.openPositions??1,
      questions: parsedQuestions,
    };
    setJobBusy(true);
    let persisted:InterviewTemplate|undefined;
    let remaining={...imageChanges};
    try{
      // New postings with image changes remain private until every upload succeeds.
      const stageImages=(!editingJob||editingJob.draft)&&Object.keys(remaining).length>0;
      persisted=await savePosting({...newTpl,draft:draftOnly||stageImages});
      setEditingJob(persisted);
      if(Object.keys(remaining).length){
        if(!token||import.meta.env.VITE_APPROVED_PREVIEW==='true')throw new Error('Image uploads require the connected backend.');
        for(const [slot,file] of Object.entries(remaining)){
          const result:{images:JobImage[]}=file?await uploadJobImage(token,persisted.id,Number(slot),file):await deleteJobImage(token,persisted.id,Number(slot));
          persisted={...persisted,images:result.images};setEditingJob(persisted);
          delete remaining[Number(slot)];setImageChanges({...remaining});
        }
        await refreshFromBackend();
      }
      if(!draftOnly&&persisted.draft){persisted=await savePosting({...persisted,draft:false});setEditingJob(persisted);}
    }catch(err){
      if(persisted){setEditingJob(persisted);setImageChanges(remaining);setJobModalStep(Object.keys(remaining).length?2:3);await refreshFromBackend();}
      setJobError((persisted?(persisted.draft?'Draft saved; not published. ':'Job details saved. ')+'Retry the remaining changes. ':'')+(err instanceof Error?err.message:'Unable to save job.'));
      return;
    }finally{setJobBusy(false);}
    setImageChanges({});
    setJobListView(draftOnly?'draft':jobPostingState(newTpl)==='active'?'active':jobPostingState(newTpl)==='scheduled'?'scheduled':newTpl.historyHidden?'hidden':'history');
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
    setJobSavedBanner(draftOnly?`Draft saved: "${newTpl.roleTitle}".`:`Saved "${newTpl.roleTitle}".`);
    setTimeout(() => setJobSavedBanner(null), 3500);
  };

  const handleLogout = async () => {
    await logout();
    navigate('/', { replace: true });
  };

  if (isAuthLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f8f2f0] text-sm font-medium text-[#514042]">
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
    <div className="workspace-sidebar flex h-full flex-col justify-between px-4 py-6">
      <div className="space-y-6">
        <div className="workspace-drawer-title lg:hidden">
          <span>Navigation</span>
          <button type="button" onClick={() => setMobileMenuOpen(false)} aria-label="Close sidebar"><X size={20} aria-hidden="true" /></button>
        </div>
        <nav aria-label="Company dashboard navigation" className="workspace-nav space-y-1">
          <div className="workspace-company-identity" title={companyLabel}><CompanyLogo fallback={companyLabel.charAt(0).toUpperCase()}/><div><strong>{companyLabel}</strong><small>Hiring team</small></div></div>
          <p className="workspace-nav-label">Recruitment workspace</p>
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={active ? "page" : undefined}
                aria-label={item.label} title={item.label}
                onClick={() => {
                  setProfileId(null);
                  if(item.id==='candidates'){setRoleApplicants(false);setDirectoryRole('all');}
                  setActiveTab(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#eee5e2] text-[#281a1c] font-semibold'
                    : 'text-[#514042] hover:bg-[#f8f2f0] hover:text-[#281a1c]'
                }`}
              >
                <span className="workspace-nav-icon" aria-hidden="true"><Icon className="h-[18px] w-[18px] shrink-0" /></span>
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>
      <WorkspaceSidebarControls {...appearance} supportActive={activeTab==='support'} onSupport={()=>{setActiveTab('support');setMobileMenuOpen(false);}}/>
    </div>
  );

  return (
    <div className="workspace-shell min-h-screen flex flex-col text-[#281a1c]" data-theme={appearance.dark ? "dark" : "light"} data-sidebar={appearance.collapsed ? "collapsed" : "expanded"}>
        <header className="workspace-topbar workspace-global-header sticky top-0 z-40">
          <div className="workspace-header-brand">
            <WorkspaceMenuToggle {...appearance} mobileOpen={mobileMenuOpen} onOpenMobile={() => setMobileMenuOpen(true)} />
            <button type="button" className="workspace-brand" onClick={()=>setActiveTab('dashboard')} aria-label="Define.ai Dashboard"><DefineLogo size="sm" /></button>
          </div>
          <div className="workspace-header-search" hidden={activeTab==='candidates'}>
            <div className="relative flex-1 min-w-0">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#705b5d]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search jobs, candidates..."
                aria-label="Search jobs and candidates"
                className="w-full rounded-full border border-[#c5a09b]/35 bg-[#f8f2f0] py-2 pl-10 pr-4 text-sm text-[#281a1c] placeholder:text-[#705b5d]/80 focus:border-[#aa2630] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="workspace-header-actions">
            <button
              type="button"
              onClick={() => setActiveTab('notifications')}
              aria-label="Notifications"
              className="workspace-notification relative rounded-full border border-[#c5a09b]/30 bg-white p-2 text-[#514042] hover:bg-[#f8f2f0] cursor-pointer"
            >
              <Bell className="h-4 w-4" aria-hidden="true" />
              {aiShortlistedCount > 0 && (
                <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[#aa2630]" />
              )}
            </button>

            <AccountMenu name={displayName} previewToken={token} onDashboard={()=>setActiveTab("dashboard")} onProfile={()=>setActiveTab("profile")} onSettings={()=>setActiveTab("settings")} onLogout={()=>void handleLogout()}>
              <CompanyLogo fallback={avatarInitial} />
              <div className="hidden sm:block text-left leading-tight">
                <p className="text-xs font-semibold text-[#281a1c]">{displayName}</p>
                <p className="text-[10px] text-[#705b5d]">{companyLabel}</p>
              </div>
            </AccountMenu>
          </div>
        </header>
      <div className="workspace-body flex flex-1 min-w-0">
      {/* Desktop Sidebar */}
      <aside id="workspace-desktop-sidebar" className="workspace-sidebar-frame hidden lg:block w-60 shrink-0">
        <div className="workspace-sidebar-sticky">{renderSidebarContent()}</div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileMenuOpen && (
        <div className="workspace-mobile-drawer fixed z-50 flex lg:hidden">
          <div
            className="absolute inset-0 bg-black/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="workspace-sidebar-frame relative z-10 w-64 max-w-[85vw]">
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">


        {/* Workspace Content */}
        <main className="workspace-content flex-1 px-4 py-7 sm:px-8 lg:px-10 max-w-[1440px] w-full mx-auto space-y-6" data-workspace-section={activeTab}>
          {activeTab === 'dashboard' && user?.authProvider === 'google' && !user.hasPassword && <section className="profile-section"><h2>Add a password to your account</h2><p>Keep Google sign-in and optionally use your email and password.</p><button type="button" className="hero-cta hero-cta-primary" onClick={()=>{setSettingsSection('security');setActiveTab('settings');}}>Create password</button></section>}
          {jobSavedBanner && (
            <div className="flex items-center gap-2 rounded-2xl border border-[#c5a09b]/40 bg-white px-4 py-3 text-sm font-medium text-[#281a1c] shadow-xs">
              <CheckCircle2 className="h-4 w-4 text-[#aa2630]" aria-hidden="true" />
              <span>{jobSavedBanner}</span>
            </div>
          )}

          {activeTab === 'dashboard' && (
            <div className="space-y-6">
              {/* Page Header */}
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#eee5e2] pb-5">
                <div>
                  <h1 className="font-display text-2xl font-bold tracking-tight text-[#281a1c]">
                    Dashboard
                  </h1>
                  <p className="mt-0.5 text-sm text-[#705b5d]">
                    Overview of your hiring pipeline
                  </p>
                </div>
                <GradientButton
                  variant="primary"
                  size="sm"
                  onClick={() => openJobForm()}
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Post a Job
                </GradientButton>
              </div>

              <WorkspaceOverview
                featured={[
                  { id:'jobs', title:'Open roles', metric:requisitions.filter(role => role.openPositions > 0).length, detail:'Review active requisitions and their applications.', overview: `${requisitions.reduce((total, role) => total + role.openPositions, 0)} open positions across requisitions`, action:'View jobs', image:overviewIllustration, onOpen:() => setActiveTab('jobs') },
                  { id:'candidates', title:'New applications', metric:candidates.filter(candidate => candidate.status === 'New').length, detail:'Applications awaiting a first review.', overview: `${candidates.length} total candidate applications`, action:'Review applications', onOpen:() => setActiveTab('candidates') },
                  { id:'shortlisted', title:'Shortlisted or advanced', metric:aiShortlistedCount, detail:'Candidates who have moved forward.', overview: candidates.length ? `${Math.round(aiShortlistedCount / candidates.length * 100)}% of applications` : 'No applications yet', action:'Open pipeline', onOpen:() => setActiveTab('shortlisted') },
                ]}
                destinations={[
                  { id:'interviews', title:'Interviews', detail:candidates.filter(candidate => candidate.interviewSchedule && !candidate.interviewedAt && candidate.status !== 'Rejected').length + ' scheduled', action:'View interviews', icon:<CalendarClock/>, onOpen:() => setActiveTab('interviews') },
                  { id:'reports', title:'Reports', detail:'Competency averages and application stages.', action:'View reports', icon:<BarChart3/>, onOpen:() => setActiveTab('reports') },
                  { id:'insights', title:'Hiring insights', detail:'Application trends and recent activity.', action:'View insights', icon:<BarChart3/>, onOpen:() => setActiveTab('insights') },
                  { id:'profile', title:'Company profile', detail:user?.company || 'Review company information.', action:'Open company profile', icon:<Building2/>, onOpen:() => setActiveTab('profile') },
                  { id:'notifications', title:'Notifications', detail:'Application and interview updates.', action:'View notifications', icon:<Bell/>, onOpen:() => setActiveTab('notifications') },
                  { id:'settings', title:'Settings', detail:'Company, interview, and account preferences.', action:'Open settings', icon:<SettingsIcon/>, onOpen:() => setActiveTab('settings') },
                  { id:'support', title:'Support', detail:'Get help with the hiring workspace.', action:'Open support', icon:<MessageSquareText/>, onOpen:() => setActiveTab('support') },
                ]}
              />
            </div>
          )}

          {activeTab === 'insights' && <section className="space-y-5">
            <header className="workspace-page-heading"><div><h1>Hiring insights</h1><p>Review application trends, scores, and recent activity.</p></div></header>
              <RecruiterDashboardCanvas
                candidates={candidates}
                visibleCandidates={filteredCandidates}
                requisitions={requisitions}
                onReview={id=>openProfile(id,document.activeElement as HTMLElement)}
                onViewAll={() => setActiveTab('candidates')}
              />
          </section>}

          {activeTab === 'jobs' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#eee5e2] pb-5">
                <div>
                  <h1 className="font-display text-2xl font-bold text-[#281a1c]">
                    Jobs &amp; Requisitions
                  </h1>
                  <p className="mt-0.5 text-sm text-[#705b5d]">
                    Manage open roles and review application activity
                  </p>
                </div>
                <GradientButton
                  variant="primary"
                  size="sm"
                  onClick={() => openJobForm()}
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Post a Job
                </GradientButton>
              </div>

              <div className="workspace-pipeline-tabs" aria-label="Job status">
                {([['active','Active jobs'],['scheduled','Scheduled'],['draft','Drafts'],['history','History'],['hidden','Hidden history']] as const).map(([id,label])=><button key={id} type="button" aria-pressed={jobListView===id} onClick={()=>setJobListView(id)}>{label}</button>)}
              </div>
              {!showNewJobForm&&jobError&&<p role="alert" className="profile-error">{jobError}</p>}
              <div className="workspace-role-list">
                {filteredRequisitions.filter(req=>{const job=templates.find(t=>t.id===req.templateId);if(!job)return false;const state=jobPostingState(job);return jobListView==='hidden'?job.historyHidden:!job.historyHidden&&(jobListView==='history'?state==='expired'||state==='closed':state===jobListView);}).map((req) => (
                  <div
                    key={req.templateId}
                    className="workspace-requisition-row workspace-record-row"
                  >
                    <div className="flex items-start justify-between gap-3">
                      {(()=>{const image=templates.find(t=>t.id===req.templateId)?.images?.[0];return image?<JobImageThumb token={token||''} jobId={req.templateId} image={image} className="job-list-thumbnail"/>:null;})()}
                      <div className="flex-1 min-w-0">
                        <h3 className="font-display text-lg font-bold text-[#281a1c]">
                          {req.roleTitle}
                        </h3>
                        <p className="text-xs text-[#705b5d]">
                          {req.department} · {req.seniority} · {req.location}
                        </p>
                      </div>
                      <span className="text-xs font-semibold text-[#166534]">
                        {jobPostingState(templates.find(t=>t.id===req.templateId)!)} · {req.openPositions} positions
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#eee5e2] text-xs">
                      <div>
                        <p className="text-[#705b5d]">Applicants</p>
                        <p className="font-display text-base font-bold text-[#281a1c]">
                          <button className="workspace-number-link" type="button" onClick={()=>{setRoleApplicants(true);setProfileId(null);setDirectoryRole(req.templateId);setActiveTab('candidates')}} aria-label={'View applicants for '+req.roleTitle}>{req.totalCandidates}</button>
                        </p>
                      </div>
                      <div>
                        <p className="text-[#705b5d]">Shortlisted</p>
                        <p className="font-display text-base font-bold text-[#aa2630]">
                          {req.shortlistedCount + req.advancedCount}
                        </p>
                      </div>
                      <div>
                        <p className="text-[#705b5d]">Avg. Score</p>
                        <p className="font-display text-base font-bold text-[#281a1c]">
                          {req.avgScore > 0 ? `${req.avgScore}%` : '—'}
                        </p>
                      </div>
                    </div>
                    {(()=>{const job=templates.find(t=>t.id===req.templateId)!;const state=jobPostingState(job);return <div className="flex flex-wrap items-center gap-2 border-t pt-3">
                      <span className="text-xs mr-auto">{job.postingStartDate?'From '+job.postingStartDate+' · ':''}{job.applicationDeadline?'Closes '+job.applicationDeadline:'No closing date'}</span>
                      <button type="button" className="profile-outline-button" disabled={jobBusy} onClick={()=>openJobForm(job)}>Edit</button>
                      {(state==='active'||state==='scheduled')&&<button type="button" className="profile-outline-button" disabled={jobBusy} onClick={()=>{setDeadlineJob(job);setNewDeadline(job.applicationDeadline||'');setDeadlineError('');}}>Extend</button>}
                      {state==='draft'?null:(state==='active'||state==='scheduled')?<button type="button" className="profile-outline-button" disabled={jobBusy} onClick={()=>void changePosting(job,{closed:true})}>Close posting</button>:<>
                        <button type="button" className="profile-outline-button" disabled={jobBusy} onClick={()=>openJobForm(job,true)}>Relaunch</button>
                        <button type="button" className="profile-outline-button" disabled={jobBusy} onClick={()=>void changePosting(job,{historyHidden:!job.historyHidden})}>{job.historyHidden?'Restore to history':'Remove from history'}</button>
                      </>}
                    </div>})()}
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'candidates' && (
            <section className="candidate-directory space-y-5">
              <header><h1 className="font-display text-2xl font-bold">All candidates</h1>
                <p className="mt-1 text-sm">Select a candidate to review their application, interview and notes.</p>
              </header>
              {roleApplicants&&<button type="button" className="profile-text-button" onClick={()=>{setProfileId(null);setRoleApplicants(false);setActiveTab('jobs');}}>← Back to jobs</button>}
              <div className="candidate-review-layout" data-open={!!profileId} data-full={roleApplicants}>
                <div hidden={roleApplicants&&!!profileId} className="candidate-review-list"><CandidateTable candidates={candidates} templates={templates} roleFilter={directoryRole}
                  onRoleFilterChange={setDirectoryRole} onSelectCandidate={(c,trigger)=>openProfile(c.id,trigger)} /></div>
                <CandidateScorecardDrawer candidate={candidates.find(c=>c.id===profileId)??null} presentation={roleApplicants?'full':'inline'}
                  voiceSettings={voiceSettings} onClose={closeProfile} onUpdateStatus={updateCandidateStatus}
                  onUpdateNotes={updateCandidateNotes} applications={candidates} onSelectApplication={setProfileId} returnFocusRef={profileTrigger}/>
              </div>
            </section>
          )}
          {activeTab === 'shortlisted' && <CandidatePipeline candidates={filteredCandidates} templates={templates}
            onReview={openProfile} onChangeStage={updateCandidateStatus}/>}


          {activeTab === 'interviews' && (
            <div className="space-y-6">
              <div className="border-b border-[#c5a09b]/25 pb-5">
                <h1 className="font-display text-2xl font-bold text-[#281a1c]">
                  AI Interviews &amp; Transcripts
                </h1>
                <p className="mt-1 text-sm text-[#514042]">
                  Inspect rubric evaluations and turn-by-turn interview transcripts
                </p>
              </div>

              {import.meta.env.VITE_APPROVED_PREVIEW==='true'&&token==='preview-recruiter'&&<>
                <nav aria-label="Candidate video call previews" className="call-preview-links">
                  <a href="/preview/device-check/" target="_blank" rel="noopener">Preview camera setup ↗</a>
                  <a href="/preview/live-call/" target="_blank" rel="noopener">Preview active video call ↗</a>
                </nav>
                          </>}
              <InterviewSetupPreview templates={templates} candidates={candidates} onSchedule={scheduleInterview} preview={import.meta.env.VITE_APPROVED_PREVIEW==='true'}/>
              <div className="space-y-4">
                {filteredCandidates.map((c) => {
                  const isOpen = expandedCandidateId === c.id;
                  return (
                    <div
                      key={c.id}
                      className="rounded-2xl border border-[#c5a09b]/30 bg-white p-5 shadow-xs space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <h3 className="font-display text-base font-bold text-[#281a1c]">
                            {c.name} — {c.roleTitle}
                          </h3>
                          <p className="text-xs text-[#705b5d]">
                            {c.interviewedAt ? `Overall: ${c.overallScore}% · Technical ${c.scores.technical}% · Communication ${c.scores.communication}% · Problem Solving ${c.scores.problemSolving}%` : c.interviewSchedule ? `Scheduled · ${new Date(c.interviewSchedule.startsAt).toLocaleString()} · ${c.interviewSchedule.durationMinutes} min` : 'Awaiting interview scheduling'}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedCandidateId(isOpen ? null : c.id)
                          }
                          disabled={!c.transcript.length} className="inline-flex items-center gap-1.5 rounded-md border border-[#c5a09b]/40 bg-[#f8f2f0] px-3.5 py-1.5 text-xs font-semibold text-[#281a1c] hover:bg-[#eee5e2] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          <MessageSquareText className="h-3.5 w-3.5" aria-hidden="true" />
                          {!c.transcript.length ? 'No transcript' : isOpen ? 'Hide transcript' : `View transcript (${c.transcript.length})`}
                        </button>
                      </div>

                      {isOpen && (
                        <div className="space-y-2.5 border-t border-[#eee5e2] pt-3">
                          {c.transcript.length === 0 ? (
                            <p className="text-xs text-[#705b5d]">
                              No interview turns recorded yet.
                            </p>
                          ) : (
                            c.transcript.map((turn) => (
                              <div
                                key={turn.id}
                                className="rounded-xl bg-[#f8f2f0] p-3.5 text-xs space-y-1.5"
                              >
                                <p className="font-semibold text-[#281a1c]">
                                  Q{turn.questionIndex + 1}: {turn.question}
                                </p>
                                <p className="text-[#514042]">{turn.candidateAnswer}</p>
                                <p className="text-[11px] font-medium text-[#705b5d]">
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

          {activeTab==='reports'&&<HiringReports candidates={candidates} templates={templates} onReview={openProfile}/>}

          {activeTab === 'profile' && (
            <ProfileSummary onEdit={section => { setSettingsSection(section); setActiveTab('settings'); }} />
          )}

          {activeTab==='notifications'&&<WorkspaceNotifications records={candidates} recruiter={true} onOpen={r=>openProfile(r.id,null)}/>}
          {activeTab==='support'&&<WorkspaceSupport name={user?.name??''} email={user?.email??''} preview={import.meta.env.VITE_APPROVED_PREVIEW==='true'&&token?.startsWith('preview-')===true}/>}
          {activeTab === 'settings' && (
            <ProfileSettings initialSection={settingsSection} appearance={appearance} notifications={<WorkspaceNotifications records={candidates} recruiter={true} onOpen={r=>openProfile(r.id,null)} embedded/>}>
                <label className="profile-preference-row">
                  <div>
                    <p className="profile-preference-label">
                      Auto-speak interview questions
                    </p>
                    <p className="profile-preference-description">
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
                    className="h-4 w-4 accent-[#aa2630]"
                  />
                </label>

                <label className="profile-preference-row">
                  <div>
                    <p className="profile-preference-label">
                      Speak candidate answers on submit
                    </p>
                    <p className="profile-preference-description">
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
                    className="h-4 w-4 accent-[#aa2630]"
                  />
                </label>
            </ProfileSettings>
          )}
        </main>
      </div>
      </div>

      {activeTab!=='candidates'&&<CandidateScorecardDrawer candidate={candidates.find(c=>c.id===profileId)??null}
        voiceSettings={voiceSettings} onClose={closeProfile} onUpdateStatus={updateCandidateStatus}
        onUpdateNotes={updateCandidateNotes} applications={candidates} onSelectApplication={setProfileId} returnFocusRef={profileTrigger} />}
      {deadlineJob&&<div role="dialog" aria-modal="true" aria-labelledby="deadline-dialog-title" className="fixed inset-0 z-50 flex items-center justify-center p-4" onKeyDown={e=>{if(e.key==='Escape'&&!jobBusy)setDeadlineJob(null);}}>
        <div className="fixed inset-0 bg-black/50" aria-hidden="true" onClick={()=>{if(!jobBusy)setDeadlineJob(null);}}/>
        <section className="relative z-10 w-full max-w-[520px] rounded-xl border shadow-xl" style={{background:'var(--ws-surface,#fff)',color:'var(--ws-text,#222)',borderColor:'var(--ws-border,#ddd)'}}>
          <header className="flex items-start justify-between gap-4 border-b px-5 py-4" style={{borderColor:'var(--ws-border,#ddd)'}}><div><h2 id="deadline-dialog-title" className="text-lg font-bold">Change application deadline</h2><p className="mt-1 text-sm" style={{color:'var(--ws-muted,#666)'}}>{deadlineJob.roleTitle}</p></div><button type="button" aria-label="Close deadline dialog" disabled={jobBusy} onClick={()=>setDeadlineJob(null)}><X size={20}/></button></header>
          <form onSubmit={e=>{e.preventDefault();void saveDeadline();}}><div className="grid gap-4 px-5 py-5"><label className="grid gap-2 text-sm font-medium" htmlFor="new-application-deadline">New end date<DeadlineDatePicker id="new-application-deadline" value={newDeadline} onChange={setNewDeadline} min={deadlineMin} required/></label><p className="rounded-lg border-l-[3px] border-[#aa2630] p-3 text-sm" style={{background:'var(--ws-subtle,#f3f3f3)',color:'var(--ws-muted,#666)'}}>Existing applications will not be affected.</p>{deadlineError&&<p role="alert" className="profile-error">{deadlineError}</p>}</div><footer className="flex flex-wrap justify-end gap-2 border-t px-5 py-4" style={{borderColor:'var(--ws-border,#ddd)'}}><button type="button" className="profile-outline-button" disabled={jobBusy} onClick={()=>setDeadlineJob(null)}>Cancel</button><button type="submit" className="candidate-directory-view" disabled={jobBusy||!newDeadline}>{jobBusy?'Saving…':'Save changes'}</button></footer></form>
        </section></div>}
      {/* Post a Job Modal Box */}
      {showNewJobForm && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="post-job-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div
            className="fixed inset-0 bg-[#281a1c]/40 backdrop-blur-xs"
            onClick={() => {if(!jobBusy)setShowNewJobForm(false);}}
          />
          <div className="relative z-10 flex max-h-[90vh] w-full max-w-2xl flex-col rounded-2xl border border-[#e8dcd7] bg-white shadow-2xl">
            {/* Clean Modal Header */}
            <div className="flex items-start justify-between gap-4 px-6 pt-5 pb-4">
              <div>
                <h2
                  id="post-job-modal-title"
                  className="font-display text-lg font-bold text-[#281a1c]"
                >
                  {editingJob?.draft?'Edit draft':editingJob?'Edit job posting':'Post a New Job'}
                </h2>
                <p className="mt-0.5 text-xs text-[#705b5d]">
                  Add role details, required skills, and screening questions
                </p>
              </div>
              <button
                type="button"
                onClick={() => {if(!jobBusy)setShowNewJobForm(false);}}
                aria-label="Close modal"
                className="rounded-lg p-1.5 text-[#705b5d] hover:bg-[#f8f2f0] hover:text-[#281a1c] cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {/* Clean Underline Tabs */}
            <div className="flex gap-6 border-b border-[#eee5e2] px-6">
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
                        ? 'border-[#aa2630] text-[#281a1c]'
                        : 'border-transparent text-[#705b5d] hover:text-[#281a1c]'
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
                  'overflow-y-auto'
                }`}
              >
                {jobModalStep === 1 && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="modal-job-title"
                          className="block text-xs font-medium text-[#281a1c] mb-1.5"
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
                          className="w-full rounded-lg border border-[#e5d9d4] bg-white px-3.5 py-2 text-sm text-[#281a1c] placeholder:text-[#705b5d]/55 focus:border-[#aa2630] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="modal-job-dept"
                          className="block text-xs font-medium text-[#281a1c] mb-1.5"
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
                          className="w-full rounded-lg border border-[#e5d9d4] bg-white px-3.5 py-2 text-sm text-[#281a1c] placeholder:text-[#705b5d]/55 focus:border-[#aa2630] focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="modal-job-emp-type"
                          className="block text-xs font-medium text-[#281a1c] mb-1.5"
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
                          className="block text-xs font-medium text-[#281a1c] mb-1.5"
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
                          className="block text-xs font-medium text-[#281a1c] mb-1.5"
                        >
                          Location
                        </label>
                        <input
                          id="modal-job-location"
                          type="text"
                          value={jobLocation}
                          onChange={(e) => setJobLocation(e.target.value)}
                          placeholder="e.g. San Francisco, CA"
                          className="w-full rounded-lg border border-[#e5d9d4] bg-white px-3.5 py-2 text-sm text-[#281a1c] placeholder:text-[#705b5d]/55 focus:border-[#aa2630] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="modal-job-experience"
                          className="block text-xs font-medium text-[#281a1c] mb-1.5"
                        >
                          Experience Required
                        </label>
                        <input
                          id="modal-job-experience"
                          type="text"
                          value={jobExperience}
                          onChange={(e) => setJobExperience(e.target.value)}
                          placeholder="3+ years"
                          className="w-full rounded-lg border border-[#e5d9d4] bg-white px-3.5 py-2 text-sm text-[#281a1c] placeholder:text-[#705b5d]/55 focus:border-[#aa2630] focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
                      <div className="sm:col-span-3">
                        <label
                          htmlFor="modal-job-currency"
                          className="block text-xs font-medium text-[#281a1c] mb-1.5"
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
                          className="block text-xs font-medium text-[#281a1c] mb-1.5"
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
                          className="w-full rounded-lg border border-[#e5d9d4] bg-white px-3.5 py-2 text-sm text-[#281a1c] placeholder:text-[#705b5d]/55 focus:border-[#aa2630] focus:outline-none"
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <label
                          htmlFor="modal-job-salary-max"
                          className="block text-xs font-medium text-[#281a1c] mb-1.5"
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
                          className="w-full rounded-lg border border-[#e5d9d4] bg-white px-3.5 py-2 text-sm text-[#281a1c] placeholder:text-[#705b5d]/55 focus:border-[#aa2630] focus:outline-none"
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <label
                          htmlFor="modal-job-deadline"
                          className="block text-xs font-medium text-[#281a1c] mb-1.5"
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
                    <div className="profile-grid">
                      <label>Posting start date<input type="date" value={jobStart} onChange={e=>setJobStart(e.target.value)}/></label>
                      <label>Job information link<input type="url" maxLength={1000} value={jobLink} onChange={e=>setJobLink(e.target.value)} placeholder="https://…"/></label>
                      {jobEmploymentType==='Internship'&&<><label>Internship start date<input type="date" value={internshipStart} onChange={e=>setInternshipStart(e.target.value)}/></label><label>Duration (weeks)<input type="number" min={1} max={260} value={internshipWeeks} onChange={e=>setInternshipWeeks(e.target.value)}/></label></>}
                    </div>
                    <p className="text-xs">Posting dates use UTC. Applications are accepted through the end of the closing date.</p>
                    <JobImageEditor jobId={editingJob?.id} images={editingJob?.images||[]} token={token||''} changes={imageChanges} onChange={setImageChanges} disabled={jobBusy}/>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="modal-job-req-skills"
                          className="block text-xs font-medium text-[#281a1c] mb-1.5"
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
                          className="w-full rounded-lg border border-[#e5d9d4] bg-white px-3.5 py-2 text-sm text-[#281a1c] placeholder:text-[#705b5d]/55 focus:border-[#aa2630] focus:outline-none"
                        />
                        {requiredSkills.length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {requiredSkills.map((skill) => (
                              <span
                                key={skill}
                                className="inline-flex items-center gap-1 rounded-md bg-[#f4eae6] px-2.5 py-0.5 text-xs font-medium text-[#281a1c]"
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
                                  className="text-[#705b5d] hover:text-[#aa2630] cursor-pointer"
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
                          className="block text-xs font-medium text-[#281a1c] mb-1.5"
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
                          className="w-full rounded-lg border border-[#e5d9d4] bg-white px-3.5 py-2 text-sm text-[#281a1c] placeholder:text-[#705b5d]/55 focus:border-[#aa2630] focus:outline-none"
                        />
                        {preferredSkills.length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {preferredSkills.map((skill) => (
                              <span
                                key={skill}
                                className="inline-flex items-center gap-1 rounded-md border border-[#e5d9d4] bg-[#fcf9f7] px-2.5 py-0.5 text-xs font-medium text-[#514042]"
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
                                  className="text-[#705b5d] hover:text-[#aa2630] cursor-pointer"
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
                        className="block text-xs font-medium text-[#281a1c] mb-1.5"
                      >
                        Education
                      </label>
                      <input
                        id="modal-job-education"
                        type="text"
                        value={jobEducation}
                        onChange={(e) => setJobEducation(e.target.value)}
                        placeholder="Bachelor's degree"
                        className="w-full rounded-lg border border-[#e5d9d4] bg-white px-3.5 py-2 text-sm text-[#281a1c] placeholder:text-[#705b5d]/55 focus:border-[#aa2630] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="modal-job-desc"
                        className="block text-xs font-medium text-[#281a1c] mb-1.5"
                      >
                        Job Description
                      </label>
                      <textarea
                        id="modal-job-desc"
                        rows={3}
                        value={jobDescription}
                        onChange={(e) => setJobDescription(e.target.value)}
                        placeholder="Describe the role, team, and impact..."
                        className="w-full rounded-lg border border-[#e5d9d4] bg-white px-3.5 py-2 text-sm text-[#281a1c] placeholder:text-[#705b5d]/55 focus:border-[#aa2630] focus:outline-none"
                      />
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="modal-job-resp"
                          className="block text-xs font-medium text-[#281a1c] mb-1.5"
                        >
                          Responsibilities (one per line)
                        </label>
                        <textarea
                          id="modal-job-resp"
                          rows={3}
                          value={jobResponsibilities}
                          onChange={(e) => setJobResponsibilities(e.target.value)}
                          placeholder="Lead backend architecture&#10;Collaborate with product &amp; design"
                          className="w-full rounded-lg border border-[#e5d9d4] bg-white px-3.5 py-2 text-sm text-[#281a1c] placeholder:text-[#705b5d]/55 focus:border-[#aa2630] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="modal-job-reqs"
                          className="block text-xs font-medium text-[#281a1c] mb-1.5"
                        >
                          Requirements (one per line)
                        </label>
                        <textarea
                          id="modal-job-reqs"
                          rows={3}
                          value={jobRequirements}
                          onChange={(e) => setJobRequirements(e.target.value)}
                          placeholder="3+ years production Go or TypeScript&#10;Strong API design fundamentals"
                          className="w-full rounded-lg border border-[#e5d9d4] bg-white px-3.5 py-2 text-sm text-[#281a1c] placeholder:text-[#705b5d]/55 focus:border-[#aa2630] focus:outline-none"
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
                        className="block text-xs font-medium text-[#281a1c] mb-1"
                      >
                        Interview Question to Ask Candidates
                      </label>
                      <p className="text-xs text-[#705b5d] mb-2.5">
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
                          className="flex-1 rounded-lg border border-[#e5d9d4] bg-white px-3.5 py-2 text-sm text-[#281a1c] placeholder:text-[#705b5d]/55 focus:border-[#aa2630] focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={handleAddQuestion}
                          className="rounded-lg border border-[#e5d9d4] bg-[#fcf9f7] px-4 py-2 text-xs font-semibold text-[#281a1c] hover:border-[#aa2630] hover:text-[#aa2630] cursor-pointer"
                        >
                          Add
                        </button>
                      </div>

                      {customQuestions.length > 0 ? (
                        <ul className="mt-3 space-y-2">
                          {customQuestions.map((q, idx) => (
                            <li
                              key={`${q}-${idx}`}
                              className="flex items-center justify-between gap-3 rounded-lg border border-[#eee5e2] bg-[#fcf9f7] px-3.5 py-2.5 text-xs font-medium text-[#281a1c]"
                            >
                              <span>
                                <span className="font-semibold text-[#aa2630] mr-1.5">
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
                                className="text-[#705b5d] hover:text-[#aa2630] cursor-pointer"
                              >
                                ×
                              </button>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="mt-3 text-xs text-[#705b5d]">
                          Add at least one role-specific interview question before publishing.
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {jobError&&<p className="profile-error px-6" role="alert">{jobError}</p>}
              {/* Footer */}
              <div className="flex items-center justify-between gap-3 border-t border-[#eee5e2] px-6 py-4">
                <div>
                  {jobModalStep > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setJobModalStep((prev) => (prev === 3 ? 2 : 1))
                      }
                      className="rounded-lg border border-[#e5d9d4] bg-white px-3.5 py-2 text-xs font-semibold text-[#514042] hover:bg-[#fcf9f7] cursor-pointer"
                    >
                      Back
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => {if(!jobBusy)setShowNewJobForm(false);}}
                    className="rounded-lg border border-[#e5d9d4] bg-white px-3.5 py-2 text-xs font-semibold text-[#514042] hover:bg-[#fcf9f7] cursor-pointer"
                  >
                    Cancel
                  </button>
                  {(!editingJob||editingJob.draft)&&<button type="button" className="profile-outline-button" disabled={jobBusy} onClick={e=>void handleCreateJob(e,true)}>Save draft</button>}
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
                    <GradientButton type="submit" variant="primary" size="sm" disabled={jobBusy}>
                      {jobBusy?'Saving…':editingJob&&!editingJob.draft?'Save changes':'Publish Job'}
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
