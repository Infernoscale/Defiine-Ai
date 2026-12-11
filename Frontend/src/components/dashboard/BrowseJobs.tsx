import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Bookmark, MapPin, Building2 } from 'lucide-react';
import {fetchJobActivity,updateJobActivity,type JobActivity} from '../../api/client';
import type { InterviewTemplate } from '../../types/domain';
import {jobPostingState,safeJobLink} from '../../utils/jobPosting';
import './browse-jobs.css';
import {JobCompanyDetails} from './JobCompanyDetails';
import {JobImageThumb,JobImageGallery} from './JobImages';

type Props={jobs:InterviewTemplate[];allJobs:InterviewTemplate[];token:string;userId:string;hasApplied:(id:string)=>boolean;onApply:(job:InterviewTemplate)=>void;formatSalary:(job:InterviewTemplate)=>string|null};
const empty=():JobActivity=>({saved:[],recent:[]});
export function BrowseJobs({jobs,allJobs,token,userId,hasApplied,onApply,formatSalary}:Props){
 const [view,setView]=useState<'open'|'saved'|'recent'>('open');
 const [mode,setMode]=useState('all');
 const [activity,setActivity]=useState<JobActivity>(empty);
 const [selected,setSelected]=useState('');
 const [width,setWidth]=useState(38);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState('');
 const [loaded,setLoaded]=useState(false);
 const [retry,setRetry]=useState(0);
 const split=useRef<HTMLDivElement>(null);
 const session=useRef(token);session.current=token;
 const preview=import.meta.env.VITE_APPROVED_PREVIEW==='true'&&token.startsWith('preview-');
 const key='defineai_preview_job_activity:'+userId;
 useEffect(()=>{
  setLoaded(false);setActivity(empty());setSelected('');setError('');setBusy(false);
  if(!token)return;
  if(preview){try{const raw=sessionStorage.getItem(key);if(raw)setActivity(JSON.parse(raw));}catch{}setLoaded(true);return;}
  const controller=new AbortController();
  fetchJobActivity(token,controller.signal).then(data=>{if(!controller.signal.aborted){setActivity(data);setLoaded(true);}}).catch(err=>{if(!controller.signal.aborted)setError(err instanceof Error?err.message:'Unable to retrieve saved jobs.');});
  return()=>controller.abort();
 },[token,preview,key,retry]);
 const change=async(id:string,patch:{saved?:boolean;viewed?:boolean})=>{
  if(!loaded||busy)return;
  setBusy(true);setError('');
  const account=token;
  try{
   if(preview){
    const next={saved:patch.saved===undefined?activity.saved:patch.saved?[id,...activity.saved.filter(x=>x!==id)].slice(0,100):activity.saved.filter(x=>x!==id),recent:patch.viewed?[id,...activity.recent.filter(x=>x!==id)].slice(0,30):activity.recent};
    sessionStorage.setItem(key,JSON.stringify(next));setActivity(next);
   }else{
    const next=await updateJobActivity(token,id,patch);if(session.current===account)setActivity(next);
   }
  }catch(err){if(session.current===account)setError(err instanceof Error?err.message:'Unable to update activity.');}
  finally{if(session.current===account)setBusy(false);}
 };
 const pool=view==='open'?jobs:(view==='saved'?activity.saved:activity.recent).flatMap(id=>allJobs.filter(j=>j.id===id));
 const visible=pool.filter(j=>mode==='all'||j.workMode===mode);
 const job=visible.find(j=>j.id===selected)||visible[0];
 const select=(j:InterviewTemplate)=>{setSelected(j.id);if(!busy)void change(j.id,{viewed:true});};
 const save=(j:InterviewTemplate)=>void change(j.id,{saved:!activity.saved.includes(j.id)});
 const setDivider=(x:number)=>{const rect=split.current?.getBoundingClientRect();if(rect?.width)setWidth(Math.max(26,Math.min(62,(x-rect.left)/rect.width*100)));};
 return <section className="browse-jobs">
  <header className="workspace-page-heading"><div><h1>Browse jobs</h1><p>Explore opportunities and review the details before you apply.</p></div></header>
  <div className="browse-jobs-tools"><nav className="workspace-pipeline-tabs" aria-label="Job collection">
    {([['open','Open jobs'],['saved','Saved jobs'],['recent','Recently viewed']] as const).map(([id,label])=><button type="button" key={id} aria-pressed={view===id} onClick={()=>setView(id)}>{label}{id==='saved'&&<span> ({activity.saved.length})</span>}</button>)}
  </nav><label>Work mode <select value={mode} onChange={e=>setMode(e.target.value)}><option value="all">All locations</option>{['Remote','Hybrid','On-site'].map(m=><option key={m}>{m}</option>)}</select></label></div>
  {error&&<p role="alert" className="profile-error">{error} {!loaded&&<button type="button" className="profile-text-button" onClick={()=>setRetry(v=>v+1)}>Retry</button>}</p>}
  <div ref={split} className="browse-jobs-split" style={{'--job-list-width':width+'%'} as CSSProperties}>
   <div className="browse-jobs-list"><header><strong>{visible.length} {visible.length===1?'job':'jobs'}</strong><small>{view==='open'?'Open opportunities':view==='saved'?'Your saved roles':'Recently opened roles'}</small></header>
    {visible.length===0&&<p className="browse-jobs-empty">No jobs in this view.</p>}
    {visible.map(j=><article key={j.id} className="browse-job-entry" data-selected={job?.id===j.id}>
      <button className="browse-job-select" type="button" onClick={()=>select(j)} aria-pressed={job?.id===j.id}>{j.images?.[0]&&<JobImageThumb token={token} jobId={j.id} image={j.images[0]} className="job-browse-thumbnail"/>}<strong>{j.roleTitle}</strong><span>{j.department} · {j.employmentType||j.seniority}</span><small><MapPin size={13}/>{j.location}{j.workMode?' · '+j.workMode:''}</small>{formatSalary(j)&&<span>{formatSalary(j)}</span>}<small>{hasApplied(j.id)?'Applied':jobPostingState(j)==='active'?'Accepting applications':'Posting '+jobPostingState(j)}</small></button>
      <button type="button" className="browse-bookmark" aria-label={(activity.saved.includes(j.id)?'Unsave ':'Save ')+j.roleTitle} aria-pressed={activity.saved.includes(j.id)} disabled={!loaded||busy} onClick={()=>save(j)}><Bookmark size={19} fill={activity.saved.includes(j.id)?'currentColor':'none'}/></button>
    </article>)}
   </div>
   <div role="separator" aria-label="Resize job list" aria-orientation="vertical" aria-valuenow={Math.round(width)} aria-valuemin={26} aria-valuemax={62} tabIndex={0} className="browse-jobs-divider" onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);setDivider(e.clientX);}} onPointerMove={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId))setDivider(e.clientX);}} onKeyDown={e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();setWidth(v=>Math.max(26,Math.min(62,v+(e.key==='ArrowRight'?2:-2))));}}}><i/></div>
   <div className="browse-job-detail">
   {job?<><header className="browse-detail-header"><JobCompanyDetails key={job.id} job={job} token={token} preview={preview}/><div className="browse-detail-employer"><Building2 size={16}/><span>{job.department}</span></div><h2>{job.roleTitle}</h2><p>{job.location} · {job.workMode||job.employmentType||job.seniority}</p><div className="browse-detail-actions"><button className="hero-cta hero-cta-primary" type="button" disabled={hasApplied(job.id)||jobPostingState(job)!=='active'} onClick={()=>onApply(job)}>{hasApplied(job.id)?'Applied':jobPostingState(job)==='active'?'Apply Now':'Applications closed'}</button><button type="button" className="profile-outline-button" disabled={!loaded||busy} onClick={()=>save(job)}><Bookmark size={16}/> {activity.saved.includes(job.id)?'Saved':'Save job'}</button></div></header>
    {Boolean(job.images?.length)&&<JobImageGallery key={job.id} token={token} jobId={job.id} images={job.images||[]}/>}
    <dl className="browse-detail-facts">{[['Employment',job.employmentType],['Experience',job.experienceRequired||job.seniority],['Salary',formatSalary(job)],['Closing date',job.applicationDeadline||'Open until filled'],['Internship start',job.internshipStartDate],['Duration',job.internshipDurationWeeks?job.internshipDurationWeeks+' weeks':'']].filter(([,v])=>v).map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
    <section><h3>About the role</h3><p>{job.description||'No description provided.'}</p></section>
    {[['Responsibilities',job.responsibilities],['Requirements',job.requirements],['Required skills',job.requiredSkills],['Preferred skills',job.preferredSkills]].map(([label,items])=>Array.isArray(items)&&items.length>0&&<section key={String(label)}><h3>{label}</h3><ul>{items.map((item,i)=><li key={i}>{item}</li>)}</ul></section>)}
    {job.education&&<section><h3>Education</h3><p>{job.education}</p></section>}
    {safeJobLink(job.jobLink)&&<a href={safeJobLink(job.jobLink)} target="_blank" rel="noopener noreferrer">Job information ↗</a>}
   </>:<p className="browse-jobs-empty">Select a job to see its details.</p>}
   </div>
  </div>
 </section>;
}
