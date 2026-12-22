import { useState } from 'react';
import { Link } from 'react-router-dom';
import { editorialAssets } from '../../assets/editorialAssets';
import './workspace-preview-section.css';
import {
  Briefcase,
  CalendarClock,
  Menu, Moon, Pencil, Sun, X,
  Search,
  Users,
} from 'lucide-react';
import { DefineLogo, SectionContainer, StatusPill, type StatusLabel } from '../layout/BrandPrimitives';

type WorkspaceTab = 'Applicants' | 'Jobs' | 'Interviews';

const WORKSPACE_ROWS: Record<
  WorkspaceTab,
  {
    heading: string;
    subtitle: string;
    columnLabel: string;
    rows: { initials: string; primary: string; secondary: string; status: StatusLabel }[];
  }
> = {
  Applicants: {
    heading: 'Candidate Pipelines',
    subtitle: 'Review skills and experience, and manage every candidate stage.',
    columnLabel: 'CANDIDATE',
    rows: [
      {
        initials: 'AM',
        primary: 'Ananya Mehta',
        secondary: 'Frontend engineer',
        status: 'Shortlisted',
      },
      {
        initials: 'AS',
        primary: 'Aarav Shah',
        secondary: 'Frontend engineer',
        status: 'New',
      },
      {
        initials: 'NR',
        primary: 'Neha Rao',
        secondary: 'Product designer',
        status: 'AI Interviewed',
      },
    ],
  },
  Jobs: {
    heading: 'Jobs & Requisitions',
    subtitle: 'Create and manage every position your team is hiring for.',
    columnLabel: 'POSITION',
    rows: [
      {
        initials: 'FE',
        primary: 'Frontend engineer',
        secondary: 'Engineering',
        status: 'Open',
      },
      {
        initials: 'PD',
        primary: 'Product designer',
        secondary: 'Design',
        status: 'Open',
      },
      {
        initials: 'BE',
        primary: 'Backend developer',
        secondary: 'Engineering',
        status: 'Draft',
      },
    ],
  },
  Interviews: {
    heading: 'Interviews',
    subtitle: 'Plan interviews and follow up on completed assessments.',
    columnLabel: 'CANDIDATE',
    rows: [
      {
        initials: 'AM',
        primary: 'Ananya Mehta',
        secondary: 'Frontend engineer',
        status: 'Scheduled',
      },
      {
        initials: 'NR',
        primary: 'Neha Rao',
        secondary: 'Product designer',
        status: 'Scheduled',
      },
      {
        initials: 'AS',
        primary: 'Aarav Shah',
        secondary: 'Frontend engineer',
        status: 'Pending',
      },
    ],
  },
};

