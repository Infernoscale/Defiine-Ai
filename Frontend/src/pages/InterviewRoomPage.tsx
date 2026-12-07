import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Camera,
  CheckCircle2,
  Maximize2,
  Mic,
  Minimize2,
  ShieldCheck,
  Video,
  Volume2,
  AlertCircle,
} from 'lucide-react';
import { DefineLogo, GradientButton } from '../components/layout/BrandPrimitives';
import { useAuth } from '../context/AuthContext';
import { usePlatform } from '../context/PlatformContext';
import type { TranscriptTurn } from '../types/domain';

type PermissionState = 'pending' | 'granted' | 'denied';

export function InterviewRoomPage() {
  const { roleId } = useParams<{ roleId: string }>();
  const navigate = useNavigate();
  const { user, isAuthenticated, isAuthLoading } = useAuth();
  const { templates, completeInterview } = usePlatform();

  const job = useMemo(
    () => templates.find((t) => t.id === roleId) ?? templates[0] ?? null,
    [templates, roleId]
  );

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [stage, setStage] = useState<'setup' | 'live' | 'completed'>('setup');
  const [micStatus, setMicStatus] = useState<PermissionState>('pending');
  const [camStatus, setCamStatus] = useState<PermissionState>('pending');
  const [mediaError, setMediaError] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const [questionIndex, setQuestionIndex] = useState(0);
  const [answer, setAnswer] = useState('');
  const [turns, setTurns] = useState<TranscriptTurn[]>([]);
  const [finalScore, setFinalScore] = useState<number | null>(null);

  useEffect(() => {
    if (!isAuthLoading && !isAuthenticated) {
      navigate('/login?role=candidate', { replace: true });
    }
  }, [isAuthLoading, isAuthenticated, navigate]);

  const stopMediaTracks = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  }, []);

  const requestMediaPermissions = useCallback(async () => {
    setMediaError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setMicStatus('denied');
      setCamStatus('denied');
      setMediaError('Camera and microphone APIs are not supported in this browser.');
      return;
    }

    try {
      stopMediaTracks();
      const stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true,
      });
      streamRef.current = stream;
      setMicStatus(stream.getAudioTracks().length > 0 ? 'granted' : 'denied');
      setCamStatus(stream.getVideoTracks().length > 0 ? 'granted' : 'denied');
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch {
      // Try audio-only fallback if camera is missing/blocked
      try {
        const audioOnly = await navigator.mediaDevices.getUserMedia({
          audio: true,
          video: false,
        });
        streamRef.current = audioOnly;
        setMicStatus('granted');
        setCamStatus('denied');
        setMediaError(
          'Microphone granted, but camera access was denied or unavailable. Please allow camera access in your browser.'
        );
      } catch {
        setMicStatus('denied');
        setCamStatus('denied');
        setMediaError(
          'Please allow Microphone and Camera permissions in your browser address bar to continue.'
        );
      }
    }
  }, [stopMediaTracks]);

  useEffect(() => {
    if (isAuthenticated) {
      void requestMediaPermissions();
    }
    return () => {
      stopMediaTracks();
    };
  }, [isAuthenticated, requestMediaPermissions, stopMediaTracks]);

  useEffect(() => {
    if (videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
    }
  }, [stage]);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const enterFullscreen = async () => {
    try {
      if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
      }
    } catch {
      // Browser may block fullscreen if gesture context expired; continue cleanly
    }
  };

  const toggleFullscreen = async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await document.documentElement.requestFullscreen();
      }
    } catch {
      // Ignore fullscreen errors
    }
  };

  const handleBeginInterview = async () => {
    if (micStatus !== 'granted' || camStatus !== 'granted') {
      await requestMediaPermissions();
    }
    await enterFullscreen();
    setStage('live');
  };

  const handleSubmitTurn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!job) return;
    const trimmed = answer.trim();
    if (!trimmed) return;

    const questions = job.questions;
    const currentQ = questions[questionIndex];
    const wordCount = trimmed.split(/\s+/).length;
    const turnScore = Math.min(96, Math.max(68, 66 + Math.floor(wordCount / 2)));

    const turn: TranscriptTurn = {
      id: `turn-${Date.now()}-${questionIndex}`,
      questionIndex,
      question: currentQ?.prompt ?? 'Tell us about your relevant experience.',
      isFollowUp: false,
      candidateAnswer: trimmed,
      responseMode: 'voice',
      durationSeconds: Math.max(15, wordCount * 2),
      turnScore,
      rubricSignal:
        currentQ?.expectedSignals.slice(0, 2).join(', ') || 'Structured response',
      timestamp: new Date().toISOString(),
    };

    const nextTurns = [...turns, turn];
    setTurns(nextTurns);
    setAnswer('');

    if (questionIndex + 1 < questions.length) {
      setQuestionIndex((prev) => prev + 1);
      return;
    }

    const avg = Math.round(
      nextTurns.reduce((sum, t) => sum + t.turnScore, 0) / nextTurns.length
    );

    completeInterview({
      name: user?.name || 'Candidate',
      email: user?.email || 'candidate@define.ai',
      roleId: job.id,
      roleTitle: job.roleTitle,
      overallScore: avg,
      scores: {
        technical: avg,
        communication: Math.min(98, avg + 3),
        problemSolving: avg,
        roleAlignment: Math.max(70, avg - 2),
      },
      summary: `Completed ${nextTurns.length} structured AI interview questions for ${job.roleTitle}.`,
      strengths: ['Clear structured communication', 'Relevant role experience'],
      improvements: ['Include concrete latency or scale metrics'],
      integrityNote: 'Verified camera & microphone session',
      transcript: nextTurns,
    });

    setFinalScore(avg);
    stopMediaTracks();
    if (document.fullscreenElement) {
      try {
        await document.exitFullscreen();
      } catch {
        // Ignore
      }
    }
    setStage('completed');
  };

  if (isAuthLoading || !job) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#fafafa] text-sm text-[#4c3f4e]">
        Preparing interview room...
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#fafafa] text-[#1b141c]">
      {/* Studio Top Bar */}
      <header className="flex items-center justify-between gap-4 border-b border-[#ece5eb] bg-white px-6 py-3.5">
        <div className="flex items-center gap-4">
          <DefineLogo size="sm" />
          <div className="hidden sm:block border-l border-[#ece5eb] pl-4">
            <p className="font-display text-sm font-bold text-[#1b141c]">
              {job.roleTitle}
            </p>
            <p className="text-[11px] text-[#68586a]">
              {job.department} · Structured AI Interview
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
              micStatus === 'granted'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                : 'border-[#ece5eb] bg-[#fafafa] text-[#68586a]'
            }`}
          >
            <Mic className="h-3 w-3" aria-hidden="true" />
            Mic {micStatus === 'granted' ? 'Ready' : 'Needed'}
          </span>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
              camStatus === 'granted'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                : 'border-[#ece5eb] bg-[#fafafa] text-[#68586a]'
            }`}
          >
            <Camera className="h-3 w-3" aria-hidden="true" />
            Camera {camStatus === 'granted' ? 'Ready' : 'Needed'}
          </span>
          <button
            type="button"
            onClick={() => void toggleFullscreen()}
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
            className="rounded-lg border border-[#ece5eb] bg-white p-2 text-[#4c3f4e] hover:bg-[#f7f3f7] cursor-pointer"
          >
            {isFullscreen ? (
              <Minimize2 className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Maximize2 className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-4 sm:p-8">
        {stage === 'setup' && (
          <div className="w-full max-w-3xl rounded-2xl border border-[#ece5eb] bg-white p-6 sm:p-8 shadow-sm grid grid-cols-1 gap-6 md:grid-cols-2 items-center">
            {/* Live Camera Preview */}
            <div className="space-y-3">
              <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-[#ece5eb] bg-[#1b141c] flex items-center justify-center">
                <video
                  ref={videoRef}
                  autoPlay
                  muted
                  playsInline
                  className={`h-full w-full object-cover ${
                    camStatus === 'granted' ? 'block' : 'hidden'
                  }`}
                />
                {camStatus !== 'granted' && (
                  <div className="text-center px-4 space-y-2">
                    <Video
                      className="h-8 w-8 mx-auto text-[#bb8dc1]"
                      aria-hidden="true"
                    />
                    <p className="text-xs text-white/80">
                      Camera preview will appear once permission is granted
                    </p>
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => void requestMediaPermissions()}
                className="w-full rounded-lg border border-[#e2dbe4] bg-[#fafafa] py-2 text-xs font-semibold text-[#1b141c] hover:border-[#bb8dc1] cursor-pointer"
              >
                {micStatus === 'granted' && camStatus === 'granted'
                  ? 'Recheck Camera & Microphone'
                  : 'Allow Camera & Microphone'}
              </button>
            </div>

            {/* Instructions & Start CTA */}
            <div className="space-y-5">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f7f3f7] px-2.5 py-1 text-[11px] font-semibold text-[#c81e1e]">
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  Pre-Interview Check
                </span>
                <h1 className="mt-2 font-display text-2xl font-bold text-[#1b141c]">
                  Ready to begin?
                </h1>
                <p className="mt-1 text-xs leading-relaxed text-[#68586a]">
                  This session runs in fullscreen and requires microphone and camera
                  permissions. You&apos;ll answer {Math.max(1, job.questions.length)}{' '}
                  structured questions.
                </p>
              </div>

              {mediaError && (
                <div className="flex items-start gap-2 rounded-xl border border-[#c81e1e]/30 bg-[#c81e1e]/8 p-3 text-xs text-[#c81e1e]">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{mediaError}</span>
                </div>
              )}

              <GradientButton
                type="button"
                variant="primary"
                size="md"
                className="w-full"
                onClick={() => void handleBeginInterview()}
              >
                <Maximize2 className="h-4 w-4" aria-hidden="true" />
                Enter Fullscreen &amp; Start Interview
              </GradientButton>
            </div>
          </div>
        )}

        {stage === 'live' && (
          <div className="w-full max-w-5xl grid grid-cols-1 gap-6 lg:grid-cols-3 items-start">
            {/* Left 2 Columns: Question & Answer */}
            <form
              onSubmit={handleSubmitTurn}
              className="lg:col-span-2 rounded-2xl border border-[#ece5eb] bg-white p-6 space-y-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#c81e1e]">
                  Question {questionIndex + 1} of {Math.max(1, job.questions.length)}
                </span>
                {typeof window !== 'undefined' && 'speechSynthesis' in window && (
                  <button
                    type="button"
                    onClick={() => {
                      const prompt =
                        job.questions[questionIndex]?.prompt ??
                        'Walk through a challenging project you led.';
                      window.speechSynthesis.cancel();
                      window.speechSynthesis.speak(
                        new SpeechSynthesisUtterance(prompt)
                      );
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#ece5eb] bg-[#fafafa] px-3 py-1 text-xs font-semibold text-[#1b141c] hover:border-[#bb8dc1] cursor-pointer"
                  >
                    <Volume2 className="h-3.5 w-3.5 text-[#c81e1e]" aria-hidden="true" />
                    Listen to Question
                  </button>
                )}
              </div>

              <div className="rounded-xl border border-[#ece5eb] bg-[#fafafa] p-4">
                <p className="text-base font-medium text-[#1b141c] leading-relaxed">
                  {job.questions[questionIndex]?.prompt ??
                    'Walk through a challenging project you led and the impact you delivered.'}
                </p>
              </div>

              <div>
                <label
                  htmlFor="fullscreen-interview-answer"
                  className="block text-xs font-semibold text-[#1b141c] mb-1.5"
                >
                  Your Response
                </label>
                <textarea
                  id="fullscreen-interview-answer"
                  rows={6}
                  required
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  placeholder="Share your structured response..."
                  className="w-full rounded-xl border border-[#e2dbe4] bg-white p-3.5 text-sm text-[#1b141c] placeholder:text-[#68586a]/60 focus:border-[#c81e1e] focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3">
                <GradientButton type="submit" variant="primary" size="md">
                  {questionIndex + 1 < job.questions.length
                    ? 'Submit & Next Question →'
                    : 'Finish & Submit Interview'}
                </GradientButton>
              </div>
            </form>

            {/* Right Column: Live Camera Feed */}
            <div className="rounded-2xl border border-[#ece5eb] bg-white p-4 space-y-3">
              <p className="text-xs font-semibold text-[#1b141c]">
                Candidate Camera
              </p>
              <div className="aspect-video w-full overflow-hidden rounded-xl bg-[#1b141c] flex items-center justify-center">
                <video
                  ref={videoRef}
                  autoPlay
                  muted
                  playsInline
                  className="h-full w-full object-cover"
                />
              </div>
              <p className="text-[11px] text-[#68586a]">
                Audio &amp; video stream active locally for interview proctoring.
              </p>
            </div>
          </div>
        )}

        {stage === 'completed' && (
          <div className="w-full max-w-md rounded-2xl border border-[#ece5eb] bg-white p-8 text-center space-y-5">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#f7f3f7] text-[#c81e1e]">
              <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
            </span>
            <div className="space-y-1.5">
              <h1 className="font-display text-2xl font-bold text-[#1b141c]">
                Interview Submitted
              </h1>
              <p className="text-sm text-[#68586a]">
                Your structured interview for{' '}
                <span className="font-semibold text-[#1b141c]">
                  {job.roleTitle}
                </span>{' '}
                has been scored.
              </p>
            </div>
            {finalScore !== null && (
              <div className="rounded-xl border border-[#ece5eb] bg-[#fafafa] py-3 px-4">
                <p className="text-xs text-[#68586a]">AI Rubric Score</p>
                <p className="font-display text-3xl font-bold text-[#c81e1e]">
                  {finalScore}%
                </p>
              </div>
            )}
            <GradientButton
              type="button"
              variant="primary"
              size="md"
              className="w-full"
              onClick={() => navigate('/candidate')}
            >
              Back to Candidate Dashboard
            </GradientButton>
          </div>
        )}
      </main>
    </div>
  );
}

export default InterviewRoomPage;
