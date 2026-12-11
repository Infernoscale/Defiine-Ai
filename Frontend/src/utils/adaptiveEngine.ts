import type {
  CompetencyScores,
  FollowUpDepth,
  InterviewQuestion,
  InterviewTemplate,
  TranscriptTurn,
} from '../types/domain';

export interface TurnEvaluation {
  turnScore: number;
  matchedSignals: string[];
  missingSignals: string[];
  rubricSignal: string;
  hasQuantitativeEvidence: boolean;
  hasTradeoffFraming: boolean;
  wordCount: number;
}

export interface AdaptiveFollowUpDecision {
  shouldFollowUp: boolean;
  prompt?: string;
  reason?: string;
}

export interface SampleAnswerChip {
  id: string;
  label: string;
  badge: string;
  text: string;
}

export interface FinalInterviewEvaluation {
  overallScore: number;
  scores: CompetencyScores;
  summary: string;
  strengths: string[];
  improvements: string[];
}

const STOP_WORDS = new Set([
  'and',
  'or',
  'the',
  'a',
  'an',
  'to',
  'of',
  'in',
  'on',
  'for',
  'with',
  'vs',
  'via',
  'under',
  'from',
  'by',
  'at',
]);

const TRADEOFF_PATTERNS = [
  /\btrade[\s-]?off/i,
  /\bbalanc(e|ing)/i,
  /\bhowever\b/i,
  /\binstead\b/i,
  /\brisk\b/i,
  /\blatency\b/i,
  /\bthroughput\b/i,
  /\bcost\b/i,
  /\bguardrail/i,
  /\bconstraint/i,
  /\bfallback/i,
  /\bmitigat/i,
  /\bverify|verified|validation\b/i,
  /\baudit/i,
  /\bcompliance\b/i,
];

const METRIC_PATTERNS = [
  /\b\d+(\.\d+)?\s*(%|ms|s|sec|seconds|minutes|hrs|hours|x|k|m)\b/i,
  /\bp(50|90|95|99)\b/i,
  /\b(zero|100|fifty|ninety|doubled|halved|reduced|improved)\b/i,
  /\b[a-z]+\/[a-z]+\b/i,
];

function tokenizeSignal(signal: string): string[] {
  return signal
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .map((token) => token.trim())
    .filter((token) => token.length >= 3 && !STOP_WORDS.has(token));
}

function matchesExpectedSignal(answerLower: string, signal: string): boolean {
  const signalLower = signal.toLowerCase().trim();
  if (!signalLower) return false;
  if (answerLower.includes(signalLower)) return true;

  const tokens = tokenizeSignal(signalLower);
  if (tokens.length === 0) return false;

  let matchedTokens = 0;
  for (const token of tokens) {
    const stem = token.length > 5 ? token.slice(0, token.length - 1) : token;
    if (answerLower.includes(token) || answerLower.includes(stem)) {
      matchedTokens += 1;
    }
  }

  // Match if at least half of meaningful signal tokens appear (minimum 1)
  return matchedTokens >= Math.max(1, Math.ceil(tokens.length * 0.5));
}

export function evaluateTurn(
  question: InterviewQuestion,
  rawAnswer: string,
  isFollowUp: boolean
): TurnEvaluation {
  const clean = rawAnswer.trim();
  const lower = clean.toLowerCase();
  const words = clean.split(/\s+/).filter(Boolean);
  const wordCount = words.length;

  const expected = question.expectedSignals ?? [];
  const matchedSignals: string[] = [];
  const missingSignals: string[] = [];

  for (const sig of expected) {
    if (matchesExpectedSignal(lower, sig)) {
      matchedSignals.push(sig);
    } else {
      missingSignals.push(sig);
    }
  }

  const hasQuantitativeEvidence = METRIC_PATTERNS.some((re) => re.test(clean));
  const hasTradeoffFraming = TRADEOFF_PATTERNS.some((re) => re.test(clean));

  const signalRatio =
    expected.length > 0
      ? matchedSignals.length / expected.length
      : Math.min(1, wordCount / 28);

  // Depth score from length (graceful saturation at ~42 words)
  const depthPoints =
    wordCount >= 42
      ? 24
      : wordCount >= 26
        ? 19
        : wordCount >= 14
          ? 13
          : wordCount >= 6
            ? 7
            : 2;

  const signalPoints = Math.round(signalRatio * 44);
  const metricPoints = hasQuantitativeEvidence ? 10 : 3;
  const tradeoffPoints = hasTradeoffFraming ? 10 : 3;
  const baseFloor = isFollowUp ? 14 : 12;

  const rawScore =
    baseFloor + depthPoints + signalPoints + metricPoints + tradeoffPoints;
  const turnScore = Math.max(38, Math.min(98, Math.round(rawScore)));

  const signalSummaryParts: string[] = [];
  if (matchedSignals.length > 0) {
    signalSummaryParts.push(matchedSignals.slice(0, 3).join(', '));
  } else {
    signalSummaryParts.push('partial conceptual coverage');
  }
  if (hasQuantitativeEvidence) {
    signalSummaryParts.push('quantified outcome');
  }
  if (hasTradeoffFraming) {
    signalSummaryParts.push('tradeoff awareness');
  }

  return {
    turnScore,
    matchedSignals,
    missingSignals,
    rubricSignal: signalSummaryParts.join(' · '),
    hasQuantitativeEvidence,
    hasTradeoffFraming,
    wordCount,
  };
}

