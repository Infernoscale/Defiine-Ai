import { Briefcase, GraduationCap, BadgeCheck, Plus, Pencil } from 'lucide-react';
import { useState } from 'react';
import type { Certification, SharedCareerProfile, WorkExperience } from '../../types/profile';
import './career-profile.css';
import { ProfileLinksList } from './ProfileLinks';

const monthLabel = (value?: string) => {
  if (!value || !/^\d{4}-(0[1-9]|1[0-2])$/.test(value)) return '';
  return new Intl.DateTimeFormat(undefined, { month: 'short', year: 'numeric', timeZone: 'UTC' })
    .format(new Date(value + '-01T00:00:00Z'));
};

function credentialURL(value?: string) {
  if (!value) return undefined;
  try {
    const url = new URL(value);
    if (['https:', 'http:'].includes(url.protocol) && !url.username && !url.password) return url.href;
  } catch { /* hide invalid links from old or incomplete data */ }
}

export function RecordPencil({ label, onClick }: { label: string; onClick: () => void }) {
  return <button type="button" className="profile-record-pencil" aria-label={label} title={label} onClick={onClick}><Pencil size={17} aria-hidden="true"/></button>;
}

export function CareerExperience({ entries = [], onEdit }: { entries?: WorkExperience[]; onEdit?: (id: string) => void }) {
  if (!entries.length) return <p className="career-empty">No work experience added yet.</p>;
  const sorted = [...entries].sort((a, b) => b.startMonth.localeCompare(a.startMonth));
  return <ul className="career-entries">{sorted.map(entry => <li key={entry.id}>
    <span className="career-entry-icon"><Briefcase size={18} aria-hidden="true"/></span>
    <div className="career-record-copy"><h3>{entry.title}</h3><p>{entry.company}</p>
      {entry.description && <p className="career-entry-description">{entry.description}</p>}
    </div>
    <div className="career-record-tail"><span className="career-entry-meta">{monthLabel(entry.startMonth)} – {monthLabel(entry.endMonth) || 'Present'}</span>{onEdit && <RecordPencil label={'Edit '+entry.title} onClick={()=>onEdit(entry.id)}/>}</div>
  </li>)}</ul>;
}

export function CareerCertifications({ entries = [], onEdit }: { entries?: Certification[]; onEdit?: (id: string) => void }) {
  if (!entries.length) return <p className="career-empty">No certifications added yet.</p>;
  return <ul className="career-entries">{entries.map(entry => {
    const href = credentialURL(entry.url);
    return <li key={entry.id}>
      <span className="career-entry-icon"><BadgeCheck size={18} aria-hidden="true"/></span>
      <div className="career-record-copy"><h3>{entry.name}</h3><p>{entry.issuer}</p>
        {href && <a className="career-link" href={href} target="_blank" rel="noopener noreferrer">View credential</a>}
      </div>
      <div className="career-record-tail">{entry.issuedMonth && <span className="career-entry-meta">Issued {monthLabel(entry.issuedMonth)}</span>}{onEdit && <RecordPencil label={'Edit '+entry.name} onClick={()=>onEdit(entry.id)}/>}</div>
    </li>;
  })}</ul>;
}

export function SharedCareerDetails({ profile }: { profile: SharedCareerProfile }) {
  return <div className="shared-career-details">
    {(profile.headline || profile.location || profile.about) && <section>
      <h4>About</h4>
      {profile.headline && <p className="career-shared-headline">{profile.headline}</p>}
      {profile.location && <p className="career-entry-meta">{profile.location}</p>}
      {profile.about && <p className="career-entry-description">{profile.about}</p>}
    </section>}
    <section><h4>Work experience</h4><CareerExperience entries={profile.experience}/></section>
    {(profile.college || profile.degree) && <section><h4>Education</h4>
      <div className="career-education"><GraduationCap size={19} aria-hidden="true"/><div><strong>{profile.degree}</strong><p>{profile.college}</p></div></div>
    </section>}
    <section><h4>Certifications</h4><CareerCertifications entries={profile.certifications}/></section>
    {(profile.links || profile.customLinks?.length) && <section><h4>Links &amp; socials</h4><ProfileLinksList links={profile.links} customLinks={profile.customLinks}/></section>}
  </div>;
}


