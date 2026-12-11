import {useEffect,useState} from 'react';
import {Building2,ChevronDown,ChevronUp} from 'lucide-react';
import {fetchJobCompany,fetchJobCompanyLogo,type JobCompanyProfile} from '../../api/client';
import type {InterviewTemplate} from '../../types/domain';
import {ProfileLinksList} from '../profile/ProfileLinks';

export function JobCompanyDetails({job,token,preview}:{job:InterviewTemplate;token:string;preview:boolean}){
 const [data,setData]=useState<JobCompanyProfile|null>(null);
 const [logo,setLogo]=useState('');
 const [expanded,setExpanded]=useState(false);
 const [error,setError]=useState('');
 const [loading,setLoading]=useState(false);
 const [retry,setRetry]=useState(0);
 useEffect(()=>{
  setData(null);setLogo('');setError('');setExpanded(false);
  if(!token||preview){setLoading(false);return;}
  const controller=new AbortController();let objectURL='';
  setLoading(true);
  fetchJobCompany(token,job.id,controller.signal).then(async profile=>{
   if(controller.signal.aborted)return;
   setData(profile);setLoading(false);
   if(profile.hasLogo){
    try{
     const blob=await fetchJobCompanyLogo(token,job.id,controller.signal);
     if(!controller.signal.aborted){objectURL=URL.createObjectURL(blob);setLogo(objectURL);}
    }catch{/* Use organization initials when a logo cannot be loaded. */}
   }
  }).catch(err=>{if(!controller.signal.aborted){setLoading(false);setError(err instanceof Error?err.message:'Company profile unavailable.');}});
  return()=>{controller.abort();if(objectURL)URL.revokeObjectURL(objectURL);};
 },[token,job.id,preview,retry]);
 const company=data?.company;
 return <div className="job-company-profile">
   <button type="button" className="job-company-toggle" aria-expanded={expanded} onClick={()=>setExpanded(v=>!v)}>
    <span className="job-company-logo">{logo?<img src={logo} alt=""/>:<Building2 size={23}/>}</span>
    <span><strong>{data?.name||'Hiring organization'}</strong><small>{loading?'Loading company…':'View company profile'}</small></span>
    {expanded?<ChevronUp size={18}/>:<ChevronDown size={18}/>}
   </button>
   {expanded&&<div className="job-company-content">
    {preview?<p>Company information is available for real employer postings.</p>:loading?<p role="status">Loading organization details…</p>:error?<><p role="alert">{error}</p><button type="button" className="profile-outline-button" onClick={()=>setRetry(v=>v+1)}>Try again</button></>:company?<><h3>{data?.name||'Company profile'}</h3>
      <p>{company.description||'No organization description provided.'}</p>
      <dl className="browse-detail-facts">{[['Industry',company.industry],['Team size',company.size],['Location',company.location],['Address',company.address]].filter(([,value])=>value).map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
      <h3>Links &amp; socials</h3><ProfileLinksList company links={{...company.links,website:company.website}} customLinks={company.customLinks}/>
    </>:<p>Company details have not been added.</p>}
   </div>}
 </div>;
}