const art = { Applicants:editorialAssets.aboutCandidateTracking, Jobs:editorialAssets.aboutJobManagement, Interviews:editorialAssets.aboutInterviewManagement };
const tabs = [{id:'Applicants',label:'Candidate Pipelines',icon:Users},{id:'Jobs',label:'Jobs',icon:Briefcase},{id:'Interviews',label:'Interviews',icon:CalendarClock}] as const;
type SampleRow = (typeof WORKSPACE_ROWS)['Applicants']['rows'][number];
const demoFile = import.meta.env.VITE_APPROVED_PREVIEW === 'true' && new URLSearchParams(window.location.search).get('role')==='public';
export function WorkspacePreviewSection() {
  const [activeTab,setActiveTab]=useState<WorkspaceTab>('Applicants');
  const [dark,setDark]=useState(false);
  const [collapsed,setCollapsed]=useState(false);
  const [query,setQuery]=useState('');
  const [detail,setDetail]=useState<{row:SampleRow;mode:'profile'|'review'|'job'|'interview'}|null>(null);
  const [stages,setStages]=useState<Record<string,StatusLabel>>({});
  const [decision,setDecision]=useState<StatusLabel>('New');
  const [jobEdits,setJobEdits]=useState<Record<string,string>>({});
  const [jobTitle,setJobTitle]=useState('');
  const current=WORKSPACE_ROWS[activeTab];
  const rows=current.rows.filter(row=>[jobEdits[row.primary]||row.primary,row.secondary,stages[row.primary]||row.status].some(v=>v.toLowerCase().includes(query.toLowerCase())));
  const changeTab=(tab:WorkspaceTab)=>{setActiveTab(tab);setQuery('');setDetail(null);};
  const openDetail=(row:SampleRow,mode:'profile'|'review'|'job'|'interview')=>{setDetail({row,mode});setDecision(stages[row.primary]||row.status);setJobTitle(jobEdits[row.primary]||row.primary);};
  return <SectionContainer id="workspace-preview" className="py-16 sm:py-24">
    <div className="grid gap-6 lg:grid-cols-12 lg:items-end">
      <div className="lg:col-span-7 space-y-2.5"><p className="text-sm font-medium text-[#705b5d]">Intelligence in practice</p><h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl lg:text-[2.75rem]">One connected workspace.</h2></div>
      <div className="lg:col-span-5"><p className="text-base leading-relaxed">Explore this interactive sample of your recruitment workflow. Switch between candidates, jobs and interviews.</p></div>
    </div>
    <div className="public-workspace-caption"><span>Inside the hiring workspace</span><span>Sample data</span></div>
    <div className="public-workspace-frame" data-theme={dark?'dark':'light'} data-collapsed={collapsed}>
      <header className="public-workspace-topbar">
        <button className="public-workspace-menu" type="button" onClick={()=>setCollapsed(v=>!v)} aria-label={collapsed?'Expand sample sidebar':'Collapse sample sidebar'} aria-expanded={!collapsed}><Menu size={20}/></button>
        <DefineLogo size="sm"/>
        <label className="public-workspace-search"><Search size={16}/><input aria-label="Search sample workspace" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search jobs, candidates..."/></label>
        <button type="button" className="public-workspace-theme" aria-label={dark?'Sample light mode':'Sample dark mode'} onClick={()=>setDark(v=>!v)}>{dark?<Sun size={19}/>:<Moon size={19}/>}</button>
        <span className="public-workspace-user">D</span>
      </header>
      <div className="public-workspace-body">
        <nav className="public-workspace-nav" aria-label="Sample recruitment workspace">
          <div className="public-workspace-org"><span>D</span><div><strong>Define.ai Talent</strong><small>Hiring team</small></div></div>
          {tabs.map(({id,label,icon:Icon})=><button type="button" key={id} aria-label={label} aria-current={activeTab===id?'page':undefined} onClick={()=>changeTab(id)}><span><Icon size={18}/></span><b>{label}</b></button>)}
        </nav>
        <div className="public-workspace-content">
          <div className="public-workspace-banner"><div><h3>{current.heading}</h3><p>{current.subtitle}</p></div><img src={art[activeTab]} alt=""/></div>
          {activeTab==='Applicants'&&<div className="public-workspace-tabline"><span>All applicants <small>{rows.length}</small></span></div>}
          <div className="public-workspace-rows">
           {rows.length?rows.map(row=><article key={activeTab+row.primary} className="public-workspace-row">
            <div className="public-workspace-identity"><span className="public-workspace-avatar">{row.initials}</span><div><strong>{activeTab==='Jobs'?jobEdits[row.primary]||row.primary:row.primary}</strong><p>{row.secondary}</p><span className="public-workspace-status"><StatusPill status={stages[row.primary]||row.status}/></span></div></div>
            <div className="public-workspace-actions">{activeTab==='Applicants'?<><button type="button" className="public-workspace-primary" onClick={()=>openDetail(row,'profile')}>View profile</button><button type="button" onClick={()=>openDetail(row,'review')}>Review</button></>:activeTab==='Jobs'?<><button type="button" className="public-workspace-icon-btn" aria-label={'Edit posting for '+row.primary} title="Edit posting" onClick={()=>openDetail(row,'job')}><Pencil size={15} aria-hidden="true"/></button><button type="button" className="public-workspace-icon-btn" aria-label={'View applicants for '+row.primary} title="View applicants" onClick={()=>{changeTab('Applicants');setQuery(row.primary);}}><Users size={15} aria-hidden="true"/></button></>:<button type="button" onClick={()=>openDetail(row,'interview')}>View details</button>}</div>
           </article>):<p className="public-workspace-empty">No matching records.</p>}
          </div>
          {detail&&<section className="public-workspace-detail" aria-label="Sample record details"><header><h4>{detail.mode==='profile'?'Candidate profile':detail.mode==='review'?'Candidate review':detail.mode==='job'?'Job posting':'Interview details'}</h4><button type="button" aria-label="Close sample details" onClick={()=>setDetail(null)}><X size={18}/></button></header><strong>{detail.row.primary}</strong><p>{detail.row.secondary}</p>{detail.mode==='review'?<div className="public-workspace-decision"><label>Application status<select value={decision} onChange={e=>setDecision(e.target.value as StatusLabel)}>{['New','Screening passed','AI Interviewed','Shortlisted','Advanced','Hired','Rejected'].map(stage=><option key={stage}>{stage}</option>)}</select></label><button className="public-workspace-primary" onClick={()=>{setStages(v=>({...v,[detail.row.primary]:decision}));setDetail(null);}}>Update status</button></div>:detail.mode==='profile'?<p>Sample candidate profile · {detail.row.secondary}</p>:detail.mode==='job'?<form className="public-workspace-decision" onSubmit={e=>{e.preventDefault();if(jobTitle.trim()){setJobEdits(v=>({...v,[detail.row.primary]:jobTitle.trim()}));setDetail(null);}}}><label>Job title<input value={jobTitle} onChange={e=>setJobTitle(e.target.value)} required/></label><button type="submit" className="public-workspace-primary">Save changes</button></form>:<p>Sample record · {detail.row.status}</p>}</section>}
        </div>
      </div>
    </div>
    <div className="public-workspace-explore">{demoFile?<button type="button" className="hero-cta hero-cta-primary" onClick={()=>{const u=new URL(window.location.href);u.searchParams.set('role','recruiter');u.searchParams.delete('tab');window.location.assign(u.href);}}>Open dashboard preview</button>:<Link to="/how-it-works" className="hero-cta hero-cta-primary">Explore your workspace</Link>}</div>
  </SectionContainer>;
}