export function ExperienceEditor({ entries, onChange, initialRecordId }: { entries: WorkExperience[]; onChange: (entries: WorkExperience[]) => void; initialRecordId?: string }) {
  const [openIds, setOpenIds] = useState<string[]>(() => initialRecordId ? [initialRecordId] : []);
  const open = (id:string) => setOpenIds(ids=>ids.includes(id)?ids:[...ids,id]);
  const add = () => { const entry:WorkExperience = { id: crypto.randomUUID(), title: '', company: '', startMonth: '', endMonth: '', description: '' }; open(entry.id); onChange([...entries,entry]); };
  return <div className="career-editor">
    {!entries.length && <p className="career-empty">Add a job, internship, or contract role.</p>}
    {entries.map((entry, index) => {
      if (!openIds.includes(entry.id)) return <CareerExperience key={entry.id} entries={[entry]} onEdit={open}/>;
      const update = (change: Partial<WorkExperience>) => onChange(entries.map(row => row.id === entry.id ? { ...row, ...change } : row));
      return <fieldset className="career-edit-record" key={entry.id}>
        <legend>{entry.title || 'Position ' + (index + 1)}</legend>
        <div className="profile-grid">
          <label>Job title<input required maxLength={120} value={entry.title} onChange={event => update({ title: event.target.value })}/></label>
          <label>Company<input required maxLength={120} value={entry.company} onChange={event => update({ company: event.target.value })}/></label>
          <label>Start month <span aria-hidden="true">&nbsp;</span><input required type="month" min="1900-01" max={entry.endMonth || '2100-12'} value={entry.startMonth} onChange={event => update({ startMonth: event.target.value })}/></label>
          <label>End month <span>Leave blank for a current role</span><input type="month" min={entry.startMonth || '1900-01'} max="2100-12" value={entry.endMonth ?? ''} onChange={event => update({ endMonth: event.target.value })}/></label>
          <label className="profile-full">Description<textarea rows={3} maxLength={1000} value={entry.description ?? ''} onChange={event => update({ description: event.target.value })}/></label>
        </div>
        <button type="button" className="profile-text-button" onClick={() => onChange(entries.filter(row => row.id !== entry.id))}>Remove position</button>
      </fieldset>;
    })}
    <button type="button" className="profile-outline-button" disabled={entries.length >= 20} onClick={add}><Plus size={16} aria-hidden="true"/> Add position</button>
  </div>;
}

export function CertificationEditor({ entries, onChange, initialRecordId }: { entries: Certification[]; onChange: (entries: Certification[]) => void; initialRecordId?: string }) {
  const [openIds, setOpenIds] = useState<string[]>(() => initialRecordId ? [initialRecordId] : []);
  const open = (id:string) => setOpenIds(ids=>ids.includes(id)?ids:[...ids,id]);
  const add = () => { const entry:Certification = { id: crypto.randomUUID(), name: '', issuer: '', issuedMonth: '', url: '' }; open(entry.id); onChange([...entries,entry]); };
  return <div className="career-editor">
    {!entries.length && <p className="career-empty">Add a license or certification you’ve earned.</p>}
    {entries.map((entry, index) => {
      if (!openIds.includes(entry.id)) return <CareerCertifications key={entry.id} entries={[entry]} onEdit={open}/>;
      const update = (change: Partial<Certification>) => onChange(entries.map(row => row.id === entry.id ? { ...row, ...change } : row));
      return <fieldset className="career-edit-record" key={entry.id}>
        <legend>{entry.name || 'Credential ' + (index + 1)}</legend>
        <div className="profile-grid">
          <label>Credential name<input required maxLength={140} value={entry.name} onChange={event => update({ name: event.target.value })}/></label>
          <label>Issuing organization<input required maxLength={120} value={entry.issuer} onChange={event => update({ issuer: event.target.value })}/></label>
          <label>Issued month<input type="month" min="1900-01" max="2100-12" value={entry.issuedMonth ?? ''} onChange={event => update({ issuedMonth: event.target.value })}/></label>
          <label>Verification URL<input type="url" maxLength={300} value={entry.url ?? ''} onChange={event => update({ url: event.target.value })}/></label>
        </div>
        <button type="button" className="profile-text-button" onClick={() => onChange(entries.filter(row => row.id !== entry.id))}>Remove credential</button>
      </fieldset>;
    })}
    <button type="button" className="profile-outline-button" disabled={entries.length >= 20} onClick={add}><Plus size={16} aria-hidden="true"/> Add certification</button>
  </div>;
}
