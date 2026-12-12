import { useState } from 'react';
import { ArrowLeft, ChevronRight, Pencil } from 'lucide-react';
import { useProfile } from '../../context/ProfileContext';
import { useAuth } from '../../context/AuthContext';
import type { InterviewTemplate } from '../../types/domain';
import type { SettingsSection } from '../profile/AccountProfileEditor';
import { jobPostingState } from '../../utils/jobPosting';
import { defaultCover,useProfileImage } from '../profile/ProfileCover';
import { CareerExperience,CareerCertifications } from '../profile/CareerSections';
import { ProfileLinksList } from '../profile/ProfileLinks';
import {JobCompanyLogo,JobCompanyPanel,useJobCompany} from './JobCompanyDetails';
import './browse-jobs.css';
export function ApplicationReview({job,name,email,busy,error,onBack,onEdit,onSubmit}:{job:InterviewTemplate;name:string;email:string;busy:boolean;error:string;onBack:()=>void;onEdit:(section:SettingsSection)=>void;onSubmit:()=>void}){
 const {profile,loading,error:profileError,preview}=useProfile();const {token}=useAuth();const c=profile?.candidate;
 const cover=useProfileImage('cover',defaultCover(false));const photo=useProfileImage('photo');const company=useJobCompany(job.id,token||'',preview);
 const [tab,setTab]=useState<'overview'|'experience'|'education'|'certifications'>('overview');const [companyView,setCompanyView]=useState(false);
 const sections={overview:'basic',experience:'experience',education:'education',certifications:'certifications'} as const;
 const education=<div className="application-review-rows">{[['School',c?.school],['Higher secondary',c?.higherSecondarySchool],['College',c?.college],['Degree',c?.degree]].filter(([,v])=>v).map(([label,value])=><div key={label}><h3>{label}</h3><p>{value}</p></div>)}</div>;
 const initials=name.trim().split(/\s+/).slice(0,2).map(n=>n[0]?.toUpperCase()).join('');
 return <section className="application-review"><button type="button" className="profile-text-button application-review-back" onClick={onBack} disabled={busy}><ArrowLeft size={16}/> Back to jobs</button>
 <header className="workspace-page-heading"><div><h1>Review your application</h1><p>Review the profile information before submitting your application.</p></div></header>
 <div className="application-review-card"><header className="application-review-company"><JobCompanyLogo logo={company.logo} name={company.data?.name}/><div><strong>{job.roleTitle}</strong><p>{company.data?.name||'Hiring organization'}</p></div><button className="profile-outline-button" type="button" onClick={()=>setCompanyView(v=>!v)}>{companyView?'Back to profile':'View company'} <ChevronRight size={16}/></button></header>
 <div className="application-review-content">{companyView?<JobCompanyPanel company={company}/>:loading?<p role="status">Loading profile…</p>:profileError?<p role="alert">{profileError}</p>:<>
 <div className="application-review-identity"><img className="application-review-cover" src={cover} alt=""/><div className="application-review-identity-row"><span className="application-review-avatar">{photo?<img src={photo} alt=""/>:initials}</span><div><h2>{name}</h2><p>{[c?.headline,c?.location].filter(Boolean).join(' · ')||email}</p></div></div></div>
 <nav className="browse-collection-tabs" aria-label="Profile sections">{([['overview','Overview'],['experience','Work experience'],['education','Education'],['certifications','Certifications']] as const).map(([id,label])=><button key={id} type="button" aria-pressed={id===tab} onClick={()=>setTab(id)}>{label}</button>)}</nav>
 <p className="application-review-privacy">This is your own profile preview. Only information allowed by your sharing settings is available to this employer.</p>
 {tab==='overview'&&<><section><h3>About</h3><p>{c?.about||c?.headline||'No description added yet.'}</p></section><section><h3>Work experience</h3><CareerExperience entries={c?.experience}/></section><section><h3>Education</h3>{education}</section><section><h3>Certifications</h3><CareerCertifications entries={c?.certifications}/></section><section><h3>Résumé</h3><p>{profile?.resume?.name||'Not uploaded'}</p><button type="button" className="profile-text-button" disabled={busy} onClick={()=>onEdit('resume')}>Manage résumé</button></section><section><h3>Links &amp; socials</h3><ProfileLinksList links={c?.links} customLinks={c?.customLinks}/><p className="application-review-privacy">{c?.shareCareerProfile&&c.shareLinks?'Shared with authorized hiring teams':'Private'}</p></section></>}
 {tab==='experience'&&<section><h3>Work experience</h3><CareerExperience entries={c?.experience}/></section>}{tab==='education'&&<section><h3>Education</h3>{education}</section>}{tab==='certifications'&&<section><h3>Certifications</h3><CareerCertifications entries={c?.certifications}/></section>}
 </>}{error&&<p role="alert" className="profile-error">{error}</p>}</div>
 <footer className="application-review-footer"><button type="button" className="profile-outline-button" disabled={busy} onClick={()=>onEdit(sections[tab])}><Pencil size={16}/> Edit profile</button><button type="button" className="browse-apply-button" disabled={busy||loading||Boolean(profileError)||jobPostingState(job)!=='active'} onClick={onSubmit}>{busy?'Submitting…':jobPostingState(job)==='active'?'Submit application':'Applications closed'}</button></footer></div>
 </section>;
}
