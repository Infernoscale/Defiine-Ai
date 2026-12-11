import { useState, type FormEvent } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { FormNavbar } from '../components/layout/Navbar';
import { FormFooter } from '../components/layout/Footer';
import { useAuth } from '../context/AuthContext';
import { confirmPasswordReset, requestPasswordReset } from '../api/client';

const PREVIEW=import.meta.env.VITE_APPROVED_PREVIEW==='true';
export function PasswordResetPage({confirm=false}:{confirm?:boolean}) {
  const location=useLocation();
  const {logout}=useAuth();
  const state=location.state as {email?:string;returnTo?:string}|null;
  const [params]=useSearchParams();
  const token=params.get('token')||'';
  const [email,setEmail]=useState(state?.email||'');
  const [password,setPassword]=useState('');
  const [confirmation,setConfirmation]=useState('');
  const [show,setShow]=useState(false);
  const [busy,setBusy]=useState(false);
  const [success,setSuccess]=useState(false);
  const [error,setError]=useState('');
  const back=state?.returnTo==='/company?tab=settings'||state?.returnTo==='/candidate?tab=settings'?state.returnTo:'/login';
  const submit=async(e:FormEvent)=>{
    e.preventDefault();setError('');
    if(confirm&&password!==confirmation){setError('Passwords do not match.');return;}
    setBusy(true);
    try{
      if(!PREVIEW){
        if(confirm){await confirmPasswordReset(token,password);await logout();}
        else await requestPasswordReset(email.trim());
      }
      setSuccess(true);
    }catch(err){setError(err instanceof Error?err.message:'Unable to continue. Try again.');}
    finally{setBusy(false);}
  };
  return <div className="min-h-[100svh] flex flex-col bg-white">
    <FormNavbar/>
    <main className="flex flex-1 items-center justify-center px-5 py-12">
      <section className="w-full max-w-[480px]">
        <div className="login-intro"><h1>{confirm?'Create a new password.':'Forgot your password?'}</h1><p>{confirm?'Choose a secure new password for your Define.ai account.':'Enter your account email to request a password reset link.'}</p></div>
        {PREVIEW&&<p className="profile-preview-notice my-5">Design preview — no email will be sent and no password will be changed.</p>}
        {success?<div className="profile-section mt-6" role="status"><h2>{confirm?'Password reset complete':'Check your email'}</h2><p>{PREVIEW?'This demonstrates the confirmation screen. No live account data changed.':confirm?'Your password was changed and your previous sessions were revoked. Sign in again.':'If your account supports password sign-in, a link will be sent. It expires in 30 minutes.'}</p><Link to="/login" className="hero-cta hero-cta-primary">Return to sign in</Link></div>:
        <form className="login-form mt-6" onSubmit={submit}>
          {!confirm?<div><label htmlFor="reset-email" className="login-label">Email address</label><input id="reset-email" type="email" autoComplete="email" required maxLength={254} value={email} onChange={e=>setEmail(e.target.value)} className="login-input" placeholder="you@example.com"/></div>:<>
            <div><label htmlFor="new-password" className="login-label">New password</label><div className="login-password-wrap"><input id="new-password" type={show?'text':'password'} autoComplete="new-password" required minLength={8} maxLength={128} value={password} onChange={e=>setPassword(e.target.value)} className="login-input" placeholder="At least 8 characters"/><button type="button" className="login-password-toggle" aria-label={show?'Hide password':'Show password'} onClick={()=>setShow(v=>!v)}>{show?<EyeOff size={18}/>:<Eye size={18}/>}</button></div></div>
            <div><label htmlFor="confirm-new-password" className="login-label">Confirm new password</label><input id="confirm-new-password" type={show?'text':'password'} autoComplete="new-password" required minLength={8} maxLength={128} value={confirmation} onChange={e=>setConfirmation(e.target.value)} className="login-input" placeholder="Repeat your new password"/></div>
          </>}
          {error&&<p role="alert" className="profile-error">{error}</p>}
          {confirm&&!token&&!PREVIEW&&<p role="alert" className="profile-error">Request a new reset link to continue.</p>}
          <button type="submit" className="login-submit" disabled={busy||(confirm&&!token&&!PREVIEW)}>{busy?'Please wait…':confirm?'Reset password':'Send reset link'}</button>
          <Link to={back} className="action-underline text-sm font-semibold text-[#aa2630] self-center">{back==='/login'?'Back to sign in':'Back to settings'}</Link>
        </form>}
      </section>
    </main>
    <FormFooter/>
  </div>;
}
