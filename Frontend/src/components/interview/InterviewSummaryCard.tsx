import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  GitBranch,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Square,
  TrendingUp,
} from 'lucide-react';
import type {
  CandidateRecord,
  CompetencyScores,
  VoiceSettings,
} from '../../types/domain';
import { speakText, stopAllSpeech, type SpeakHandle } from '../../utils/tts';
import {
  GradientButton,
  WaveformVisualizer,
  recruiterInsightsVisualImg,
} from '../layout/BrandPrimitives';

export interface InterviewSummaryCardProps {
  record: CandidateRecord;
  voiceSettings: VoiceSettings;
  fastPreview: boolean;
  onStartAnother: () => void;
}

const COMPETENCY_META: Array<{
  key: keyof CompetencyScores;
  label: string;
  barClass: string;
}> = [
  {
    key: 'technical',
    label: 'Technical Depth',
    barClass: 'bg-[#f03737]',
  },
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

export function InterviewSummaryCard({
  record,
  voiceSettings,
  fastPreview,
  onStartAnother,
}: InterviewSummaryCardProps) {
  const [playingTurnId, setPlayingTurnId] = useState<string | null>(null);
  const [playProgress, setPlayProgress] = useState(0);

  const speakHandleRef = useRef<SpeakHandle | null>(null);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      speakHandleRef.current?.cancel();
      speakHandleRef.current = null;
      stopAllSpeech();
    };
  }, []);

  const handleReplayTurn = async (turnId: string, answerText: string) => {
    if (playingTurnId === turnId) {
      speakHandleRef.current?.cancel();
      speakHandleRef.current = null;
      setPlayingTurnId(null);
      setPlayProgress(0);
      return;
    }

    speakHandleRef.current?.cancel();
    setPlayingTurnId(turnId);
    setPlayProgress(0);

    const handle = speakText(
      answerText,
      {
        voiceName: voiceSettings.candidateVoiceName,
        rate: voiceSettings.rate,
        fastPreview,
      },
      {
        onProgress: (p) => {
          if (isMountedRef.current) setPlayProgress(p);
        },
      }
    );
    speakHandleRef.current = handle;

    const res = await handle.promise;
    if (res.cancelled || !isMountedRef.current) return;

    if (speakHandleRef.current === handle) {
      speakHandleRef.current = null;
    }
    setPlayingTurnId(null);
    setPlayProgress(0);
  };

  // Animated SVG ring math
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const targetOffset =
    circumference - (Math.max(0, Math.min(100, record.overallScore)) / 100) * circumference;

  return (
    <div className="space-y-6">
      {/* Saved Confirmation Banner */}
      <div
        role="status"
        className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#eb7b5c]/60 bg-white px-5 py-4 shadow-xs"
      >
        <div className="flex items-center gap-3">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-full coral-orchid-pill">
            <CheckCircle2 className="h-5 w-5 text-[#1b141c]" aria-hidden="true" />
          </span>
          <div>
            <p className="text-sm font-bold text-[#1b141c]">
              Saved to Recruiter Pipeline
            </p>
            <p className="text-xs text-[#4c3f4e]">
              {record.name}&apos;s rubric scorecard and {record.transcript.length}-turn
              TTS transcript are now live in the Recruiter Command Hub.
            </p>
          </div>
        </div>

        <Link to="/recruiter">
          <GradientButton variant="primary" size="sm">
            View in Recruiter Dashboard
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </GradientButton>
        </Link>
      </div>

      {/* Main Scorecard Grid */}
      <div className="grid gap-6 lg:grid-cols-12 items-start">
        {/* Left: Score Ring + Competency Breakdown */}
        <div className="lg:col-span-5 min-w-0 surface-card relative overflow-hidden rounded-3xl p-6 sm:p-7 space-y-6">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-1 brand-ribbon" aria-hidden="true" />
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="min-w-0">
              <span className="inline-flex items-center gap-1.5 rounded-full coral-orchid-pill px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-[0.1em]">
                <Award className="h-3.5 w-3.5" aria-hidden="true" />
                Interview Complete
              </span>
              <h1 className="mt-2.5 font-display text-2xl sm:text-3xl font-bold text-[#1b141c] tracking-[-0.025em]">
                {record.name}
              </h1>
              <p className="text-xs text-[#4c3f4e] mt-0.5">{record.roleTitle}</p>
            </div>

            {/* Animated Score Ring */}
            <div className="relative flex h-32 w-32 shrink-0 items-center justify-center">
              <svg
                viewBox="0 0 128 128"
                className="h-32 w-32 -rotate-90"
                aria-label={`Overall rubric score ${record.overallScore} out of 100`}
              >
                <defs>
                  <linearGradient id="scoreRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#f03737" />
                    <stop offset="52%" stopColor="#eb7b5c" />
                    <stop offset="100%" stopColor="#bb8dc1" />
                  </linearGradient>
                </defs>
                <circle
                  cx="64"
                  cy="64"
                  r={radius}
                  fill="none"
                  stroke="#ece5eb"
                  strokeWidth="10"
                />
                <motion.circle
                  cx="64"
                  cy="64"
                  r={radius}
                  fill="none"
                  stroke="url(#scoreRingGrad)"
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  initial={{ strokeDashoffset: circumference }}
                  animate={{ strokeDashoffset: targetOffset }}
                  transition={{ duration: 0.9, ease: 'easeOut' }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-display text-3xl font-bold text-[#1b141c] tabular-nums leading-none">
                  {record.overallScore}
                </span>
                <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#68586a] mt-1">
                  / 100
                </span>
              </div>
            </div>
          </div>

          <p className="rounded-2xl bg-[#f7f3f7] border border-[#bb8dc1]/30 p-4 text-xs leading-relaxed text-[#4c3f4e]">
            {record.summary}
          </p>

          {/* 4 Competency Breakdown Bars */}
          <div className="space-y-3.5">
            <h2 className="font-mono text-[11px] font-bold uppercase tracking-[0.12em] text-[#68586a]">
              Competency Breakdown
            </h2>
            {COMPETENCY_META.map((item) => {
              const score = record.scores[item.key];
              return (
                <div key={item.key} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#1b141c]">
                      {item.label}
                    </span>
                    <span className="font-mono font-bold text-[#1b141c] tabular-nums">
                      {score}/100
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#ece5eb]">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${score}%` }}
                      transition={{ duration: 0.7, ease: 'easeOut' }}
                      className={`h-full rounded-full ${item.barClass}`}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Strengths & Growth Areas */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1 pt-2">
            <div className="rounded-2xl border border-[#bb8dc1]/30 bg-[#f7f3f7] p-4 space-y-2">
              <div className="flex items-center gap-1.5 font-display text-xs font-bold text-[#1b141c]">
                <Sparkles className="h-3.5 w-3.5 text-[#c81e1e]" aria-hidden="true" />
                Key Strengths
              </div>
              <ul className="space-y-1.5 text-xs text-[#4c3f4e]">
                {record.strengths.map((item, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#eb7b5c]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-[#bb8dc1]/30 bg-white p-4 space-y-2">
              <div className="flex items-center gap-1.5 font-display text-xs font-bold text-[#1b141c]">
                <TrendingUp className="h-3.5 w-3.5 text-[#c81e1e]" aria-hidden="true" />
                Growth &amp; Follow-Up Focus
              </div>
              <ul className="space-y-1.5 text-xs text-[#4c3f4e]">
                {record.improvements.map((item, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#bb8dc1]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Integrity Audit Card */}
          <div className="rounded-2xl border border-[#bb8dc1]/35 bg-[#f7f3f7] p-4 flex items-center gap-3.5">
            <img
              src={recruiterInsightsVisualImg}
              alt="Define.ai rubric audit prism visual"
              className="h-14 w-16 rounded-xl object-cover border border-[#bb8dc1]/30 shrink-0"
            />
            <div className="space-y-1 min-w-0">
              <div className="flex items-center gap-1.5 font-display text-xs font-bold text-[#1b141c]">
                <ShieldCheck className="h-3.5 w-3.5 text-[#c81e1e]" aria-hidden="true" />
                Explainability Audit Record
              </div>
              <p className="text-[11px] leading-relaxed text-[#4c3f4e]">
                {record.integrityNote}
              </p>
            </div>
          </div>
        </div>

        {/* Right: Full Q&A Transcript with TTS Replay */}
        <div className="lg:col-span-7 min-w-0 surface-card rounded-3xl p-6 sm:p-7 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#ece5eb] pb-4">
            <div>
              <h2 className="font-display text-lg sm:text-xl font-bold text-[#1b141c]">
                Full Interview Transcript &amp; TTS Replay
              </h2>
              <p className="text-xs text-[#4c3f4e] mt-0.5">
                Replay any candidate response using{' '}
                <span className="font-mono font-semibold text-[#1b141c]">
                  {voiceSettings.candidateVoiceName}
                </span>
                .
              </p>
            </div>
            <WaveformVisualizer
              active={playingTurnId !== null}
              variant="candidate"
              barCount={10}
              className="h-6"
            />
          </div>

          <div className="space-y-4">
            {record.transcript.map((turn, idx) => {
              const isPlaying = playingTurnId === turn.id;
              return (
                <div
                  key={turn.id}
                  className={`rounded-2xl border border-[#bb8dc1]/30 border-l-[3px] ${
                    turn.isFollowUp ? 'border-l-[#bb8dc1]' : 'border-l-[#eb7b5c]'
                  } bg-[#f7f3f7] p-5 space-y-3`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-[#1b141c] px-2.5 py-0.5 font-mono text-[11px] font-bold text-white tabular-nums">
                        Turn {idx + 1}
                      </span>
                      {turn.isFollowUp && (
                        <span className="inline-flex items-center gap-1 rounded-full coral-orchid-pill px-2.5 py-0.5 font-mono text-[11px] font-bold">
                          <GitBranch className="h-3 w-3" aria-hidden="true" />
                          Adaptive Follow-Up
                        </span>
                      )}
                      <span className="rounded-full bg-white border border-[#bb8dc1]/35 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#4c3f4e] uppercase">
                        {turn.responseMode}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="rounded-md bg-white border border-[#bb8dc1]/30 px-2 py-0.5 font-mono text-xs font-bold text-[#c81e1e] tabular-nums">
                        Score: {turn.turnScore}/100
                      </span>
                      <GradientButton
                        variant={isPlaying ? 'orchid' : 'secondary'}
                        size="sm"
                        onClick={() =>
                          handleReplayTurn(turn.id, turn.candidateAnswer)
                        }
                      >
                        {isPlaying ? (
                          <>
                            <Square className="h-3 w-3" aria-hidden="true" />
                            Stop TTS
                          </>
                        ) : (
                          <>
                            <Play className="h-3 w-3 text-[#c81e1e]" aria-hidden="true" />
                            Play Answer via TTS
                          </>
                        )}
                      </GradientButton>
                    </div>
                  </div>

                  <p className="text-sm font-bold text-[#1b141c] leading-snug">
                    {turn.question}
                  </p>

                  <p className="rounded-2xl bg-white p-4 text-sm leading-relaxed text-[#4c3f4e] border border-[#ece5eb]">
                    {turn.candidateAnswer}
                  </p>

                  {isPlaying && (
                    <div className="space-y-1">
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#ece5eb]">
                        <div
                          className="h-full brand-ribbon transition-all duration-100"
                          style={{ width: `${Math.round(playProgress * 100)}%` }}
                        />
                      </div>
                      <div className="flex justify-end font-mono text-[10px] font-semibold text-[#4c3f4e] tabular-nums">
                        {Math.round(playProgress * 100)}%
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#68586a]">
                    <span>
                      Rubric Signal:{' '}
                      <strong className="text-[#1b141c]">{turn.rubricSignal}</strong>
                    </span>
                    <span className="font-mono tabular-nums">{turn.durationSeconds}s</span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Footer CTAs */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#ece5eb]">
            <GradientButton
              variant="secondary"
              size="md"
              onClick={() => {
                speakHandleRef.current?.cancel();
                stopAllSpeech();
                onStartAnother();
              }}
            >
              <RotateCcw className="h-4 w-4 text-[#c81e1e]" aria-hidden="true" />
              Start Another Interview
            </GradientButton>

            <Link to="/recruiter">
              <GradientButton variant="primary" size="md">
                View in Recruiter Dashboard
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </GradientButton>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
