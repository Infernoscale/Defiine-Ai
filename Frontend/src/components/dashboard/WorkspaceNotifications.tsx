import { useState } from 'react';
import { Bell, CalendarClock, CheckCheck, FileText, Video } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import type { CandidateRecord } from '../../types/domain';
import './workspace-notifications.css';
import {applicationEvents,applicationEventLabel,eventDate} from '../../utils/applicationEvents';

type Props = { records: readonly CandidateRecord[]; recruiter: boolean; embedded?: boolean; onOpen: (record: CandidateRecord) => void };


export function WorkspaceNotifications({ records, recruiter, onOpen, embedded = false }: Props) {
  const { user } = useAuth();
  const key = 'defineai_notification_read:' + user?.id;
  const [read, setRead] = useState<string[]>(() => {
    try {
      const stored: unknown = JSON.parse(localStorage.getItem(key) ?? sessionStorage.getItem(key) ?? '[]');
      return Array.isArray(stored) ? stored.filter((id): id is string => typeof id === 'string') : [];
    } catch { return []; }
  });
  const mark = (ids: string[]) => {
    const next = [...new Set([...read, ...ids])];
    setRead(next);
    try { localStorage.setItem(key, JSON.stringify(next)); } catch { /* in-memory fallback */ }
  };
  const entries = records.flatMap(record=>applicationEvents(record).map((event,index)=>({record,event,id:[record.id,event.kind,event.at,event.status,event.startsAt,index].join(':'),date:event.at||event.startsAt||record.appliedAt}))).sort((a,b)=>Date.parse(b.date)-Date.parse(a.date));
  const unread = entries.filter(item => !read.includes(item.id));
  const Heading = embedded ? 'h2' : 'h1';
  return <section className="notification-inbox">
    <header className="notification-header"><div><Heading>Notifications</Heading><p>Application and interview updates.</p></div>
      <button type="button" className="profile-outline-button" disabled={!unread.length} onClick={() => mark(unread.map(item => item.id))}><CheckCheck size={18} aria-hidden="true"/> Mark all as read</button>
    </header>
    <div className="notification-list">
      {entries.length ? <ul aria-label="Notifications">{entries.map(({ record, id, event }) => {
        const isUnread = !read.includes(id);
        const Icon = event.kind==='completed'?Video:event.kind==='scheduled'||event.kind==='rescheduled'?CalendarClock:FileText;
        const title = `${recruiter ? record.name + ' · ' + record.roleTitle : record.roleTitle} · ${applicationEventLabel(event)}`;
        return <li key={id} className="notification-row" data-unread={isUnread}>
          <button type="button" className="notification-entry" onClick={() => { mark([id]); onOpen(record); }}>
            <Icon size={20} strokeWidth={1.7} className="notification-icon" aria-hidden="true"/>
            <span className="notification-copy"><strong>{title}</strong><span>{event.startsAt?'Interview: '+eventDate(event.startsAt):eventDate(event.at)||'Application status'}</span></span>
          </button>
          <button type="button" className="notification-read-action" data-read={!isUnread} disabled={!isUnread} aria-label={isUnread ? 'Mark as read: ' + title : 'Read: ' + title} title={isUnread ? 'Mark as read' : 'Read'} onClick={() => mark([id])}><CheckCheck size={18} strokeWidth={1.8} aria-hidden="true"/></button>
          <span className="notification-indicator" aria-label={isUnread ? 'Unread' : 'Read'} role="img">{isUnread && <i/>}</span>
        </li>;
      })}</ul> : <div className="notification-empty"><Bell size={23} aria-hidden="true"/><h3>No notifications yet</h3><p>New application and interview updates will appear here.</p></div>}
    </div>
  </section>;
}
