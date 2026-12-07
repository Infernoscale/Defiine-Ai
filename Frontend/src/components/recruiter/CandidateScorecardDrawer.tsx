import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CheckCircle2,
  ClipboardCheck,
  MessageSquare,
  Save,
  ShieldCheck,
  Sparkles,
  Square,
  ThumbsDown,
  TrendingUp,
  Volume2,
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
  GradientButton,
  StatusPill,
  WaveformVisualizer,
  recruiterInsightsVisualImg,
} from '../layout/BrandPrimitives';

interface CandidateScorecardDrawerProps {
  candidate: CandidateRecord | null;
  voiceSettings: VoiceSettings;
  onClose: () => void;
  onUpdateStatus: (candidateId: string, status: CandidateStatus) => void;
  onUpdateNotes: (candidateId: string, recruiterNotes: string) => void;
  returnFocusRef: React.RefObject<HTMLElement | null>;
}

const COMPETENCY_META: Array<{
  key: keyof CompetencyScores;
  label: string;
  barClass: string;
}> = [
  { key: 'technical', label: 'Technical Depth', barClass: 'bg-[#f03737]' },
  {
    key: 'communication',
    label: 'Communication Clarity',
    barClass: 'bg-[#eb7b5c]',
  },
  {
    key: 'problemSolving',
    label: 'Problem Solving',
    barClass: 'bg-[#bb8dc1]',
  },
  {
    key: 'roleAlignment',
    label: 'Role Alignment',
    barClass: 'bg-[#1b141c]',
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
  returnFocusRef,
}: CandidateScorecardDrawerProps) {
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const wasOpenRef = useRef(false);
  const isMountedRef = useRef(true);
  const playbackRunIdRef = useRef(0);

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
      setNotesSavedBanner(false);
    }
    // Stop any turn audio when switching candidate or closing drawer
    playbackRunIdRef.current += 1;
    stopAllSpeech();
    setPlayingTurnId(null);
    setPlaybackPhase(null);
    setPlaybackProgress(0);
  }, [candidate?.id]);

  // Accessible focus management & Escape key handling
  useEffect(() => {
    if (candidate) {
      wasOpenRef.current = true;
      const focusTimer = setTimeout(() => {
        closeBtnRef.current?.focus();
      }, 20);

      const handleKeyDown = (event: KeyboardEvent) => {
        if (event.key === 'Escape') {
          event.preventDefault();
          onClose();
        }
      };
      window.addEventListener('keydown', handleKeyDown);
      return () => {
        clearTimeout(focusTimer);
        window.removeEventListener('keydown', handleKeyDown);
      };
    } else if (wasOpenRef.current) {
      wasOpenRef.current = false;
      stopAllSpeech();
      setPlayingTurnId(null);
      setPlaybackPhase(null);
      setPlaybackProgress(0);
      const target = returnFocusRef.current;
      if (target && typeof target.focus === 'function') {
        setTimeout(() => target.focus(), 10);
      }
    }
  }, [candidate, onClose, returnFocusRef]);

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

  const handleSaveNotes = () => {
    if (!candidate) return;
    onUpdateNotes(candidate.id, notesDraft);
    setNotesSavedBanner(true);
    setTimeout(() => {
      if (isMountedRef.current) {
        setNotesSavedBanner(false);
      }
    }, 2400);
  };

  const handleCloseDrawer = () => {
    handleStopTurnAudio();
    onClose();
  };

  return (
    <AnimatePresence>
      {candidate && (
        <div className="fixed inset-0 z-50 flex justify-end">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={handleCloseDrawer}
            aria-hidden="true"
            className="fixed inset-0 bg-[#1b141c]/45 backdrop-blur-xs"
          />

          {/* Slide-over Panel */}
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="scorecard-drawer-title"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 280 }}
            className="relative z-10 flex h-full w-full max-w-2xl flex-col bg-[#f7f3f7] shadow-2xl border-l border-[#bb8dc1]/45"
          >
            {/* Sticky Drawer Header */}
            <div className="relative overflow-hidden border-b border-[#bb8dc1]/35 bg-white px-5 py-5 sm:px-6">
              <span
                className="brand-ribbon pointer-events-none absolute inset-x-0 top-0 h-1"
                aria-hidden="true"
              />
              <div className="flex items-start justify-between gap-4 pt-0.5">
                <div className="flex items-start gap-4 min-w-0">
                  <img
                    src={recruiterInsightsVisualImg}
                    alt="Define.ai candidate rubric scorecard accent"
                    className="hidden sm:block h-16 w-20 shrink-0 rounded-2xl object-cover border border-[#bb8dc1]/40 shadow-xs"
                  />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2
                        id="scorecard-drawer-title"
                        className="font-display text-xl font-bold tracking-tight text-[#1b141c] truncate"
                      >
                        {candidate.name}
                      </h2>
                      <StatusPill status={candidate.status} />
                      {candidate.isNewSubmission && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#eb7b5c]/40 border border-[#eb7b5c] px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#1b141c]">
                          New AI Interview
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-sm font-medium text-[#4c3f4e]">
                      {candidate.roleTitle}
                    </p>
                    <p className="font-mono text-[11px] text-[#68586a]">
                      {candidate.email}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <div className="rounded-2xl bg-[#ece5eb]/85 px-3.5 py-2 text-center border border-[#bb8dc1]/45 shadow-[inset_0_1px_0_rgba(255,255,255,0.85)]">
                    <span className="block font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-[#68586a]">
                      OVERALL
                    </span>
                    <span className="font-display text-2xl font-bold leading-tight text-[#1b141c] tabular-nums">
                      {candidate.overallScore > 0
                        ? candidate.overallScore
                        : '—'}
                    </span>
                  </div>
                  <button
                    ref={closeBtnRef}
                    type="button"
                    onClick={handleCloseDrawer}
                    aria-label="Close candidate scorecard drawer"
                    className="rounded-full border border-[#bb8dc1]/45 bg-white p-2 text-[#1b141c] hover:bg-[#ece5eb] transition-colors cursor-pointer"
                  >
                    <X className="h-5 w-5" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {/* Quick Decision Actions */}
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#ece5eb]">
                <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#68586a]">
                  Pipeline Decision
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <GradientButton
                    size="sm"
                    variant={
                      candidate.status === 'Shortlisted'
                        ? 'orchid'
                        : 'secondary'
                    }
                    onClick={() =>
                      onUpdateStatus(candidate.id, 'Shortlisted')
                    }
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Shortlist
                  </GradientButton>
                  <button
                    type="button"
                    onClick={() => onUpdateStatus(candidate.id, 'Advanced')}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold transition-all cursor-pointer border ${
                      candidate.status === 'Advanced'
                        ? 'bg-[#1b141c] text-white border-[#1b141c] shadow-xs'
                        : 'bg-white text-[#1b141c] border-[#1b141c]/35 hover:bg-[#ece5eb]'
                    }`}
                  >
                    <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
                    Advance
                  </button>
                  <GradientButton
                    size="sm"
                    variant={
                      candidate.status === 'Rejected' ? 'primary' : 'secondary'
                    }
                    onClick={() => onUpdateStatus(candidate.id, 'Rejected')}
                  >
                    <ThumbsDown className="h-3.5 w-3.5" aria-hidden="true" />
                    Reject
                  </GradientButton>
                </div>
              </div>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6 space-y-5">
              {/* Executive Summary & Compliance Box */}
              <div className="surface-card rounded-3xl p-5 space-y-4">
                <div>
                  <h3 className="font-mono text-[11px] font-bold uppercase tracking-[0.12em] text-[#68586a]">
                    AI Rubric Summary
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#1b141c]">
                    {candidate.summary}
                  </p>
                </div>

                <div className="flex items-start gap-2.5 rounded-2xl border border-[#bb8dc1]/40 bg-[#ece5eb]/65 px-4 py-3">
                  <ShieldCheck
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#c81e1e]"
                    aria-hidden="true"
                  />
                  <div className="text-xs leading-relaxed text-[#1b141c]">
                    <span className="font-bold">
                      Rubric-locked semantic evaluation · Zero visual/facial scoring
                    </span>
                    <span className="block text-[#4c3f4e] mt-0.5">
                      {candidate.integrityNote}
                    </span>
                  </div>
                </div>
              </div>

              {/* 4 Competency Breakdown Bars */}
              <div className="surface-card rounded-3xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-sm font-bold text-[#1b141c]">
                    Competency Breakdown
                  </h3>
                  <span className="rounded-full bg-[#f7f3f7] px-2.5 py-0.5 font-mono text-[11px] font-medium text-[#68586a] border border-[#bb8dc1]/25">
                    0–100 Rubric Scale
                  </span>
                </div>
                <div className="grid gap-3.5 sm:grid-cols-2">
                  {COMPETENCY_META.map((comp) => {
                    const value = candidate.scores[comp.key];
                    return (
                      <div
                        key={comp.key}
                        className="rounded-2xl bg-[#f7f3f7] p-3.5 border border-[#bb8dc1]/30 shadow-[inset_0_1px_0_rgba(255,255,255,0.85)]"
                      >
                        <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#1b141c]">
                          <span>{comp.label}</span>
                          <span className="font-mono text-xs font-bold tabular-nums">
                            {value}/100
                          </span>
                        </div>
                        <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-[#ece5eb]">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${comp.barClass}`}
                            style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Strengths & Growth Areas */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="surface-card rounded-3xl p-5">
                  <h3 className="flex items-center gap-1.5 font-display text-sm font-bold text-[#1b141c]">
                    <Sparkles
                      className="h-4 w-4 text-[#eb7b5c]"
                      aria-hidden="true"
                    />
                    Verified Strengths
                  </h3>
                  <ul className="mt-3 space-y-2 text-xs leading-relaxed text-[#4c3f4e]">
                    {candidate.strengths.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span
                          className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#eb7b5c]"
                          aria-hidden="true"
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="surface-card rounded-3xl p-5">
                  <h3 className="flex items-center gap-1.5 font-display text-sm font-bold text-[#1b141c]">
                    <ClipboardCheck
                      className="h-4 w-4 text-[#bb8dc1]"
                      aria-hidden="true"
                    />
                    Probe / Growth Areas
                  </h3>
                  <ul className="mt-3 space-y-2 text-xs leading-relaxed text-[#4c3f4e]">
                    {candidate.improvements.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span
                          className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#bb8dc1]"
                          aria-hidden="true"
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Full Q&A Transcript with TTS Replay */}
              <div className="surface-card rounded-3xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="flex items-center gap-1.5 font-display text-sm font-bold text-[#1b141c]">
                      <MessageSquare
                        className="h-4 w-4 text-[#c81e1e]"
                        aria-hidden="true"
                      />
                      Full Q&amp;A Transcript ({candidate.transcript.length}{' '}
                      {candidate.transcript.length === 1 ? 'Turn' : 'Turns'})
                    </h3>
                    <p className="text-xs text-[#68586a]">
                      Replay AI interviewer question + Candidate TTS response turn-by-turn
                    </p>
                  </div>
                </div>

                {candidate.transcript.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-[#bb8dc1]/45 bg-[#f7f3f7] p-5 text-center">
                    <p className="text-xs font-medium text-[#4c3f4e]">
                      Candidate has not completed their AI interview turns yet.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {candidate.transcript.map((turn, idx) => {
                      const isPlaying = playingTurnId === turn.id;
                      return (
                        <article
                          key={turn.id}
                          className={`rounded-2xl border p-4 transition-colors ${
                            isPlaying
                              ? 'border-[#f03737] bg-white shadow-sm'
                              : 'border-[#bb8dc1]/30 bg-[#f7f3f7]/75'
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="rounded-full bg-[#1b141c] px-2.5 py-0.5 font-mono text-[11px] font-bold text-white tabular-nums">
                                Turn {idx + 1}
                              </span>
                              {turn.isFollowUp && (
                                <span className="rounded-full bg-[#bb8dc1]/45 border border-[#bb8dc1] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#1b141c]">
                                  Adaptive Follow-Up
                                </span>
                              )}
                              <span className="rounded-full bg-white px-2.5 py-0.5 font-mono text-[10px] font-medium text-[#4c3f4e] border border-[#bb8dc1]/30">
                                {formatModeLabel(turn.responseMode)}
                              </span>
                            </div>

                            <div className="flex items-center gap-2">
                              <span className="font-mono text-xs font-bold text-[#1b141c] tabular-nums">
                                Score {turn.turnScore}/100
                              </span>
                              <button
                                type="button"
                                onClick={() => handlePlayTurn(turn)}
                                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                                  isPlaying
                                    ? 'bg-[#c81e1e] text-white'
                                    : 'bg-white text-[#1b141c] border border-[#bb8dc1]/50 hover:bg-[#ece5eb]'
                                }`}
                              >
                                {isPlaying ? (
                                  <>
                                    <Square
                                      className="h-3 w-3 fill-current"
                                      aria-hidden="true"
                                    />
                                    Stop Audio
                                  </>
                                ) : (
                                  <>
                                    <Volume2
                                      className="h-3.5 w-3.5 text-[#c81e1e]"
                                      aria-hidden="true"
                                    />
                                    Play Turn (TTS)
                                  </>
                                )}
                              </button>
                            </div>
                          </div>

                          {isPlaying && (
                            <div className="mt-3 flex items-center justify-between gap-3 rounded-xl bg-[#ece5eb]/70 px-3 py-2 border border-[#bb8dc1]/40">
                              <div className="flex items-center gap-2.5">
                                <WaveformVisualizer
                                  active
                                  variant={
                                    playbackPhase === 'candidate'
                                      ? 'candidate'
                                      : 'ai'
                                  }
                                  barCount={10}
                                  className="h-5"
                                />
                                <span className="text-xs font-semibold text-[#1b141c]">
                                  {playbackPhase === 'candidate'
                                    ? 'Speaking Candidate TTS Response…'
                                    : 'Speaking AI Interviewer Question…'}
                                </span>
                              </div>
                              <span className="font-mono text-xs font-bold text-[#4c3f4e] tabular-nums">
                                {playbackProgress}%
                              </span>
                            </div>
                          )}

                          <div className="mt-3 space-y-2.5">
                            <div>
                              <span className="font-mono text-[10px] font-bold uppercase tracking-[0.1em] text-[#68586a]">
                                AI Interviewer
                              </span>
                              <p className="mt-0.5 text-xs font-semibold leading-relaxed text-[#1b141c]">
                                {turn.question}
                              </p>
                            </div>
                            <div className="rounded-xl bg-white p-3 border border-[#bb8dc1]/25">
                              <span className="font-mono text-[10px] font-bold uppercase tracking-[0.1em] text-[#68586a]">
                                Candidate Response
                              </span>
                              <p className="mt-1 text-xs leading-relaxed text-[#4c3f4e]">
                                {turn.candidateAnswer}
                              </p>
                            </div>
                            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#68586a]">
                              <span>
                                <strong className="text-[#4c3f4e]">
                                  Rubric Signals:
                                </strong>{' '}
                                {turn.rubricSignal}
                              </span>
                              <span className="font-mono tabular-nums">
                                {turn.durationSeconds}s response
                              </span>
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Editable Recruiter Notes */}
              <div className="surface-card rounded-3xl p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="recruiter-notes-input"
                    className="font-display text-sm font-bold text-[#1b141c]"
                  >
                    Recruiter Calibration Notes
                  </label>
                  {notesSavedBanner && (
                    <span
                      role="status"
                      className="inline-flex items-center gap-1 rounded-full bg-[#eb7b5c]/35 px-2.5 py-0.5 font-mono text-xs font-semibold text-[#1b141c]"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#c81e1e]" />
                      Saved
                    </span>
                  )}
                </div>
                <textarea
                  id="recruiter-notes-input"
                  rows={3}
                  value={notesDraft}
                  onChange={(e) => setNotesDraft(e.target.value)}
                  placeholder="Add hiring manager calibration notes, interview panel scheduling context, or follow-up prompts…"
                  className="w-full rounded-2xl border border-[#bb8dc1]/45 bg-white p-3.5 text-sm text-[#1b141c] placeholder:text-[#68586a] focus:border-[#c81e1e] focus:ring-2 focus:ring-[#c81e1e]/20 focus:outline-none transition-colors"
                />
                <div className="flex justify-end">
                  <GradientButton
                    size="sm"
                    variant="primary"
                    onClick={handleSaveNotes}
                  >
                    <Save className="h-3.5 w-3.5" aria-hidden="true" />
                    Save Notes
                  </GradientButton>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
