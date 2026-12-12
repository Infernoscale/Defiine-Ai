import {FileText} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { fetchRecruiterSharedFile } from '../../api/client';
import type { ProfileFile } from '../../types/profile';
import { formatBytes } from '../../types/profile';

export function SharedCandidateResume({applicationId,file}:{applicationId:string;file:ProfileFile}){
 const {token}=useAuth();
 const [url,setUrl]=useState('');
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState('');
 const active=useRef<AbortController|null>(null);
 const objectURL=useRef('');
 useEffect(()=>()=>{active.current?.abort();if(objectURL.current)URL.revokeObjectURL(objectURL.current);},[token,applicationId,file.updatedAt]);
 const open=async()=>{
   if(!token||busy)return;
   active.current?.abort();const controller=new AbortController();active.current=controller;
   setBusy(true);setError('');
   try{
     const blob=await fetchRecruiterSharedFile(token,applicationId,'resume',controller.signal);
     if(controller.signal.aborted)return;
     if(objectURL.current)URL.revokeObjectURL(objectURL.current);
     objectURL.current=URL.createObjectURL(blob);setUrl(objectURL.current);
   }catch(err){if(!controller.signal.aborted)setError(err instanceof Error?err.message:'Unable to open résumé.');}
   finally{if(!controller.signal.aborted)setBusy(false);}
 };
 return <section className="candidate-shared-resume"><h4><FileText size={18}/> Résumé</h4>
   <div><strong>{file.name}</strong><p className="career-empty">{formatBytes(file.size)} · PDF</p></div>
   <div className="candidate-resume-actions">
     <button className="profile-outline-button" type="button" disabled={busy} onClick={()=>void open()}>{busy?'Opening…':url?'Refresh résumé':'View résumé'}</button>
     {url&&<a href={url} download={file.name} className="profile-outline-button">Download PDF</a>}
   </div>
   {error&&<p role="alert" className="profile-error">{error}</p>}
   {url&&<iframe src={url} title="Shared candidate résumé" sandbox=""/>}
 </section>;
}
