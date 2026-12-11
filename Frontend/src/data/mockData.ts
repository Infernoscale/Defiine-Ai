import type {
  CandidateRecord,
  InterviewTemplate,
  PlatformState,
  VoiceSettings,
} from '../types/domain';

export const DEFAULT_VOICE_SETTINGS: VoiceSettings = {
  aiVoiceName: 'Aria (Warm Studio)',
  candidateVoiceName: 'Marcus (Clear Baritone)',
  rate: 1.0,
  autoSpeakQuestions: true,
  speakCandidateOnSubmit: true,
};

export const SEED_TEMPLATES: InterviewTemplate[] = [
  {
    id: 'tpl-staff-go-platform',
    roleTitle: 'Staff Backend Engineer (Go & Distributed Systems)',
    department: 'Engineering',
    seniority: 'Staff / L6',
    location: 'San Francisco · Hybrid',
    followUpDepth: 'Deep Technical',
    openPositions: 3,
    questions: [
      {
        id: 'q-go-1',
        prompt:
          'Walk me through a distributed system bottleneck you diagnosed in production. How did you isolate the root cause and verify the fix under load?',
        competency: 'technical',
        expectedSignals: [
          'p99 latency',
          'profiling or tracing',
          'backpressure or contention',
          'load test verification',
        ],
        timeLimitSec: 90,
      },
      {
        id: 'q-go-2',
        prompt:
          'When designing a real-time audio and event streaming pipeline in Go, how do you bound goroutine concurrency and handle slow consumers safely?',
        competency: 'problemSolving',
        expectedSignals: [
          'worker pool or semaphore',
          'context cancellation',
          'bounded channels',
          'graceful degradation',
        ],
        timeLimitSec: 90,
      },
      {
        id: 'q-go-3',
        prompt:
          'Describe a time you had to push back on a product deadline or architectural shortcut. How did you align stakeholders around reliability tradeoffs?',
        competency: 'communication',
        expectedSignals: [
          'clear tradeoff framing',
          'quantified risk',
          'collaborative alignment',
          'measurable outcome',
        ],
        timeLimitSec: 90,
      },
      {
        id: 'q-go-4',
        prompt:
          'How would you structure an explainable scoring audit log so every AI evaluation decision remains reproducible and compliant with NYC Local Law 144?',
        competency: 'roleAlignment',
        expectedSignals: [
          'immutable audit trail',
          'rubric versioning',
          'deterministic replay',
          'zero biometric storage',
        ],
        timeLimitSec: 90,
      },
    ],
  },
  {
    id: 'tpl-senior-pm-voice',
    roleTitle: 'Senior Product Manager, AI Voice Studio',
    department: 'Product',
    seniority: 'Senior / L5',
    location: 'New York · Remote-Friendly',
    followUpDepth: 'Standard',
    openPositions: 2,
    questions: [
      {
        id: 'q-pm-1',
        prompt:
          'Why does offering candidates a Type-to-Speech response option alongside microphone dictation meaningfully improve completion rates and hiring equity?',
        competency: 'roleAlignment',
        expectedSignals: [
          'accessibility equity',
          'quiet environment independence',
          'accent bias removal',
          'candidate completion lift',
        ],
        timeLimitSec: 90,
      },
      {
        id: 'q-pm-2',
        prompt:
          'Tell me about a zero-to-one enterprise workflow you launched. Which leading indicator proved product-market fit before revenue caught up?',
        competency: 'problemSolving',
        expectedSignals: [
          'activation metric',
          'repeat workflow usage',
          'customer discovery',
          'iteration loop',
        ],
        timeLimitSec: 90,
      },
      {
        id: 'q-pm-3',
        prompt:
          'How do you partner with engineering and legal compliance teams when shipping an explainable AI rubric feature under strict EU AI Act timelines?',
        competency: 'communication',
        expectedSignals: [
          'cross-functional alignment',
          'transparent disclosures',
          'human-in-the-loop controls',
          'phased rollout',
        ],
        timeLimitSec: 90,
      },
      {
        id: 'q-pm-4',
        prompt:
          'Design an experiment to measure whether adaptive AI follow-up questions improve shortlist precision without hurting candidate Net Promoter Score.',
        competency: 'technical',
        expectedSignals: [
          'A/B cohort split',
          'onsite pass-through rate',
          'candidate NPS guardrail',
          'statistical significance',
        ],
        timeLimitSec: 90,
      },
    ],
  },
  {
    id: 'tpl-solutions-architect',
    roleTitle: 'Enterprise Solutions Engineer',
    department: 'Solutions Engineering',
    seniority: 'Senior',
    location: 'Austin / Remote (US)',
    followUpDepth: 'Standard',
    openPositions: 2,
    questions: [
      {
        id: 'q-se-1',
        prompt:
          'A Fortune 500 CHRO asks how Define.ai prevents facial or vocal-tone bias compared to legacy video interview platforms. How do you walk them through our architecture?',
        competency: 'communication',
        expectedSignals: [
          'zero facial scoring',
          'semantic rubric evaluation',
          'TTS parity',
          'audit readiness',
        ],
        timeLimitSec: 90,
      },
      {
        id: 'q-se-2',
        prompt:
          'Walk through how you would integrate Define.ai webhooks and candidate scorecards into a customer ATS like Greenhouse or Workday with idempotency guarantees.',
        competency: 'technical',
        expectedSignals: [
          'webhook signatures',
          'idempotency keys',
          'retry backoff',
          'schema mapping',
        ],
        timeLimitSec: 90,
      },
      {
        id: 'q-se-3',
        prompt:
          'Tell me about a high-stakes enterprise proof-of-value that went off-script mid-demo. How did you recover trust and close the technical win?',
        competency: 'problemSolving',
        expectedSignals: [
          'calm diagnosis',
          'transparent pivot',
          'root cause follow-up',
          'deal progression',
        ],
        timeLimitSec: 90,
      },
      {
        id: 'q-se-4',
        prompt:
          'How do you translate messy recruiter hiring pains into structured competency templates during a 30-minute onboarding workshop?',
        competency: 'roleAlignment',
        expectedSignals: [
          'calibration rubric',
          'must-have vs nice-to-have',
          'expected signal examples',
          'time-to-value',
        ],
        timeLimitSec: 90,
      },
    ],
  },
  {
    id: 'tpl-frontend-design-eng',
    roleTitle: 'Senior Frontend & Design Systems Engineer',
    department: 'Engineering',
    seniority: 'Senior / L5',
    location: 'Remote (US / EU)',
    followUpDepth: 'Deep Technical',
    openPositions: 1,
    questions: [
      {
        id: 'q-fe-1',
        prompt:
          'How do you architect accessible real-time audio visualizers and modal drawers in React so keyboard and screen-reader users experience zero friction?',
        competency: 'technical',
        expectedSignals: [
          'ARIA dialog focus management',
          'reduced-motion media query',
          'keyboard Escape handling',
          'WCAG AA contrast',
        ],
        timeLimitSec: 90,
      },
      {
        id: 'q-fe-2',
        prompt:
          'When Web Speech synthesis behaves inconsistently across headless or sandboxed browsers, how do you guarantee deterministic UI state transitions?',
        competency: 'problemSolving',
        expectedSignals: [
          'duration watchdog',
          'idempotent cancellation',
          'single-flight lock',
          'unmount cleanup',
        ],
        timeLimitSec: 90,
      },
      {
        id: 'q-fe-3',
        prompt:
          'Share an example where design craft and performance metrics conflicted. How did you preserve visual polish while keeping bundle and frame budgets tight?',
        competency: 'communication',
        expectedSignals: [
          'GPU-composited properties',
          'profiling evidence',
          'design collaboration',
          'measurable CLS/LCP',
        ],
        timeLimitSec: 90,
      },
      {
        id: 'q-fe-4',
        prompt:
          'What makes a hiring studio feel warm, trustworthy, and transparent to an anxious job candidate?',
        competency: 'roleAlignment',
        expectedSignals: [
          'clear progress cues',
          'zero dark patterns',
          'calm editorial palette',
          'accessible pacing',
        ],
        timeLimitSec: 90,
      },
    ],
  },
];

