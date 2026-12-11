import { useProfile } from '../../context/ProfileContext';
import type { InterviewTemplate } from '../../types/domain';
import type { SettingsSection } from '../profile/AccountProfileEditor';
import { jobPostingState } from '../../utils/jobPosting';
import './browse-jobs.css';
export function ApplicationReview({job,name,email,busy,error,onBack,onEdit,onSubmit}:{job:InterviewTemplate;name:string;email:string;busy:boolean;error:string;onBack:()=>void;onEdit:(section:SettingsSection)=>void;onSubmit:()=>void}){
 const {profile,loading,error:profileError}=useProfile();
 const c=profile?.candidate;
 const rows:{title:string;value:string;section:SettingsSection}[]=[
  {title:'Personal information',value:[name,email,c?.headline,c?.location].filter(Boolean).join(' · '),section:'basic'},
  {title:'Education',value:[c?.degree,c?.college].filter(Boolean).join(' · ')||'Not added',section:'education'},
  {title:'Experience',value:c?.experience?.map(e=>e.title+' at '+e.company).join('; ')||'Not added',section:'experience'},
  {title:'Certifications',value:c?.certifications?.map(e=>e.name).join('; ')||'Not added',section:'certifications'},
  {title:'Résumé',value:profile?.resume?.name||'Not uploaded',section:'resume'},
  {title:'Links & socials',value:c?.shareCareerProfile&&c.shareLinks?'Shared with authorized hiring teams':'Private',section:'links'},
 ];
 return <section className="application-review"><button type="button" className="profile-text-button" onClick={onBack} disabled={busy}>← Back to jobs</button>
 <header className="workspace-page-heading"><div><h1>Review your application</h1><p>{job.roleTitle} · {job.department}</p></div></header>
 <p>Review the information in your current profile. You can make changes in Settings and continue your application without entering the same information again.</p>
 {loading?<p role="status">Loading profile…</p>:profileError?<p role="alert">{profileError}</p>:<div className="application-review-rows">{rows.map(row=><div key={row.section}><div><h3>{row.title}</h3><p>{row.value}</p></div><button type="button" className="profile-outline-button" disabled={busy} onClick={()=>onEdit(row.section)}>Edit</button></div>)}</div>}
 <p className="application-review-privacy">Your application uses your account identity. Your profile and document sharing permissions remain in effect.</p>
 {error&&<p role="alert" className="profile-error">{error}</p>}
 <button type="button" className="hero-cta hero-cta-primary" disabled={busy||loading||Boolean(profileError)||jobPostingState(job)!=='active'} onClick={onSubmit}>{busy?'Submitting…':jobPostingState(job)==='active'?'Submit application':'Applications closed'}</button>
 </section>;
}
