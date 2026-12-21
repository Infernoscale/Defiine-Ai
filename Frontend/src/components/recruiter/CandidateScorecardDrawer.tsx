import { SelectDropdown } from '../ui/SelectDropdown';
import { SharedProfileIdentity } from "./SharedProfileIdentity";
import type {ApplicationEmailDelivery} from '../../api/client';
import { fetchRecruiterCareerProfile } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { sampleCareer } from '../../data/sampleCareer';
import { SharedCareerDetails } from '../profile/CareerSections';
import type { AccountProfile, SharedCareerProfile } from '../../types/profile';
import { RecordAvatar } from './RecordAvatar';
import { SharedCandidateResume } from './SharedCandidateResume';
import {RecruiterSessionControls} from './RecruiterSessionControls';
import './candidate-review.css';
import {ApplicationJourney} from '../dashboard/ApplicationJourney';
import { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  BriefcaseBusiness,
  CalendarClock,
  Check,
  ClipboardCheck,
  Save,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import type {
  CandidateRecord,
  CandidateStatus,
  CompetencyScores,
  TranscriptTurn,
  VoiceSettings,
} from '../../types/domain';
import { speakText, stopAllSpeech } from '../../utils/tts';
import {
  AudioPreviewButton,
  GradientButton,
  WaveformVisualizer,
} from '../layout/BrandPrimitives';

interface CandidateScorecardDrawerProps {
  candidate: CandidateRecord | null;
  initialTab?: 'applications'|'history';
  mode?: 'profile'|'review';
  onViewProfile?: () => void;
  voiceSettings: VoiceSettings;
  onClose: () => void;
  onUpdateStatus: (candidateId: string, status: CandidateStatus) => Promise<ApplicationEmailDelivery>;
  onUpdateNotes: (candidateId: string, recruiterNotes: string) => Promise<void>;
  applications: CandidateRecord[];
  onSelectApplication: (id:string) => void;
  returnFocusRef: React.RefObject<HTMLElement | null>;
}

const COMPETENCY_META: Array<{
  key: keyof CompetencyScores;
  label: string;
  barClass: string;
}> = [
  { key: 'technical', label: 'Technical Depth', barClass: 'bg-[#ca4148]' },
  {
    key: 'communication',
    label: 'Communication Clarity',
    barClass: 'bg-[#d1876d]',
  },
  {
    key: 'problemSolving',
    label: 'Problem Solving',
    barClass: 'bg-[#c5a09b]',
  },
  {
    key: 'roleAlignment',
    label: 'Role Alignment',
    barClass: 'bg-[#281a1c]',
  },
];

function formatModeLabel(mode: TranscriptTurn['responseMode']): string {
  if (mode === 'voice') return 'Mic Dictation';
  if (mode === 'edited-tts') return 'Edited TTS';
  return 'Type-to-Speech (TTS)';
}

export function CandidateScorecardDrawer({
  candidate,
  voiceSettings,
  onClose,
  onUpdateStatus,
  onUpdateNotes,
  applications,
  onSelectApplication,
  returnFocusRef,
  initialTab='applications',
  mode='review',
  onViewProfile,
}: CandidateScorecardDrawerProps) {
  const { token } = useAuth();
  const candidateId = candidate?.id;
  const candidateEmail = candidate?.email;
  const [career, setCareer] = useState<{ id: string; profile?: SharedCareerProfile | null; error?: boolean }>();
  useEffect(() => {
    if (mode !== 'profile' || !candidateId || !token) { setCareer(undefined); return; }
    if (import.meta.env.VITE_APPROVED_PREVIEW === 'true' && token === 'preview-recruiter') {
      let profile: SharedCareerProfile | null = null;
      if (candidateEmail === 'candidate@define.ai') {
        try {
          const saved = sessionStorage.getItem('defineai_preview_profile_v2:usr-demo-candidate:candidate');
          const details = saved ? (JSON.parse(saved) as AccountProfile).candidate : undefined;
          if (!details) profile = sampleCareer;
          else if (details.shareCareerProfile) {
            const { headline, about, location, experience, certifications, college, degree } = details;
            const education=[{id:'school10',title:'Class 10',institution:details.school,result:details.grade10},{id:'school12',title:'Class 12',institution:details.higherSecondarySchool,result:details.grade12},{id:'ug',title:details.degree||'Undergraduate',institution:details.college,result:details.graduation,status:details.undergraduateStatus},...[...(details.postgraduate?[details.postgraduate]:[]),...(details.additionalDegrees??[])].filter(d=>d.status!=='not_started').map(d=>({id:d.id,title:d.name||'Degree',institution:d.institution,result:d.overall,status:d.status}))].filter(r=>r.institution||(!r.result?.hidden&&r.result?.value!=null)).map(r=>({...r,result:r.result?.hidden?undefined:r.result}));
            profile = { headline, about, location, experience, certifications, college, degree, education,customSections:details.customSections?.filter(section=>!section.private), ...(details.shareLinks?{links:details.links,customLinks:details.customLinks}:{}) };
          }
        } catch { /* a broken preview record does not affect the scorecard */ }
      }
      setCareer({ id: candidateId, profile });
      return;
    }
    const controller = new AbortController();
    fetchRecruiterCareerProfile(token, candidateId, controller.signal)
      .then(({ profile }) => { if (!controller.signal.aborted) setCareer({ id: candidateId, profile }); })
      .catch(() => { if (!controller.signal.aborted) setCareer({ id: candidateId, error: true }); });
    return () => controller.abort();
  }, [candidateId, candidateEmail, token, mode]);
  const currentCareer = career?.id === candidateId ? career : undefined;
  const dialogRef=useRef<HTMLDialogElement>(null);
  const isOpen=Boolean(candidate);
  const isMountedRef = useRef(true);
  const playbackRunIdRef = useRef(0);

  const [selectedRound,setSelectedRound]=useState<number|'current'>('current');
  const [decisionChoice,setDecisionChoice]=useState<CandidateStatus|null>(null);
  const [tab, setTab] = useState<'applications'|'history'|'scorecard'|'notes'>('applications');
  const bodyRef=useRef<HTMLDivElement>(null);
  const [notesBusy,setNotesBusy]=useState(false);
  const [decisionBusy,setDecisionBusy]=useState(false);
  const [decisionError,setDecisionError]=useState('');
  const [decisionNotice,setDecisionNotice]=useState('');
  const decide=async(status:CandidateStatus)=>{if(!candidate||decisionBusy||candidate.status===status)return;if(['Hired','Rejected'].includes(status)&&!window.confirm('Confirm decision: '+status+'?'))return;setDecisionBusy(true);setDecisionError('');setDecisionNotice('');try{const delivery=await onUpdateStatus(candidate.id,status);setDecisionNotice(delivery==='failed'?'Decision saved. Email delivery failed.':delivery==='unavailable'?'Decision saved. Email delivery unavailable.':delivery==='sent'?'Decision saved. Email accepted by mail service.':'Decision saved.');}catch(err){setDecisionError(err instanceof Error?err.message:'Unable to save decision.');}finally{setDecisionBusy(false);}};
  const [notesError,setNotesError]=useState('');
  const [notesDraft, setNotesDraft] = useState('');
  const [notesSavedBanner, setNotesSavedBanner] = useState(false);

  const [playingTurnId, setPlayingTurnId] = useState<string | null>(null);
  const [playbackPhase, setPlaybackPhase] = useState<'ai' | 'candidate' | null>(
    null
  );
  const [playbackProgress, setPlaybackProgress] = useState(0);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      playbackRunIdRef.current += 1;
      stopAllSpeech();
    };
  }, []);

  // Sync draft notes whenever the active candidate changes
  useEffect(() => {
    if (candidate) {
      setNotesDraft(candidate.recruiterNotes);
      setSelectedRound('current');
      setNotesSavedBanner(false);
      setNotesError('');setNotesBusy(false);setDecisionError('');setDecisionNotice('');setDecisionChoice(null);
    }
    // Stop any turn audio when switching candidate or closing drawer
    playbackRunIdRef.current += 1;
    stopAllSpeech();
    setPlayingTurnId(null);
    setPlaybackPhase(null);
    setPlaybackProgress(0);
  }, [candidate?.id]);
  useEffect(()=>{setTab(initialTab);bodyRef.current?.scrollTo?.({top:0});},[isOpen,initialTab,mode]);

  // Native modal provides keyboard focus containment and restores focus on close.
  useEffect(()=>{
    if(!isOpen)return;
    const node=dialogRef.current;node?.showModal();
    return()=>{node?.close();const trigger=returnFocusRef.current;if(trigger?.isConnected)trigger.focus();};
  },[isOpen,returnFocusRef]);

  const handleStopTurnAudio = () => {
    playbackRunIdRef.current += 1;
    stopAllSpeech();
    setPlayingTurnId(null);
    setPlaybackPhase(null);
    setPlaybackProgress(0);
  };

  const handlePlayTurn = async (turn: TranscriptTurn) => {
    if (playingTurnId === turn.id) {
      handleStopTurnAudio();
      return;
    }

    const runId = playbackRunIdRef.current + 1;
    playbackRunIdRef.current = runId;
    stopAllSpeech();

    setPlayingTurnId(turn.id);
    setPlaybackPhase('ai');
    setPlaybackProgress(0);

    const aiHandle = speakText(
      turn.question,
      {
        voiceName: voiceSettings.aiVoiceName,
        rate: voiceSettings.rate,
      },
      {
        onProgress: (p) => {
          if (isMountedRef.current && playbackRunIdRef.current === runId) {
            setPlaybackProgress(Math.round(p * 50));
          }
        },
      }
    );

    const aiResult = await aiHandle.promise;
    if (
      aiResult.cancelled ||
      !isMountedRef.current ||
      playbackRunIdRef.current !== runId
    ) {
      return;
    }

    setPlaybackPhase('candidate');
    const candHandle = speakText(
      turn.candidateAnswer,
      {
        voiceName: voiceSettings.candidateVoiceName,
        rate: voiceSettings.rate,
      },
      {
        onProgress: (p) => {
          if (isMountedRef.current && playbackRunIdRef.current === runId) {
            setPlaybackProgress(50 + Math.round(p * 50));
          }
        },
      }
    );

    const candResult = await candHandle.promise;
    if (
      candResult.cancelled ||
      !isMountedRef.current ||
      playbackRunIdRef.current !== runId
    ) {
      return;
    }

    setPlayingTurnId(null);
    setPlaybackPhase(null);
    setPlaybackProgress(0);
  };

  const handleSaveNotes = async () => {
    if (!candidate || notesBusy) return;
    setNotesBusy(true);setNotesError('');setNotesSavedBanner(false);
    try {
      await onUpdateNotes(candidate.id, notesDraft);
      if(isMountedRef.current)setNotesSavedBanner(true);
    } catch(err) {
      if(isMountedRef.current)setNotesError(err instanceof Error?err.message:'Unable to save notes.');
    } finally { if(isMountedRef.current)setNotesBusy(false); }
  };

  const handleCloseDrawer = () => {
    handleStopTurnAudio();
    onClose();
  };

  const related = candidate ? applications.filter(a=>candidate.applicantId ? a.applicantId===candidate.applicantId : a.id===candidate.id || (token==='preview-recruiter' && a.email.toLowerCase()===candidate.email.toLowerCase())) : [];
  const selectTab=(next:typeof tab)=>{handleStopTurnAudio();setTab(next);bodyRef.current?.scrollTo?.({top:0});};
  const renderTranscriptTurn=(turn:TranscriptTurn,idx:number)=>{
    const isPlaying=playingTurnId===turn.id;
    return <article className="review-transcript-turn" data-playing={isPlaying} key={turn.id}>
      <header><div><strong>Turn {idx+1}</strong><span>{formatModeLabel(turn.responseMode)}{turn.isFollowUp?' · Adaptive follow-up':''}</span></div><div className="review-transcript-actions"><strong>{turn.ungraded?'Unscored':turn.turnScore+'/100'}</strong><AudioPreviewButton active={isPlaying} label="Play turn" activeLabel="Stop audio" onClick={()=>handlePlayTurn(turn)}/></div></header>
      {isPlaying&&<div className="review-transcript-playing"><WaveformVisualizer active variant={playbackPhase==='candidate'?'candidate':'ai'} barCount={10} className="h-5"/><span>{playbackPhase==='candidate'?'Speaking candidate response…':'Speaking interviewer question…'}</span><strong>{playbackProgress}%</strong></div>}
      <div className="review-transcript-message"><span className="review-speaker">AI interviewer</span><p>{turn.question}</p></div>
      <div className="review-transcript-message"><span className="review-speaker">Candidate response</span><p>{turn.candidateAnswer}</p></div>
      <footer><div><strong>Rubric signals</strong><p>{turn.rubricSignal||'No rubric signals recorded.'}</p>{turn.observations?.length?<p>Review only: {turn.observations.join(' · ')}</p>:null}</div><span>{turn.durationSeconds}s response</span></footer>
    </article>;
  };
  if(!candidate)return null;
  const archivedRound=selectedRound==='current'?undefined:candidate.previousRounds?.find(r=>r.round===selectedRound);
  const visibleTranscript=archivedRound?(archivedRound.transcript||[]):candidate.transcript;
  const visibleRound=archivedRound?.round??candidate.interviewRound??1;
  return (
    <dialog ref={dialogRef} className="candidate-detail candidate-profile-modal" data-review-mode={mode} aria-labelledby="scorecard-drawer-title" onCancel={e=>{e.preventDefault();if(!decisionBusy&&!notesBusy)handleCloseDrawer();}} onClick={e=>{if(e.target===e.currentTarget&&!decisionBusy&&!notesBusy)handleCloseDrawer();}}>
      <div className="candidate-profile-modal-panel">
            <header className="candidate-profile-modal-header">
              <div className="candidate-profile-modal-title"><div><h2 id="scorecard-drawer-title">{mode==='profile'?'Candidate profile':'Candidate review'}</h2>{mode==='review'&&<div className="candidate-review-compact-identity"><RecordAvatar name={candidate.name} applicationId={candidate.id}/><div className="candidate-review-compact-copy"><strong>{candidate.name}</strong><p>{candidate.roleTitle}</p><span className="candidate-plain-status" data-status={candidate.status}>{candidate.status}</span></div></div>}</div><div className="candidate-review-header-actions">{mode==='review'&&onViewProfile&&<button type="button" className="candidate-directory-view" disabled={decisionBusy||notesBusy} onClick={()=>{handleStopTurnAudio();onViewProfile();}}>View profile</button>}<button type="button" onClick={handleCloseDrawer} aria-label="Close candidate scorecard drawer" disabled={decisionBusy||notesBusy} className="profile-media-close"><X size={21}/></button></div></div>
            </header>

            {mode==='review'&&decisionError&&<p role="alert" className="profile-error px-5">{decisionError}</p>}
{mode==='review'&&decisionNotice&&<p role="status" className="px-5">{decisionNotice}</p>}
            {mode==='review'&&<nav className="candidate-review-tabs" aria-label="Candidate review sections">
              {([['applications','Applications'],['history','Interview history'],['scorecard','Scorecard'],['notes','Recruiter notes']] as const).map(([id,label])=><button type="button" key={id} aria-pressed={tab===id} onClick={()=>selectTab(id)}>{label}</button>)}
            </nav>}
            {/* Scrollable Body */}
            <div ref={bodyRef} className="candidate-review-body flex-1 min-h-0 overflow-y-auto px-5 py-5 sm:px-6 space-y-5">
              {mode==='profile' && <>
              <SharedProfileIdentity candidate={candidate} profile={currentCareer?.profile}/>
              <div className="shared-profile-contact"><a href={`mailto:${candidate.email}`}>{candidate.email}</a><span>{candidate.roleTitle}</span></div>
              {!currentCareer ? <p role="status" className="career-empty">Loading profile…</p>
                : currentCareer.error ? <p className="career-empty">Professional profile is temporarily unavailable.</p>
                : currentCareer.profile ? <SharedCareerDetails key={candidate.id} profile={currentCareer.profile} resume={currentCareer.profile.resume?<SharedCandidateResume key={candidate.id+':'+currentCareer.profile.resume.updatedAt} applicationId={candidate.id} file={currentCareer.profile.resume}/>:undefined}/>
                : <p className="career-empty">No professional profile was shared for this application.</p>}
              </>}
              {mode==='review'&&tab==='applications' && <section className="career-review-panel"><h3>Applications with your hiring team</h3>
                <div className="candidate-review-history review-job-selector" aria-label="Choose an application">{related.map(a=><button type="button" key={a.id} aria-current={a.id===candidate.id?'true':undefined} onClick={()=>onSelectApplication(a.id)}><span className="review-job-icon"><BriefcaseBusiness size={18} aria-hidden="true"/></span><span className="review-job-copy"><strong>{a.roleTitle}</strong><small>Applied {new Date(a.appliedAt).toLocaleDateString('en-GB',{dateStyle:'medium'})}</small></span><span className="review-job-trailing"><span className="candidate-plain-status" data-status={a.status}>{a.status}</span><span className="review-job-selection" aria-hidden="true">{a.id===candidate.id&&<Check size={13}/>}</span></span></button>)}</div>
                <dl className="candidate-review-dates"><div><dt>Applied</dt><dd>{new Date(candidate.appliedAt).toLocaleDateString('en-GB',{dateStyle:'medium'})}</dd></div><div><dt>Current status</dt><dd data-stage={candidate.status}>{candidate.status}</dd></div></dl>
                <ApplicationJourney record={candidate}/>
              </section>}
              {mode==='review'&&tab==='scorecard' && <>
              <section className="review-score-overview">
                <div className="review-score-intro"><h3>Interview analytics</h3><dl className="review-score-dates"><div><dt>Applied</dt><dd>{new Date(candidate.appliedAt).toLocaleDateString('en-GB',{dateStyle:'medium'})}</dd></div><div><dt>Interview</dt><dd>{candidate.interviewedAt?new Date(candidate.interviewedAt).toLocaleDateString('en-GB',{dateStyle:'medium'}):'Not completed'}</dd></div></dl></div>
                <div className="review-overall-score"><span>Overall score</span><strong>{candidate.interviewedAt ? candidate.overallScore+'%' : '—'}</strong>{candidate.interviewedAt&&<div className="review-overall-meter" aria-hidden="true"><i style={{width:Math.min(100,Math.max(0,candidate.overallScore))+'%'}}/></div>}</div>
              </section>
              {candidate.interviewedAt ? <>
              <section className="review-score-summary">
                <h3>AI rubric summary</h3><p>{candidate.summary}</p>
                <div className="review-score-integrity"><ShieldCheck size={17}/><div><strong>Rubric-locked semantic evaluation · Zero visual/facial scoring</strong>{candidate.integrityNote&&<p>{candidate.integrityNote}</p>}</div></div>
              </section>
              <section className="review-competencies"><header><h3>Competency breakdown</h3><span>Score out of 100</span></header>
                <div className="review-competency-grid">{COMPETENCY_META.map(comp=>{const value=candidate.scores[comp.key];return <div className="review-competency-row" key={comp.key}><span>{comp.label}</span><div className="review-competency-track" aria-hidden="true"><i style={{width:Math.min(100,Math.max(0,value))+'%'}}/></div><strong>{value}<small>/100</small></strong></div>})}</div>
              </section>
              <div className="review-evidence-grid">
                <section className="review-evidence-card" data-kind="strengths">
                  <h3><Sparkles size={17} aria-hidden="true"/>Verified strengths</h3>
                  {candidate.strengths.length?<ul>{candidate.strengths.map((item,idx)=><li key={idx}>{item}</li>)}</ul>:<p className="review-evidence-empty">No verified strengths recorded yet.</p>}
                </section>
                <section className="review-evidence-card" data-kind="growth">
                  <h3><ClipboardCheck size={17} aria-hidden="true"/>Probe / growth areas</h3>
                  {candidate.improvements.length?<ul>{candidate.improvements.map((item,idx)=><li key={idx}>{item}</li>)}</ul>:<p className="review-evidence-empty">No growth areas recorded yet.</p>}
                </section>
              </div>

              </> : <div className="review-score-empty">Interview scores will appear after the candidate completes an interview.</div>}
              </>}
              {mode==='review'&&tab==='history' && <>
              <RecruiterSessionControls key={candidate.id} applicationId={candidate.id}/>
              <section className="career-review-panel"><h3>Interview history</h3><div className="candidate-review-history review-job-selector" aria-label="Choose a job interview">
                {related.filter(a=>a.interviewedAt||a.interviewSchedule).map(a=><button type="button" key={a.id} aria-current={a.id===candidate.id?'true':undefined} onClick={()=>onSelectApplication(a.id)}><span className="review-job-icon"><CalendarClock size={18} aria-hidden="true"/></span><span className="review-job-copy"><strong>{a.roleTitle}</strong><small>{a.interviewedAt?'Completed '+new Date(a.interviewedAt).toLocaleString('en-GB'):a.interviewSchedule?'Scheduled '+new Date(a.interviewSchedule.startsAt).toLocaleString('en-GB'):'Not scheduled'}</small></span><span className="review-job-trailing"><strong className="review-interview-result" data-result={a.interviewedAt?'complete':'pending'}>{a.interviewedAt?a.overallScore+'%':a.interviewTerminatedAt?'Ended':a.status==='Rejected'?'Rejected':'Scheduled'}</strong><span className="review-job-selection" aria-hidden="true">{a.id===candidate.id&&<Check size={13}/>}</span></span></button>)}
                {!related.some(a=>a.interviewedAt||a.interviewSchedule)&&<p className="career-empty">No interviews have been scheduled or completed.</p>}
              </div></section>
              {!!candidate.previousRounds?.length&&<section className="review-round-picker"><h3>Interview rounds</h3><div role="group" aria-label="Select interview round">{[...(candidate.previousRounds||[])].sort((a,b)=>a.round-b.round).map(round=><button type="button" key={round.round} aria-pressed={selectedRound===round.round} onClick={()=>{handleStopTurnAudio();setSelectedRound(round.round);}}>Round {round.round}<small>{round.overallScore}%</small></button>)}<button type="button" aria-pressed={selectedRound==='current'} onClick={()=>{handleStopTurnAudio();setSelectedRound('current');}}>Round {candidate.interviewRound||1}<small>{candidate.interviewedAt?candidate.overallScore+'%':'Current'}</small></button></div></section>}
              {archivedRound&&<section className="career-review-panel"><h3>Round {archivedRound.round} · {archivedRound.overallScore}%</h3><p className="career-empty">{new Date(archivedRound.completedAt).toLocaleString()}</p>{archivedRound.summary&&<p className="mt-3">{archivedRound.summary}</p>}<dl className="candidate-review-dates">{COMPETENCY_META.map(meta=><div key={meta.key}><dt>{meta.label}</dt><dd>{archivedRound.scores[meta.key]}%</dd></div>)}</dl></section>}
              <section className="review-transcript">
                <header><div><h3>Round {visibleRound} transcript</h3><p>{visibleTranscript.length} {visibleTranscript.length===1?'turn':'turns'} · Question and response playback</p></div></header>
                {visibleTranscript.length?visibleTranscript.map((turn,idx)=>renderTranscriptTurn(turn,idx)): <div className="review-score-empty">No interview responses recorded yet.</div>}
              </section>
              </>}
              {mode==='review'&&tab==='notes' && <div className="review-notes-panel space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="recruiter-notes-input"
                    className="review-notes-title"
                  >
                    Recruiter notes
                  </label>
                  {notesSavedBanner && (
                    <span
                      role="status"
                      className="review-notes-saved"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#aa2630]" />
                      Saved
                    </span>
                  )}
                </div>
                <p className="career-empty">Private to your hiring workspace. Candidates cannot see these notes.</p>
                <textarea
                  id="recruiter-notes-input"
                  rows={3}
                  value={notesDraft}
                  onChange={(e) => setNotesDraft(e.target.value)}
                  placeholder="Add hiring manager calibration notes, interview panel scheduling context, or follow-up prompts…"
                  className="review-notes-input"
                />
                {notesError&&<p role="alert" className="profile-error">{notesError}</p>}
                <div className="flex justify-end">
                  <GradientButton
                    size="sm"
                    variant="primary"
                    disabled={notesBusy}
                    onClick={()=>void handleSaveNotes()}
                  >
                    <Save className="h-3.5 w-3.5" aria-hidden="true" />
                    {notesBusy?'Saving…':'Save Notes'}
                  </GradientButton>
                </div>
              </div>}
            </div>
              {/* Quick Decision Actions */}
              {mode==='review'&&<div className="candidate-decision-footer">
                <span className="font-sans text-[11px] font-semibold uppercase tracking-[0.12em] text-[#705b5d]">
                  Application status
                </span>
                <div className="candidate-decision-actions"><SelectDropdown stageColors ariaLabel="Pipeline decision" openUpward value={decisionChoice??candidate.status} disabled={decisionBusy} options={[{value:'Screening passed',label:'Pass screening'},{value:'Hired',label:'Mark hired'},{value:'Shortlisted',label:'Shortlist'},{value:'Advanced',label:'Advance'},{value:'Rejected',label:'Reject'},...(!['Screening passed','Hired','Shortlisted','Advanced','Rejected'].includes(candidate.status)?[{value:candidate.status,label:candidate.status}]:[])]} onChange={value=>setDecisionChoice(value as CandidateStatus)}/><button type="button" className="browse-apply-button" disabled={decisionBusy||!decisionChoice||decisionChoice===candidate.status} onClick={()=>{if(decisionChoice)void decide(decisionChoice)}}>{decisionBusy?'Saving…':'Update status'}</button></div>
              </div>}
      </div>
    </dialog>
  );
}
