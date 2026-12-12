import { useEffect,useState } from 'react';
import { fetchRecruiterSharedFile } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import type { CandidateRecord } from '../../types/domain';
import type { SharedCareerProfile } from '../../types/profile';
import { defaultCover } from '../profile/ProfileCover';
import { RecordAvatar } from './RecordAvatar';
export function SharedProfileIdentity({candidate,profile}:{candidate:CandidateRecord;profile?:SharedCareerProfile|null}){
 const {token}=useAuth();const key=token&&profile?.cover?token+':'+candidate.id+':'+profile.cover.updatedAt:'';
 const [image,setImage]=useState<{key:string;url:string}|null>(null);
 useEffect(()=>{if(!key||!token||token.startsWith('preview-'))return;const controller=new AbortController();let url='';fetchRecruiterSharedFile(token,candidate.id,'cover',controller.signal).then(blob=>{if(!controller.signal.aborted){url=URL.createObjectURL(blob);setImage({key,url});}}).catch(()=>{});return()=>{controller.abort();if(url)URL.revokeObjectURL(url);};},[key,token,candidate.id]);
 const cover=image?.key===key?image.url:defaultCover(false);
 return <div className="shared-profile-identity"><img className="shared-profile-cover" src={cover} alt=""/><div className="shared-profile-name"><RecordAvatar name={candidate.name} applicationId={candidate.id}/><div><h2>{candidate.name}</h2><p>{profile?.headline||candidate.roleTitle}</p>{profile?.location&&<p className="career-entry-meta">{profile.location}</p>}</div><span className="candidate-plain-status" data-status={candidate.status}>{candidate.status}</span></div></div>;
}
