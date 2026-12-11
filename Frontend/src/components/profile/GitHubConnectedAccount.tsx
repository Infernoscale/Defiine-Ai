import {useEffect,useState} from 'react';
import {Github,CheckCircle2} from 'lucide-react';
import {useNavigate,useSearchParams} from 'react-router-dom';
import {useAuth} from '../../context/AuthContext';
import {startGitHubLink,completeGitHubLink} from '../../api/client';
import {DefineLogo} from '../layout/BrandPrimitives';

const key='defineai_github_link_state';
const read=()=>{try{return sessionStorage.getItem(key)||'';}catch{return '';}};
const clear=()=>{try{sessionStorage.removeItem(key);}catch{}};
export function hasPendingGitHubLink(search:string){
 const q=new URLSearchParams(search);
 return Boolean(read()&&(q.has('code')||q.has('error')||q.has('state')));
}

export function GitHubConnectedAccount(){
 const {user,token}=useAuth();
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState('');
 const preview=import.meta.env.VITE_APPROVED_PREVIEW==='true'&&token?.startsWith('preview-');
 const connect=async()=>{
  if(!token||busy||preview)return;
  setBusy(true);setError('');
  try{
   const data=await startGitHubLink(token);
   if(!data.configured||!data.authUrl)throw new Error('GitHub sign-in is not configured.');
   const url=new URL(data.authUrl);
   if(url.origin!=='https://github.com'||url.pathname!=='/login/oauth/authorize')throw new Error('Unexpected GitHub authorization URL.');
   const state=url.searchParams.get('state');
   if(!state)throw new Error('Unable to initialize the secure connection.');
   sessionStorage.setItem(key,state);
   window.location.assign(url.href);
  }catch(err){clear();setError(err instanceof Error?err.message:'Unable to connect GitHub.');setBusy(false);}
 };
 return <section className="profile-settings-group">
  <header><h2>Connected accounts</h2><p>Use a connected GitHub account to sign in to your existing workspace.</p></header>
  <div className="profile-security-row"><div className="security-method"><Github size={22} aria-hidden="true"/><div><strong>GitHub</strong><p>{user?.githubConnected?'Connected':'Connect a GitHub account with your verified account email.'}</p></div></div>
   {user?.githubConnected?<span className="security-method" role="status"><CheckCircle2 size={17}/> Connected</span>:<button type="button" className="profile-outline-button" disabled={!token||busy||Boolean(preview)} onClick={()=>void connect()}>{busy?'Connecting…':'Connect GitHub'}</button>}
  </div>
  {preview&&<p>Account linking requires the live backend.</p>}
  {error&&<p className="profile-error" role="alert">{error}</p>}
 </section>;
}

const pending=new Map<string,Promise<void>>();
export function GitHubLinkCallback(){
 const {user,token,refreshSession}=useAuth();
 const [params]=useSearchParams();
 const navigate=useNavigate();
 const [error,setError]=useState('');
 const code=params.get('code')||'',state=params.get('state')||'',cancelled=params.has('error');
 const destination=user?(user.role==='recruiter'?'/company':'/candidate')+'?tab=settings&section=security':'/login';
 useEffect(()=>{
  if(cancelled||!code||!state||state!==read()||!token||!user||user.verificationPending){
   setError(cancelled?'GitHub connection was cancelled.':'The connection could not be verified. Start again from Settings.');
   return;
  }
  let active=true;
  let promise=pending.get(state);
  if(!promise){
   const accountID=user.id;
   promise=completeGitHubLink(token,code,state).then(async result=>{
    if(!result.linked||result.user.id!==accountID)throw new Error('The connection did not match your account.');
    const refreshed=await refreshSession();
    if(!refreshed||refreshed.id!==accountID||!refreshed.githubConnected)throw new Error('Unable to refresh the connected account.');
   });
   pending.set(state,promise);
  }
  promise.then(()=>{if(active){pending.delete(state);clear();navigate(destination,{replace:true});}}).catch(err=>{if(active){pending.delete(state);setError(err instanceof Error?err.message:'Unable to connect GitHub.');}});
  return()=>{active=false;};
 },[code,state,cancelled,token,user?.id,user?.verificationPending,refreshSession,navigate,destination]);
 return <div className="profile-setup-shell first-login-setup"><header className="site-header"><nav className="profile-setup-nav"><DefineLogo/></nav></header><main className="profile-setup-main"><div className="profile-section"><h1>Connecting GitHub</h1>{error?<><p role="alert">{error}</p><button type="button" className="profile-outline-button" onClick={()=>{clear();navigate(destination,{replace:true});}}>Return to account</button></>:<p role="status">Verifying the connection to your existing account…</p>}</div></main></div>;
}