export const SEED_CANDIDATES: CandidateRecord[] = [
  {
    id: 'cand-elena-rostova',
    name: 'Elena Rostova',
    email: 'elena.rostova@example.com',
    roleId: 'tpl-staff-go-platform',
    roleTitle: 'Staff Backend Engineer (Go & Distributed Systems)',
    appliedAt: '2026-12-01T10:15:00Z',
    interviewedAt: '2026-12-01T14:40:00Z',
    status: 'Advanced',
    overallScore: 93,
    scores: {
      technical: 96,
      communication: 90,
      problemSolving: 94,
      roleAlignment: 92,
    },
    summary:
      'Exceptional systems depth across Go concurrency, deterministic audit logging, and graceful backpressure. Communicated architectural tradeoffs with clear p99 latency benchmarks.',
    strengths: [
      'Quantified p99 tail-latency improvements from 420ms to 38ms via pprof mutex profiling',
      'Designed bounded worker pools with context-aware cancellation and dead-letter fallback',
      'Strong grasp of immutable rubric versioning for NYC LL 144 auditability',
    ],
    improvements: [
      'Could elaborate further on multi-region failover cost tradeoffs',
    ],
    integrityNote:
      'Rubric-locked semantic evaluation · Zero visual/facial scoring · Candidate used TTS + Voice hybrid',
    recruiterNotes:
      'Hiring manager fast-track approved. Schedule Staff Architecture panel for Thursday.',
    transcript: [
      {
        id: 'turn-elena-1',
        questionIndex: 0,
        question:
          'Walk me through a distributed system bottleneck you diagnosed in production. How did you isolate the root cause and verify the fix under load?',
        isFollowUp: false,
        candidateAnswer:
          'Our ingestion gateway hit a p99 spike to 420ms during burst traffic. Using OpenTelemetry spans and Go pprof mutex profiles, we isolated lock contention on a shared shard map. Replacing it with sharded sync.Map buckets and validating with a 3x k6 soak test brought p99 down to 38ms.',
        responseMode: 'tts',
        durationSeconds: 46,
        turnScore: 95,
        rubricSignal: 'p99 latency, profiling, contention fix, load verification',
        timestamp: '2026-12-01T14:25:00Z',
      },
      {
        id: 'turn-elena-2',
        questionIndex: 0,
        question:
          'Follow-Up: How did you ensure the sharded cache did not introduce stale read anomalies during rebalancing?',
        isFollowUp: true,
        followUpReason: 'Probe consistency guarantees after sharding fix',
        candidateAnswer:
          'We paired epoch-stamped monotonic keys with singleflight coalescing so rebalancing nodes invalidated older epochs atomically without thundering-herd DB queries.',
        responseMode: 'edited-tts',
        durationSeconds: 34,
        turnScore: 94,
        rubricSignal: 'epoch versioning, singleflight, thundering-herd prevention',
        timestamp: '2026-12-01T14:27:00Z',
      },
      {
        id: 'turn-elena-3',
        questionIndex: 1,
        question:
          'When designing a real-time audio and event streaming pipeline in Go, how do you bound goroutine concurrency and handle slow consumers safely?',
        isFollowUp: false,
        candidateAnswer:
          'We enforce a bounded semaphore pool per tenant, attach strict context deadlines to downstream sinks, and buffer non-critical telemetry into ring buffers that drop oldest frames rather than blocking live audio turns.',
        responseMode: 'tts',
        durationSeconds: 41,
        turnScore: 93,
        rubricSignal: 'bounded concurrency, context deadlines, graceful degradation',
        timestamp: '2026-12-01T14:32:00Z',
      },
    ],
  },
  {
    id: 'cand-marcus-vance',
    name: 'Marcus Vance',
    email: 'marcus.vance@example.com',
    roleId: 'tpl-senior-pm-voice',
    roleTitle: 'Senior Product Manager, AI Voice Studio',
    appliedAt: '2026-12-02T09:00:00Z',
    interviewedAt: '2026-12-02T11:20:00Z',
    status: 'Shortlisted',
    overallScore: 88,
    scores: {
      technical: 84,
      communication: 92,
      problemSolving: 88,
      roleAlignment: 89,
    },
    summary:
      'Strong product sense on TTS accessibility and enterprise compliance workflows. Articulated clear A/B experiment guardrails balancing shortlist precision with candidate NPS.',
    strengths: [
      'Deep empathy for quiet-room and neurodivergent TTS candidate workflows',
      'Structured experimentation plan with candidate NPS guardrail metrics',
    ],
    improvements: [
      'Clarify technical latency budgets for live speech synthesis turn-taking',
    ],
    integrityNote:
      'Rubric-locked semantic evaluation · Zero visual/facial scoring · Candidate used TTS response mode',
    recruiterNotes:
      'Great match for Voice Studio PM role; sharing scorecard with VP Product.',
    transcript: [
      {
        id: 'turn-marcus-1',
        questionIndex: 0,
        question:
          'Why does offering candidates a Type-to-Speech response option alongside microphone dictation meaningfully improve completion rates and hiring equity?',
        isFollowUp: false,
        candidateAnswer:
          'Many top candidates interview from shared apartments, noisy commutes, or use assistive workflows. Type-to-Speech preserves a natural spoken rhythm for the evaluation loop while eliminating hardware failure and accent-recognition bias, lifting completion rates above 90 percent.',
        responseMode: 'tts',
        durationSeconds: 38,
        turnScore: 90,
        rubricSignal: 'accessibility equity, environment independence, completion lift',
        timestamp: '2026-12-02T11:08:00Z',
      },
      {
        id: 'turn-marcus-2',
        questionIndex: 3,
        question:
          'Design an experiment to measure whether adaptive AI follow-up questions improve shortlist precision without hurting candidate Net Promoter Score.',
        isFollowUp: false,
        candidateAnswer:
          'I would run a randomized 50/50 split stratified by role family, capping adaptive follow-ups at two per session. Primary success is hiring-manager onsite pass-through lift, while candidate NPS and completion time act as strict non-inferiority guardrails.',
        responseMode: 'tts',
        durationSeconds: 44,
        turnScore: 87,
        rubricSignal: 'stratified A/B test, pass-through rate, NPS guardrail',
        timestamp: '2026-12-02T11:15:00Z',
      },
    ],
  },
  {
    id: 'cand-priya-nair',
    name: 'Priya Nair',
    email: 'priya.nair@example.com',
    roleId: 'tpl-solutions-architect',
    roleTitle: 'Enterprise Solutions Engineer',
    appliedAt: '2026-12-02T13:30:00Z',
    interviewedAt: '2026-12-02T16:10:00Z',
    status: 'Shortlisted',
    overallScore: 86,
    scores: {
      technical: 85,
      communication: 91,
      problemSolving: 84,
      roleAlignment: 85,
    },
    summary:
      'Polished executive communicator with hands-on ATS webhook security knowledge. Handled compliance positioning against legacy video vendors cleanly.',
    strengths: [
      'Explained HMAC webhook verification and idempotency keys clearly',
      'Strong enterprise framing around NYC LL 144 and EU AI Act readiness',
    ],
    improvements: [
      'Provide more concrete Workday custom field mapping examples',
    ],
    integrityNote:
      'Rubric-locked semantic evaluation · Zero visual/facial scoring · Candidate used Voice dictation',
    recruiterNotes: 'Ready for live customer discovery roleplay.',
    transcript: [
      {
        id: 'turn-priya-1',
        questionIndex: 0,
        question:
          'A Fortune 500 CHRO asks how Define.ai prevents facial or vocal-tone bias compared to legacy video interview platforms. How do you walk them through our architecture?',
        isFollowUp: false,
        candidateAnswer:
          'I start by contrasting signal capture: Define.ai never runs facial micro-expression or vocal-pitch classifiers. We normalize both voice and Type-to-Speech turns into text, evaluate purely against pre-approved competency rubrics, and attach turn-level evidence so compliance teams can audit every score.',
        responseMode: 'voice',
        durationSeconds: 42,
        turnScore: 89,
        rubricSignal: 'zero facial scoring, semantic rubric, audit evidence',
        timestamp: '2026-12-02T15:58:00Z',
      },
      {
        id: 'turn-priya-2',
        questionIndex: 1,
        question:
          'Walk through how you would integrate Define.ai webhooks and candidate scorecards into a customer ATS like Greenhouse or Workday with idempotency guarantees.',
        isFollowUp: false,
        candidateAnswer:
          'Every webhook event carries an HMAC-SHA256 signature and a deterministic delivery ID. Our connector stores processed event keys in Redis with exponential backoff retries so duplicate deliveries never create double candidate notes in Greenhouse.',
        responseMode: 'tts',
        durationSeconds: 36,
        turnScore: 85,
        rubricSignal: 'webhook signatures, idempotency, retry backoff',
        timestamp: '2026-12-02T16:04:00Z',
      },
    ],
  },
  {
    id: 'cand-daniel-kim',
    name: 'Daniel Kim',
    email: 'daniel.kim@example.com',
    roleId: 'tpl-frontend-design-eng',
    roleTitle: 'Senior Frontend & Design Systems Engineer',
    appliedAt: '2026-12-03T08:45:00Z',
    interviewedAt: '2026-12-03T12:05:00Z',
    status: 'AI Interviewed',
    overallScore: 82,
    scores: {
      technical: 86,
      communication: 79,
      problemSolving: 84,
      roleAlignment: 80,
    },
    summary:
      'Strong grasp of deterministic Web Speech fallback patterns, ARIA focus management, and GPU-composited animations.',
    strengths: [
      'Detailed single-flight TTS cancellation and unmount cleanup architecture',
      'Strong awareness of WCAG AA contrast and prefers-reduced-motion',
    ],
    improvements: [
      'Answers were concise; expand on cross-team design token governance',
    ],
    integrityNote:
      'Rubric-locked semantic evaluation · Zero visual/facial scoring · Candidate used TTS response mode',
    recruiterNotes: 'Awaiting Design Systems Lead review.',
    transcript: [
      {
        id: 'turn-daniel-1',
        questionIndex: 1,
        question:
          'When Web Speech synthesis behaves inconsistently across headless or sandboxed browsers, how do you guarantee deterministic UI state transitions?',
        isFollowUp: false,
        candidateAnswer:
          'I wrap speechSynthesis behind a controller that pairs native utterance events with a bounded duration watchdog and explicit cancellation tokens. Cancelling never rejects promises, and components check mount state before advancing turns.',
        responseMode: 'tts',
        durationSeconds: 35,
        turnScore: 86,
        rubricSignal: 'duration watchdog, safe cancellation, unmount guard',
        timestamp: '2026-12-03T11:55:00Z',
      },
    ],
  },
  {
    id: 'cand-sofia-alvarez',
    name: 'Sofia Alvarez',
    email: 'sofia.alvarez@example.com',
    roleId: 'tpl-staff-go-platform',
    roleTitle: 'Staff Backend Engineer (Go & Distributed Systems)',
    appliedAt: '2026-12-03T15:00:00Z',
    interviewedAt: '2026-12-03T17:30:00Z',
    status: 'AI Interviewed',
    overallScore: 76,
    scores: {
      technical: 78,
      communication: 77,
      problemSolving: 75,
      roleAlignment: 74,
    },
    summary:
      'Solid backend fundamentals and incident debugging instincts, though distributed backpressure strategies lacked concrete Go channel/context detail.',
    strengths: [
      'Clear production triage narrative with structured post-mortem follow-ups',
    ],
    improvements: [
      'Deepen specificity around bounded concurrency and NYC LL 144 audit replay',
    ],
    integrityNote:
      'Rubric-locked semantic evaluation · Zero visual/facial scoring · Candidate used Edited TTS',
    recruiterNotes: 'Keep in pipeline for Senior Backend track comparison.',
    transcript: [
      {
        id: 'turn-sofia-1',
        questionIndex: 0,
        question:
          'Walk me through a distributed system bottleneck you diagnosed in production. How did you isolate the root cause and verify the fix under load?',
        isFollowUp: false,
        candidateAnswer:
          'We saw database connection pool exhaustion after a batch import job scaled up. Adding PgBouncer transaction pooling and capping worker concurrency resolved the timeouts in staging and production.',
        responseMode: 'edited-tts',
        durationSeconds: 32,
        turnScore: 76,
        rubricSignal: 'connection pooling, worker cap, basic verification',
        timestamp: '2026-12-03T17:20:00Z',
      },
    ],
  },
  {
    id: 'cand-jordan-okafor',
    name: 'Jordan Okafor',
    email: 'jordan.okafor@example.com',
    roleId: 'tpl-senior-pm-voice',
    roleTitle: 'Senior Product Manager, AI Voice Studio',
    appliedAt: '2026-12-04T09:15:00Z',
    status: 'New',
    overallScore: 0,
    scores: {
      technical: 0,
      communication: 0,
      problemSolving: 0,
      roleAlignment: 0,
    },
    summary: 'Invited to AI Voice & TTS interview studio; session pending.',
    strengths: ['Strong prior B2B HR-tech PM background on resume'],
    improvements: ['Awaiting AI interview completion'],
    integrityNote: 'Interview invite dispatched · Rubric pre-configured',
    recruiterNotes: 'Follow up if session is not completed within 48 hours.',
    transcript: [],
  },
  {
    id: 'cand-liam-hart',
    name: 'Liam Hart',
    email: 'liam.hart@example.com',
    roleId: 'tpl-solutions-architect',
    roleTitle: 'Enterprise Solutions Engineer',
    appliedAt: '2026-11-29T14:20:00Z',
    interviewedAt: '2026-11-30T10:05:00Z',
    status: 'Rejected',
    overallScore: 54,
    scores: {
      technical: 52,
      communication: 60,
      problemSolving: 51,
      roleAlignment: 53,
    },
    summary:
      'High-level sales enthusiasm but lacked depth on ATS webhook reliability, compliance positioning, and structured discovery.',
    strengths: ['Energetic conversational tone during customer objection prompts'],
    improvements: [
      'Missed webhook idempotency and signature verification mechanisms',
      'Could not differentiate semantic rubric scoring from facial-analysis vendors',
    ],
    integrityNote:
      'Rubric-locked semantic evaluation · Zero visual/facial scoring · Candidate used TTS response mode',
    recruiterNotes: 'Polite decline sent; encourage re-applying for mid-market AE.',
    transcript: [
      {
        id: 'turn-liam-1',
        questionIndex: 1,
        question:
          'Walk through how you would integrate Define.ai webhooks and candidate scorecards into a customer ATS like Greenhouse or Workday with idempotency guarantees.',
        isFollowUp: false,
        candidateAnswer:
          'Usually our engineering team handles webhook setup during onboarding, and I focus on walking the recruiter through the PDF export in their ATS.',
        responseMode: 'tts',
        durationSeconds: 22,
        turnScore: 52,
        rubricSignal: 'lacked technical integration & idempotency coverage',
        timestamp: '2026-11-30T09:58:00Z',
      },
    ],
  },
];

export const SEED_PLATFORM_STATE: PlatformState = {
  version: 1,
  templates: SEED_TEMPLATES,
  candidates: SEED_CANDIDATES,
  voiceSettings: DEFAULT_VOICE_SETTINGS,
};