export function generateAdaptiveFollowUp(
  question: InterviewQuestion,
  _answer: string,
  evaluation: TurnEvaluation,
  followUpDepth: FollowUpDepth,
  alreadyFollowedUpForQuestion: boolean
): AdaptiveFollowUpDecision {
  // Never stack multiple adaptive follow-ups on the same primary question
  if (alreadyFollowedUpForQuestion) {
    return { shouldFollowUp: false };
  }

  const primaryGap = evaluation.missingSignals[0];

  // Trigger follow-up when a rubric signal was missed, or when depth is brief,
  // or when Deep Technical mode seeks verification/tradeoff precision.
  const needsClarification =
    Boolean(primaryGap) &&
    (evaluation.turnScore < 88 || evaluation.wordCount < 35);

  const deepTechnicalProbe =
    followUpDepth === 'Deep Technical' &&
    (!evaluation.hasQuantitativeEvidence ||
      !evaluation.hasTradeoffFraming ||
      Boolean(primaryGap));

  if (!needsClarification && !deepTechnicalProbe) {
    return { shouldFollowUp: false };
  }

  const competencyAngle: Record<keyof CompetencyScores, string> = {
    technical: 'architecture, failure modes, and measurable verification',
    problemSolving: 'edge-case constraints and recovery under load',
    communication: 'stakeholder alignment and clear tradeoff rationale',
    roleAlignment: 'explainability, candidate equity, and compliance guardrails',
  };

  if (primaryGap) {
    const prompt = `Follow-Up: You touched on useful context—could you go one level deeper on ${primaryGap}, specifically addressing ${competencyAngle[question.competency]}?`;
    return {
      shouldFollowUp: true,
      prompt,
      reason: `Probe missing rubric signal: ${primaryGap}`,
    };
  }

  if (!evaluation.hasQuantitativeEvidence) {
    return {
      shouldFollowUp: true,
      prompt: `Follow-Up: Which concrete metric or before/after benchmark proved your approach worked in production, and what tradeoff did you accept?`,
      reason: 'Verify quantitative impact and architectural tradeoffs',
    };
  }

  return {
    shouldFollowUp: true,
    prompt: `Follow-Up: If this workflow scaled 10x overnight, what single bottleneck or risk would break first and how would you mitigate it?`,
    reason: 'Deep Technical stress-test on scale and failure modes',
  };
}

export function getSampleAnswerChips(
  question: InterviewQuestion,
  template: InterviewTemplate,
  isFollowUp: boolean,
  followUpReason?: string
): SampleAnswerChip[] {
  const signals = question.expectedSignals;
  const sig1 = signals[0] ?? 'structured architecture';
  const sig2 = signals[1] ?? 'measurable validation';
  const sig3 = signals[2] ?? 'clear tradeoffs';
  const sig4 = signals[3] ?? 'audit readiness';

  if (isFollowUp) {
    return [
      {
        id: 'chip-followup-deep',
        label: 'Metric-Backed Deep Dive',
        badge: 'High Signal',
        text: `To address ${followUpReason ? followUpReason.replace(/^Probe missing rubric signal:\s*/i, '') : sig1} directly: we implemented ${sig1} paired with ${sig2} and verified a 42% latency reduction under 3x load testing, accepting slightly higher memory overhead for predictable p99 bounds.`,
      },
      {
        id: 'chip-followup-tradeoff',
        label: 'Tradeoff & Safeguard',
        badge: 'Balanced',
        text: `Our main tradeoff around ${sig3} was prioritizing deterministic ${sig4} over raw throughput. We added bounded retries, clear observability alerts, and a graceful fallback path so edge cases never degrade the core experience.`,
      },
      {
        id: 'chip-followup-concise',
        label: 'Concise Summary',
        badge: 'Brief',
        text: `We focused on ${sig1} first and monitored ${sig2} after rollout to confirm stability without regressions.`,
      },
    ];
  }

  return [
    {
      id: 'chip-strong',
      label: `Strong · ${template.department} Benchmark`,
      badge: 'High Signal',
      text: `In our production system, I addressed ${sig1} by introducing ${sig2} and enforcing ${sig3}. We validated the change under load with a 38% improvement in p99 performance while maintaining ${sig4} and documenting the tradeoff for stakeholders.`,
    },
    {
      id: 'chip-balanced',
      label: 'Structured Workflow',
      badge: 'Balanced',
      text: `My approach centers on ${sig1} and ${sig2}. First I isolate the primary bottleneck, align engineering and product on the reliability tradeoff, and validate ${sig3} before expanding rollout.`,
    },
    {
      id: 'chip-brief',
      label: 'Quick Starter (Triggers Follow-Up)',
      badge: 'Concise',
      text: `I typically start by reviewing ${sig1} with the team and shipping an incremental fix before monitoring basic metrics.`,
    },
  ];
}

