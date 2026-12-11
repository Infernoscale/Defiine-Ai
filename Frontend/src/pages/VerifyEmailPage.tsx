import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Mail } from 'lucide-react';
import { requestVerification, verifyEmailOTP, verifyEmailLink, cancelPendingRegistration } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { DefineLogo } from '../components/layout/BrandPrimitives';
import { FormFooter } from '../components/layout/Footer';
import { editorialAssets } from '../assets/editorialAssets';
const eventKey='defineai_email_verified_signal';
const pendingLinks=new Map<string,Promise<{ok:boolean}>>();
function signalVerification(){try{localStorage.setItem(eventKey,String(Date.now()));}catch{/* polling fallback */}}
export function VerifyEmailPage({linkMode=false}:{linkMode?:boolean}){
 const {user,token,refreshSession,logout}=useAuth();
 const [params]=useSearchParams();
 const navigate=useNavigate();
 const linkToken=params.get('token')||'';
 const [code,setCode]=useState('');
 const [message,setMessage]=useState('');
 const [error,setError]=useState('');
 const [busy,setBusy]=useState(false);
 const [verified,setVerified]=useState(false);
 const [countdown,setCountdown]=useState(4);
 const [cooldown,setCooldown]=useState(0);
 useEffect(()=>{
   if(linkMode)return;
   const check=()=>void refreshSession().catch(()=>{});
   const onStorage=(e:StorageEvent)=>{if(e.key===eventKey)check();};
   window.addEventListener('storage',onStorage);window.addEventListener('focus',check);
   const poll=window.setInterval(()=>{if(document.visibilityState==='visible')check();},5000);
   return()=>{window.clearInterval(poll);window.removeEventListener('storage',onStorage);window.removeEventListener('focus',check);};
 },[linkMode,refreshSession]);
 useEffect(()=>{if(!linkMode)return;if(!linkToken){setError('This verification link is missing or incomplete.');return;}
   let cancelled=false;let promise=pendingLinks.get(linkToken);
   if(!promise){promise=verifyEmailLink(linkToken);pendingLinks.set(linkToken,promise);}
   promise.then(()=>{if(cancelled)return;signalVerification();setVerified(true);void refreshSession().catch(()=>{});}).catch(e=>{pendingLinks.delete(linkToken);if(!cancelled)setError(e instanceof Error?e.message:'Unable to verify email.');});
   return()=>{cancelled=true;};
 },[linkMode,linkToken,refreshSession]);
 useEffect(()=>{if(!verified||!linkMode)return;
   const timer=window.setInterval(()=>setCountdown(c=>Math.max(0,c-1)),1000);
   const close=window.setTimeout(()=>window.close(),4000);return()=>{clearInterval(timer);clearTimeout(close);};
 },[linkMode,verified]);
 useEffect(()=>{if(!cooldown)return;const t=setTimeout(()=>setCooldown(c=>c-1),1000);return()=>clearTimeout(t);},[cooldown]);
 if(!linkMode&&!token)return <Navigate to="/login" replace/>;
 if(!linkMode&&user&&!user.verificationPending)return <Navigate to={user.role==='recruiter'?'/company':'/candidate'} replace/>;
 const submit=async(e:React.FormEvent)=>{e.preventDefault();if(!token)return;setBusy(true);setError('');try{await verifyEmailOTP(token,code);signalVerification();await refreshSession();}catch(e){setError(e instanceof Error?e.message:'Verification failed.');}finally{setBusy(false);}};
 const cancelRegistration=async()=>{
   if(!token||busy)return;
   const role=user?.role||'candidate';
   setBusy(true);setError('');
   try{await cancelPendingRegistration(token);await logout();navigate('/signup?role='+role,{replace:true});}
   catch(e){setError(e instanceof Error?e.message:'Unable to cancel registration. Try again.');}
   finally{setBusy(false);}
 };
 const dark = (()=>{try{return localStorage.getItem('defineai_workspace_theme')==='dark';}catch{return false;}})();
 return <div className="profile-setup-shell" data-theme={dark?'dark':'light'}><header className="site-header"><nav className="profile-setup-nav"><DefineLogo/>{!linkMode&&<button type="button" className="form-home-link" onClick={()=>void logout()}>Sign out</button>}</nav></header>
 <main className="profile-setup-main verify-live-main"><aside className="verify-editorial"><img src={user?.role === 'recruiter' ? editorialAssets.signupHiring : editorialAssets.signupCandidate} alt=""/><div><h2>One more step.</h2><p>Confirm your email to securely access your workspace.</p></div></aside><section className="profile-section verify-live-card">
 {verified?<><CheckCircle2 size={44} color="#21804b"/><h1>Email verified.</h1><p>Your original verification tab will continue automatically. {countdown>0?'Closing this tab in '+countdown+' seconds.':'You can close this tab now.'}</p><Link className="hero-cta hero-cta-primary" to={user?.role==='recruiter'?'/company':user?'/candidate':'/login'}>Continue to Define.ai</Link></>:linkMode?<><Mail size={36}/><h1>{error?'Link unavailable':'Verifying your email…'}</h1>{error&&<><p role="alert">{error}</p><Link to="/verify-email" className="profile-outline-button">Return to verification</Link></>}</>:<><Mail size={36}/><h1>Verify your email.</h1><p>Enter the six-digit code sent to <strong>{user?.email}</strong>, or open the verification link in your email.</p><form onSubmit={submit} className="verify-live-form"><label htmlFor="verification-code">Verification code</label><input id="verification-code" aria-invalid={Boolean(error)} aria-describedby={error ? "verification-error" : undefined} autoComplete="one-time-code" inputMode="numeric" maxLength={6} pattern="[0-9]{6}" value={code} onChange={e=>setCode(e.target.value.replace(/\D/g,''))} required/><button disabled={busy||code.length!==6} type="submit" className="hero-cta hero-cta-primary">Verify email</button></form><button type="button" className="profile-outline-button" disabled={busy||cooldown>0} onClick={async()=>{if(!token)return;setBusy(true);setError('');try{await requestVerification(token);setCooldown(60);setMessage('Verification message requested. Check your inbox.');}catch(e){setError(e instanceof Error?e.message:'Could not send code.');}finally{setBusy(false);}}}>{cooldown?'Resend in '+cooldown+'s':'Resend code and link'}</button><button type="button" className="form-home-link" disabled={busy} onClick={()=>void cancelRegistration()}>Back to registration</button>{message&&<p role="status">{message}</p>}{error&&<p id="verification-error" role="alert" className="profile-error">{error}</p>}</>}
 </section></main><FormFooter/></div>;
}
