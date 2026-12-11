import { describe, expect, it } from 'vitest';
import {
  buildFinalEvaluation,
  evaluateTurn,
  generateAdaptiveFollowUp,
  getSampleAnswerChips,
} from '../utils/adaptiveEngine';
import type { InterviewQuestion, InterviewTemplate, TranscriptTurn } from '../types/domain';

const SAMPLE_QUESTION: InterviewQuestion = {
  id: 'q-test-1',
  prompt:
    'Walk me through a distributed system bottleneck you diagnosed in production.',
  competency: 'technical',
  expectedSignals: [
    'p99 latency',
    'profiling or tracing',
    'backpressure or contention',
    'load test verification',
  ],
  timeLimitSec: 90,
};

const SAMPLE_TEMPLATE: InterviewTemplate = {
  id: 'tpl-test',
  roleTitle: 'Staff Backend Engineer (Go)',
  department: 'Engineering',
  seniority: 'Staff',
  location: 'Remote',
  followUpDepth: 'Deep Technical',
  openPositions: 2,
  questions: [
    SAMPLE_QUESTION,
    {
      id: 'q-test-2',
      prompt: 'How do you bound goroutine concurrency and handle slow consumers?',
      competency: 'problemSolving',
      expectedSignals: [
        'worker pool',
        'context cancellation',
        'bounded channels',
        'graceful degradation',
      ],
      timeLimitSec: 90,
    },
  ],
};

