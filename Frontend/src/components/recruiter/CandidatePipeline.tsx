import type {ApplicationEmailDelivery} from '../../api/client';
import { useState } from 'react';
import { SelectDropdown } from '../ui/SelectDropdown';
import { RecordAvatar } from './RecordAvatar';
import type { CandidateRecord, CandidateStatus, InterviewTemplate } from '../../types/domain';

const stages: CandidateStatus[] = ['New', 'Screening passed', 'AI Interviewed', 'Shortlisted', 'Advanced', 'Hired', 'Rejected'];
const sorts = [
  { value: 'activity', label: 'Most recent activity' },
  { value: 'interview', label: 'Newest interviewed' },
  { value: 'score', label: 'Highest score' },
  { value: 'name', label: 'Name A–Z' },
];

type Props = {
  candidates: CandidateRecord[];
  templates: InterviewTemplate[];
  onReview: (id: string, trigger: HTMLElement) => void;
  onChangeStage: (id: string, stage: CandidateStatus) => Promise<ApplicationEmailDelivery>;
};

export function CandidatePipeline({ candidates, templates, onReview, onChangeStage }: Props) {
  const [decisionBusy,setDecisionBusy]=useState(false);
  const [decisionError,setDecisionError]=useState('');
  const [decisionNotice,setDecisionNotice]=useState('');
  const [layout, setLayout] = useState<'list' | 'cards'>(() => new URLSearchParams(window.location.search).get('layout') === 'cards' ? 'cards' : 'list');
  const [role, setRole] = useState('all');
  const [stage, setStage] = useState('all');
  const [sort, setSort] = useState('activity');
  const roles = new Map(templates.map(template => [template.id, template.roleTitle]));
  candidates.forEach(candidate => { if (!roles.has(candidate.roleId)) roles.set(candidate.roleId, candidate.roleTitle); });
  const roleMatches = candidates.filter(candidate => role === 'all' || candidate.roleId === role);
  const results = roleMatches.filter(candidate => stage === 'all' || candidate.status === stage).sort((a, b) => {
    if (sort === 'name') return a.name.localeCompare(b.name);
    if (sort === 'score') return Number(Boolean(b.interviewedAt)) - Number(Boolean(a.interviewedAt)) || b.overallScore - a.overallScore;
    if (sort === 'interview') return (b.interviewedAt ?? '').localeCompare(a.interviewedAt ?? '');
    return (b.interviewedAt || b.appliedAt).localeCompare(a.interviewedAt || a.appliedAt);
  });
  const date = (value?: string) => value && !Number.isNaN(Date.parse(value))
    ? new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(new Date(value)) : '—';
  const actions = (candidate: CandidateRecord) => <div className="pipeline-result-actions">
    <button type="button" className="profile-outline-button" aria-label={'Review ' + candidate.name} onClick={event => onReview(candidate.id, event.currentTarget)}>Review</button>
    <select value={candidate.status} aria-label={'Change stage for ' + candidate.name} disabled={decisionBusy} onChange={async event=>{const next=event.target.value as CandidateStatus;if(['Hired','Rejected'].includes(next)&&!window.confirm('Confirm decision: '+next+'?'))return;setDecisionBusy(true);setDecisionError('');setDecisionNotice('');try{const delivery=await onChangeStage(candidate.id,next);setDecisionNotice(delivery==='failed'?'Decision saved. Email delivery failed.':delivery==='unavailable'?'Decision saved. Email delivery unavailable.':delivery==='sent'?'Decision saved. Email accepted by mail service.':'Decision saved.');}catch(err){setDecisionError(err instanceof Error?err.message:'Unable to save decision.');}finally{setDecisionBusy(false);}}}>
      <option value={candidate.status}>{candidate.status}</option>
      {(['Screening passed', 'Shortlisted', 'Advanced', 'Hired', 'Rejected'] as const).filter(value => value !== candidate.status).map(value => <option key={value} value={value}>{value}</option>)}
    </select>
  </div>;
  const identity = (candidate: CandidateRecord) => <div className="pipeline-person">
    <RecordAvatar name={candidate.name} applicationId={candidate.id}/>
    <div><button className="pipeline-name" type="button" onClick={event => onReview(candidate.id, event.currentTarget)}>{candidate.name}</button>
      <small>{candidate.email}</small></div>
  </div>;
  const candidateStage = (value: CandidateStatus) => <span className="pipeline-result-stage">{value}</span>;
  const score = (candidate: CandidateRecord) => candidate.interviewedAt ? candidate.overallScore + '%' : '—';

  return <section className="candidate-pipeline pipeline-directory">
    <header className="workspace-page-heading">
      <div><h1>Candidate pipeline</h1><p>Review applications and manage candidate stages.</p></div>
      <div className="workspace-layout-choice" role="group" aria-label="Pipeline layout">
        <button type="button" aria-pressed={layout === 'list'} onClick={() => setLayout('list')}>List</button>
        <button type="button" aria-pressed={layout === 'cards'} onClick={() => setLayout('cards')}>Cards</button>
      </div>
    </header>
    {decisionError&&<p role="alert" className="profile-error">{decisionError}</p>}
{decisionNotice&&<p role="status">{decisionNotice}</p>}
    <div className="pipeline-filter-panel">
      <div className="pipeline-filter-controls" role="group" aria-label="Pipeline filters">
        <div><span>Role</span><SelectDropdown ariaLabel="Filter by role" value={role} onChange={setRole}
          options={[{value:'all',label:'All roles'}, ...Array.from(roles.entries(), ([value,label]) => ({value,label}))]}/></div>
        <div><span>Stage</span><SelectDropdown ariaLabel="Filter by stage" value={stage} onChange={setStage}
          options={[{value:'all',label:'All stages'}, ...stages.map(value => ({ value, label: value + ' · ' + roleMatches.filter(candidate => candidate.status === value).length, displayLabel: value }))]}/></div>
        <div><span>Sort by</span><SelectDropdown ariaLabel="Sort pipeline" value={sort} onChange={setSort} options={sorts}/></div>
      </div>
      <div className="pipeline-filter-footer">
        <p role="status">Showing {results.length} of {candidates.length} candidates</p>
        {(role !== 'all' || stage !== 'all' || sort !== 'activity') && <button type="button" className="profile-text-button" onClick={() => { setRole('all'); setStage('all'); setSort('activity'); }}>Clear filters</button>}
      </div>
    </div>
    {!results.length ? <div className="pipeline-empty"><h2>No matching candidates</h2><p>Try a different role or stage.</p></div> :
      layout === 'list' ? <div className="pipeline-table-scroll" role="region" aria-label="Candidate pipeline results" tabIndex={0}>
        <table>
          <thead><tr>{['Candidate','Role','Score','Stage','Transcript','Interviewed','Actions'].map(column => <th key={column} scope="col">{column}</th>)}</tr></thead>
          <tbody>{results.map(candidate => <tr key={candidate.id}>
            <td>{identity(candidate)}</td><td>{candidate.roleTitle}</td><td className="pipeline-result-score">{score(candidate)}</td>
            <td>{candidateStage(candidate.status)}</td><td>{candidate.transcript.length || '—'}</td><td>{date(candidate.interviewedAt)}</td>
            <td>{actions(candidate)}</td>
          </tr>)}</tbody>
        </table>
      </div> : <div className="pipeline-result-cards">{results.map(candidate => <article key={candidate.id}>
        {identity(candidate)}
        <p className="pipeline-card-role">{candidate.roleTitle}</p>
        <dl><div><dt>Stage</dt><dd>{candidateStage(candidate.status)}</dd></div><div><dt>Score</dt><dd className="pipeline-result-score">{score(candidate)}</dd></div></dl>
        {actions(candidate)}
      </article>)}</div>}
  </section>;
}
