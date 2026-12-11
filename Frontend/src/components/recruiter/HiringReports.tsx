import {useMemo,useState} from 'react';
import type {CandidateRecord,CandidateStatus,InterviewTemplate,CompetencyScores} from '../../types/domain';
import {StatusPill} from '../layout/BrandPrimitives';
import {completedInterviewRounds,meanScore} from '../../utils/recruitmentReports';
import './hiring-reports.css';

const stages:CandidateStatus[]=['New','Screening passed','AI Interviewed','Shortlisted','Advanced','Hired','Rejected'];
const competencies:{key:keyof CompetencyScores;label:string}[]=[{key:'technical',label:'Technical depth'},{key:'communication',label:'Communication'},{key:'problemSolving',label:'Problem solving'},{key:'roleAlignment',label:'Role alignment'}];
const percent=(n:number|null)=>n===null?'—':n+'%';

export function HiringReports({candidates,templates,onReview}:{candidates:CandidateRecord[];templates:InterviewTemplate[];onReview:(id:string,trigger:HTMLElement|null)=>void}){
 const [role,setRole]=useState('all');
 const [round,setRound]=useState('all');
 const roles=useMemo(()=>new Map([...templates.filter(t=>!t.draft).map(t=>[t.id,t.roleTitle] as const),...candidates.map(c=>[c.roleId,c.roleTitle] as const)]),[templates,candidates]);
 const records=useMemo(()=>candidates.filter(c=>role==='all'||c.roleId===role),[candidates,role]);
 const allRounds=useMemo(()=>completedInterviewRounds(records),[records]);
 const roundOptions=[...new Set(allRounds.map(r=>r.round))].sort((a,b)=>a-b);
 const rounds=allRounds.filter(r=>round==='all'||String(r.round)===round);
 const hired=records.filter(c=>c.status==='Hired').length;
 const reviewed=new Set(allRounds.map(r=>r.applicationId)).size;
 return <section className="hiring-reports">
  <header className="workspace-page-heading"><div><h1>Hiring reports</h1><p>Application outcomes and recorded interview results.</p></div></header>
  <div className="hiring-report-filters"><label>Job role<select value={role} onChange={e=>{setRole(e.target.value);setRound('all');}}><option value="all">All roles</option>{Array.from(roles,([id,title])=><option key={id} value={id}>{title}</option>)}</select></label><label>Interview results<select value={round} onChange={e=>setRound(e.target.value)}><option value="all">All rounds</option>{roundOptions.map(n=><option key={n} value={n}>Round {n}</option>)}</select></label>{(role!=='all'||round!=='all')&&<button type="button" className="profile-outline-button" onClick={()=>{setRole('all');setRound('all');}}>Clear filters</button>}</div>
  <div className="workspace-metrics">{[['Applications',records.length],['Interviewed applicants',reviewed],['Completed rounds',rounds.length],['Hired',hired],['Average recorded score',percent(meanScore(rounds.map(r=>r.overallScore)))]] .map(([label,value])=><div className="workspace-metric" key={label}><p className="workspace-metric-label">{label}</p><p className="workspace-metric-value">{value}</p></div>)}</div>
  <div className="workspace-report-grid">
   <section className="workspace-report-card"><h2>Application stages</h2><p>Current status of applications for the selected role.</p>{stages.map(stage=>{const count=records.filter(c=>c.status===stage).length;return <div className="workspace-report-row" key={stage}><StatusPill status={stage}/><span className="workspace-report-track"><i style={{width:(records.length?count/records.length*100:0)+'%'}}/></span><strong>{count}</strong></div>})}</section>
   <section className="workspace-report-card"><h2>Competency results</h2><p>Average of saved results for selected interview rounds.</p>{competencies.map(({key,label})=><div className="workspace-report-row" key={key}><span>{label}</span><span className="workspace-report-track"><i style={{width:(meanScore(rounds.map(r=>r.scores[key]))??0)+'%'}}/></span><strong>{percent(meanScore(rounds.map(r=>r.scores[key])))}</strong></div>)}</section>
  </div>
  <section className="workspace-report-card"><h2>Activity by role</h2><div className="hiring-report-table" role="region" aria-label="Activity by role" tabIndex={0}><table><thead><tr><th>Role</th><th>Applications</th><th>Interviewed applicants</th><th>Completed rounds</th><th>Hired</th></tr></thead><tbody>{Array.from(roles).filter(([id])=>role==='all'||role===id).map(([id,title])=>{const list=records.filter(c=>c.roleId===id);const results=allRounds.filter(r=>r.roleId===id);return <tr key={id}><td>{title}</td><td>{list.length}</td><td>{new Set(results.map(r=>r.applicationId)).size}</td><td>{results.length}</td><td>{list.filter(c=>c.status==='Hired').length}</td></tr>})}</tbody></table></div></section>
  <section className="workspace-report-card"><h2>Completed interview rounds</h2><p>Includes archived rounds. No score is calculated for an incomplete interview.</p>{rounds.length?<div className="hiring-report-table" role="region" aria-label="Completed interview rounds" tabIndex={0}><table><thead><tr><th>Candidate</th><th>Role</th><th>Round</th><th>Completed</th><th>Recorded score</th></tr></thead><tbody>{rounds.map(r=><tr key={r.applicationId+':'+r.round}><td><button type="button" className="profile-text-button" onClick={e=>onReview(r.applicationId,e.currentTarget)}>{r.name}</button></td><td>{r.roleTitle}</td><td>{r.round}</td><td>{new Date(r.completedAt).toLocaleString()}</td><td>{percent(r.overallScore)}</td></tr>)}</tbody></table></div>:<p>No completed rounds match these filters.</p>}</section>
 </section>;
}
