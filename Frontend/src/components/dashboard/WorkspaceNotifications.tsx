import { useEffect,useRef,useState } from 'react';
import {fetchNotificationRead,markNotificationRead} from '../../api/client';
import { Bell, CalendarClock, CheckCheck, FileText, Video } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import type { CandidateRecord } from '../../types/domain';
import './workspace-notifications.css';
import {applicationEvents,applicationEventLabel,eventDate} from '../../utils/applicationEvents';

type Props = { records: readonly CandidateRecord[]; recruiter: boolean; embedded?: boolean; onOpen: (record: CandidateRecord) => void };


export function WorkspaceNotifications({ records, recruiter, onOpen, embedded = false }: Props) {
  const {user,token}=useAuth();
  const key='defineai_notification_read:'+user?.id;
  const preview=import.meta.env.VITE_APPROVED_PREVIEW==='true'&&token?.startsWith('preview-');
  const account=useRef(token);account.current=token;
  const [read,setRead]=useState<string[]>([]);
  const [loaded,setLoaded]=useState(false);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [retry,setRetry]=useState(0);
  useEffect(()=>{
   setRead([]);setLoaded(false);setBusy(false);setError('');
   if(!token)return;
   if(preview){
    try{const stored:unknown=JSON.parse(localStorage.getItem(key)||'[]');if(Array.isArray(stored))setRead(stored.filter((id):id is string=>typeof id==='string'));}catch{}
    setLoaded(true);return;
   }
   const controller=new AbortController();
   fetchNotificationRead(token,controller.signal).then(data=>{if(!controller.signal.aborted){setRead(data.read);setLoaded(true);}}).catch(()=>{if(!controller.signal.aborted)setError('Unable to load read status.');});
   return()=>controller.abort();
  },[token,key,preview,retry]);
  const mark=async(ids:string[])=>{
   if(!loaded||busy||!token||!ids.length)return;
   const current=token;setBusy(true);setError('');
   try{
    if(preview){const next=[...new Set([...ids,...read])].slice(0,1000);localStorage.setItem(key,JSON.stringify(next));setRead(next);}
    else{const data=await markNotificationRead(token,ids.slice(0,1000));if(account.current===current)setRead(data.read);}
   }catch{if(account.current===current)setError('Unable to save read status. Try again.');}
   finally{if(account.current===current)setBusy(false);}
  };
  const entries = records.flatMap(record=>applicationEvents(record).map((event,index)=>({record,event,id:[record.id,event.kind,event.at,event.status,event.startsAt,index].join(':'),date:event.at||event.startsAt||record.appliedAt}))).sort((a,b)=>Date.parse(b.date)-Date.parse(a.date));
  const unread = entries.filter(item => !read.includes(item.id));
  const Heading = embedded ? 'h2' : 'h1';
  return <section className="notification-inbox">
    <header className="notification-header"><div><Heading>Notifications</Heading><p>Application and interview updates.</p></div>
      <button type="button" className="profile-outline-button" disabled={!loaded||busy||!unread.length} onClick={() => void mark(unread.map(item => item.id))}><CheckCheck size={18} aria-hidden="true"/> Mark all as read</button>
    </header>
    {error&&<p role="alert" className="profile-error">{error} {!loaded&&<button type="button" className="profile-text-button" onClick={()=>setRetry(v=>v+1)}>Retry</button>}</p>}
    {!loaded&&!error&&<p role="status">Loading read status…</p>}
    <div className="notification-list">
      {entries.length ? <ul aria-label="Notifications">{entries.map(({ record, id, event }) => {
        const isUnread = !read.includes(id);
        const Icon = event.kind==='completed'?Video:event.kind==='scheduled'||event.kind==='rescheduled'?CalendarClock:FileText;
        const title = `${recruiter ? record.name + ' · ' + record.roleTitle : record.roleTitle} · ${applicationEventLabel(event)}`;
        return <li key={id} className="notification-row" data-unread={isUnread}>
          <button type="button" className="notification-entry" onClick={() => { void mark([id]); onOpen(record); }}>
            <Icon size={20} strokeWidth={1.7} className="notification-icon" aria-hidden="true"/>
            <span className="notification-copy"><strong>{title}</strong><span>{event.startsAt?'Interview: '+eventDate(event.startsAt):eventDate(event.at)||'Application status'}</span></span>
          </button>
          <button type="button" className="notification-read-action" data-read={!isUnread} disabled={!loaded||busy||!isUnread} aria-label={isUnread ? 'Mark as read: ' + title : 'Read: ' + title} title={isUnread ? 'Mark as read' : 'Read'} onClick={() => void mark([id])}><CheckCheck size={18} strokeWidth={1.8} aria-hidden="true"/></button>
          <span className="notification-indicator" aria-label={isUnread ? 'Unread' : 'Read'} role="img">{isUnread && <i/>}</span>
        </li>;
      })}</ul> : <div className="notification-empty"><Bell size={23} aria-hidden="true"/><h3>No notifications yet</h3><p>New application and interview updates will appear here.</p></div>}
    </div>
  </section>;
}