describe('adaptiveEngine (rubric scoring, follow-ups, chips & final evaluation)', () => {
  it('scores strong metric-and-tradeoff answers higher than brief partial answers', () => {
    const strongAnswer =
      'We observed a p99 latency spike to 410ms. Using OpenTelemetry tracing and profiling, we isolated lock contention in our shared cache. Introducing sharded buckets and backpressure reduced latency by 68% under a 3x load test verification, trading off slightly higher memory overhead for predictable tail SLOs.';
    const weakAnswer = 'I looked at logs and restarted the service.';

    const strongEval = evaluateTurn(SAMPLE_QUESTION, strongAnswer, false);
    const weakEval = evaluateTurn(SAMPLE_QUESTION, weakAnswer, false);

    expect(strongEval.turnScore).toBeGreaterThan(weakEval.turnScore);
    expect(strongEval.turnScore).toBeGreaterThanOrEqual(85);
    expect(strongEval.turnScore).toBeLessThanOrEqual(98);
    expect(weakEval.turnScore).toBeGreaterThanOrEqual(38);

    expect(strongEval.hasQuantitativeEvidence).toBe(true);
    expect(strongEval.hasTradeoffFraming).toBe(true);
    expect(strongEval.matchedSignals.length).toBeGreaterThanOrEqual(3);

    expect(weakEval.missingSignals.length).toBeGreaterThanOrEqual(3);
    expect(weakEval.hasQuantitativeEvidence).toBe(false);
  });

  it('triggers contextual adaptive follow-up when signals are missing and never stacks follow-ups', () => {
    const briefAnswer =
      'We checked p99 latency and adjusted a few worker settings to fix it.';
    const briefEval = evaluateTurn(SAMPLE_QUESTION, briefAnswer, false);

    const decision = generateAdaptiveFollowUp(
      SAMPLE_QUESTION,
      briefAnswer,
      briefEval,
      'Standard',
      false
    );

    expect(decision.shouldFollowUp).toBe(true);
    expect(decision.prompt).toBeTruthy();
    expect(decision.prompt).toContain('Follow-Up:');
    expect(decision.reason).toBeTruthy();

    // Never stacks a second follow-up on the same primary question
    const secondDecision = generateAdaptiveFollowUp(
      SAMPLE_QUESTION,
      briefAnswer,
      briefEval,
      'Deep Technical',
      true
    );
    expect(secondDecision).toEqual({ shouldFollowUp: false });
  });

  it('triggers Deep Technical follow-up probe when quantitative metrics or tradeoffs are absent', () => {
    const q2 = SAMPLE_TEMPLATE.questions[1];
    const noMetricAnswer =
      'We implemented a worker pool with context cancellation, bounded channels, and graceful degradation across our staging cluster before shipping to production.';
    const evalNoMetric = evaluateTurn(q2, noMetricAnswer, false);

    // Confirm all expected signals matched, yet metrics/tradeoffs missing
    expect(evalNoMetric.missingSignals).toHaveLength(0);
    expect(evalNoMetric.hasQuantitativeEvidence).toBe(false);

    const deepDecision = generateAdaptiveFollowUp(
      q2,
      noMetricAnswer,
      evalNoMetric,
      'Deep Technical',
      false
    );

    expect(deepDecision.shouldFollowUp).toBe(true);
    expect(deepDecision.prompt).toContain('Follow-Up:');
  });

  it('generates 3 contextual sample answer chips for both primary and follow-up turns', () => {
    const primaryChips = getSampleAnswerChips(
      SAMPLE_QUESTION,
      SAMPLE_TEMPLATE,
      false
    );
    expect(primaryChips).toHaveLength(3);
    expect(primaryChips[0].text).toContain('p99 latency');

    const followUpChips = getSampleAnswerChips(
      SAMPLE_QUESTION,
      SAMPLE_TEMPLATE,
      true,
      'Probe missing rubric signal: load test verification'
    );
    expect(followUpChips).toHaveLength(3);
    expect(followUpChips[0].text).toContain('load test verification');
  });

  it('aggregates competency rubric scores cleanly in buildFinalEvaluation()', () => {
    const emptyEval = buildFinalEvaluation(SAMPLE_TEMPLATE, []);
    expect(emptyEval.overallScore).toBe(0);
    expect(emptyEval.strengths).toHaveLength(0);

    const turns: TranscriptTurn[] = [
      {
        id: 't-1',
        questionIndex: 0,
        question: SAMPLE_QUESTION.prompt,
        isFollowUp: false,
        candidateAnswer:
          'We reduced p99 latency by 45% using tracing, backpressure controls, and load test verification.',
        responseMode: 'tts',
        durationSeconds: 30,
        turnScore: 90,
        rubricSignal: 'p99 latency, profiling or tracing · quantified outcome',
        timestamp: '2026-12-05T12:00:00Z',
      },
      {
        id: 't-2',
        questionIndex: 0,
        question: 'Follow-Up: Tell me more about tradeoffs.',
        isFollowUp: true,
        followUpReason: 'Probe tradeoff depth',
        candidateAnswer:
          'We accepted slightly higher memory usage for bounded tail latency guarantees.',
        responseMode: 'edited-tts',
        durationSeconds: 20,
        turnScore: 86,
        rubricSignal: 'tradeoff awareness',
        timestamp: '2026-12-05T12:01:00Z',
      },
      {
        id: 't-3',
        questionIndex: 1,
        question: SAMPLE_TEMPLATE.questions[1].prompt,
        isFollowUp: false,
        candidateAnswer:
          'We use a worker pool with context cancellation, bounded channels, and graceful degradation.',
        responseMode: 'tts',
        durationSeconds: 35,
        turnScore: 88,
        rubricSignal: 'worker pool, context cancellation, bounded channels',
        timestamp: '2026-12-05T12:02:00Z',
      },
    ];

    const finalEval = buildFinalEvaluation(SAMPLE_TEMPLATE, turns);
    expect(finalEval.overallScore).toBeGreaterThanOrEqual(80);
    expect(finalEval.overallScore).toBeLessThanOrEqual(98);
    expect(finalEval.scores.technical).toBe(88);
    expect(finalEval.scores.problemSolving).toBe(88);
    expect(finalEval.strengths.some((s) => s.includes('adaptive AI follow-up'))).toBe(true);
    expect(finalEval.summary).toContain(SAMPLE_TEMPLATE.roleTitle);
    expect(finalEval.improvements.length).toBeGreaterThanOrEqual(1);
  });
});