export function buildFinalEvaluation(
  template: InterviewTemplate,
  turns: TranscriptTurn[]
): FinalInterviewEvaluation {
  if (turns.length === 0) {
    return {
      overallScore: 0,
      scores: {
        technical: 0,
        communication: 0,
        problemSolving: 0,
        roleAlignment: 0,
      },
      summary: 'Interview ended prior to submitting any responses.',
      strengths: [],
      improvements: ['Complete at least one structured prompt to generate a rubric scorecard.'],
    };
  }

  const buckets: Record<keyof CompetencyScores, number[]> = {
    technical: [],
    communication: [],
    problemSolving: [],
    roleAlignment: [],
  };

  for (const turn of turns) {
    const question = template.questions[turn.questionIndex];
    const competency = question?.competency ?? 'technical';
    buckets[competency].push(turn.turnScore);
  }

  const avgTurnScore =
    turns.reduce((sum, t) => sum + t.turnScore, 0) / turns.length;

  // Compute each competency from direct turns or anchored close to session average
  const computeDim = (
    list: number[],
    offset: number
  ): number => {
    if (list.length > 0) {
      const avg = list.reduce((a, b) => a + b, 0) / list.length;
      return Math.max(40, Math.min(98, Math.round(avg)));
    }
    return Math.max(40, Math.min(96, Math.round(avgTurnScore + offset)));
  };

  // Communication gets a modest bonus when answers are well-paced and detailed
  const avgWords =
    turns.reduce(
      (sum, t) => sum + t.candidateAnswer.trim().split(/\s+/).filter(Boolean).length,
      0
    ) / turns.length;
  const commBonus = avgWords >= 28 ? 2 : avgWords >= 16 ? 0 : -3;

  const scores: CompetencyScores = {
    technical: computeDim(buckets.technical, 0),
    communication: Math.max(
      42,
      Math.min(98, computeDim(buckets.communication, commBonus) + (buckets.communication.length > 0 ? commBonus : 0))
    ),
    problemSolving: computeDim(buckets.problemSolving, -1),
    roleAlignment: computeDim(buckets.roleAlignment, 1),
  };

  const overallScore = Math.round(
    (scores.technical +
      scores.communication +
      scores.problemSolving +
      scores.roleAlignment) /
      4
  );

  const strongestTurns = [...turns].sort((a, b) => b.turnScore - a.turnScore);
  const weakestTurns = [...turns].sort((a, b) => a.turnScore - b.turnScore);

  const strengths: string[] = [];
  for (const t of strongestTurns.slice(0, 2)) {
    const q = template.questions[t.questionIndex];
    const label = q ? q.competency : 'core rubric';
    strengths.push(
      `Demonstrated ${t.turnScore}/100 ${label} alignment (${t.rubricSignal}).`
    );
  }

  const followUpCount = turns.filter((t) => t.isFollowUp).length;
  if (followUpCount > 0) {
    strengths.push(
      `Responded effectively across ${followUpCount} adaptive AI follow-up probe${followUpCount > 1 ? 's' : ''}.`
    );
  }

  const improvements: string[] = [];
  const lowest = weakestTurns[0];
  if (lowest && lowest.turnScore < 88) {
    const q = template.questions[lowest.questionIndex];
    const missingHint = q?.expectedSignals[0] ?? 'quantified production benchmarks';
    improvements.push(
      `Deepen concrete evidence around ${missingHint} and measurable before/after outcomes.`
    );
  }
  if (turns.length < template.questions.length) {
    improvements.push(
      `Completed ${turns.length} of ${template.questions.length} structured prompts (early completion scorecard).`
    );
  }
  if (improvements.length === 0) {
    improvements.push(
      'Strong overall coverage; explore multi-region scale edge cases in live panel.'
    );
  }

  const tier =
    overallScore >= 86
      ? 'Strong shortlist candidate'
      : overallScore >= 74
        ? 'Solid contender with targeted follow-up areas'
        : 'Developing alignment against role rubric';

  const summary = `${tier} for ${template.roleTitle} (${overallScore}/100 across ${turns.length} evaluated turn${turns.length > 1 ? 's' : ''}). Evaluated purely on semantic rubric signals and reasoning clarity with zero facial or vocal-tone scoring.`;

  return {
    overallScore,
    scores,
    summary,
    strengths,
    improvements,
  };
}
