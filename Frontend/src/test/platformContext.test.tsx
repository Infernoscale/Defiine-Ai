import { act, fireEvent, render, renderHook, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { TemplateBuilder } from '../components/recruiter/TemplateBuilder';
import {
  PLATFORM_STORAGE_KEY,
  PlatformProvider,
  usePlatform,
} from '../context/PlatformContext';
import { SEED_PLATFORM_STATE } from '../data/mockData';
import type { InterviewTemplate } from '../types/domain';

function wrapper({ children }: { children: ReactNode }) {
  return <PlatformProvider>{children}</PlatformProvider>;
}

describe('PlatformContext (shared Interview <-> Recruiter store & localStorage)', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('falls back gracefully to seed data when localStorage contains corrupted or mismatched JSON', () => {
    window.localStorage.setItem(PLATFORM_STORAGE_KEY, '{corrupted-json');
    const { result: corruptedResult, unmount } = renderHook(() => usePlatform(), {
      wrapper,
    });

    expect(corruptedResult.current.templates.length).toBe(
      SEED_PLATFORM_STATE.templates.length
    );
    expect(corruptedResult.current.candidates.length).toBe(
      SEED_PLATFORM_STATE.candidates.length
    );
    unmount();

    // Schema mismatch (empty templates array)
    window.localStorage.setItem(
      PLATFORM_STORAGE_KEY,
      JSON.stringify({
        version: 1,
        templates: [],
        candidates: [],
        voiceSettings: {},
      })
    );
    const { result: invalidSchemaResult } = renderHook(() => usePlatform(), {
      wrapper,
    });
    expect(invalidSchemaResult.current.templates.length).toBe(
      SEED_PLATFORM_STATE.templates.length
    );
  });

  it('saves completed interview via completeInterview() and exposes CandidateRecord to recruiter views', () => {
    const { result } = renderHook(() => usePlatform(), { wrapper });
    const initialCount = result.current.candidates.length;
    const targetTemplate = result.current.templates[0];

    act(() => {
      result.current.completeInterview({
        name: 'Avery Chen',
        email: 'avery.chen@example.com',
        roleId: targetTemplate.id,
        roleTitle: targetTemplate.roleTitle,
        scores: {
          technical: 91,
          communication: 88,
          problemSolving: 89,
          roleAlignment: 90,
        },
        overallScore: 90,
        summary: 'Strong rubric coverage across distributed Go concurrency.',
        strengths: ['Clear p99 profiling evidence'],
        improvements: ['Explore multi-region failover'],
        transcript: [
          {
            id: 'turn-avery-1',
            questionIndex: 0,
            question: targetTemplate.questions[0].prompt,
            isFollowUp: false,
            candidateAnswer: 'Used pprof and bounded worker pools.',
            responseMode: 'tts',
            durationSeconds: 32,
            turnScore: 90,
            rubricSignal: 'p99 latency, profiling',
            timestamp: '2026-12-05T14:00:00Z',
          },
        ],
      });
    });

    expect(result.current.candidates).toHaveLength(initialCount + 1);
    const saved = result.current.candidates[0];
    expect(saved.name).toBe('Avery Chen');
    expect(saved.status).toBe('AI Interviewed');
    expect(saved.isNewSubmission).toBe(true);

    // Persisted to localStorage
    const persisted = JSON.parse(
      window.localStorage.getItem(PLATFORM_STORAGE_KEY) || '{}'
    );
    expect(persisted.candidates[0].name).toBe('Avery Chen');
  });

  it('updates candidate status, notes, and derived requisitions deterministically', () => {
    const { result } = renderHook(() => usePlatform(), { wrapper });
    const targetCandidate = result.current.candidates.find(
      (c) => c.status === 'AI Interviewed'
    );
    expect(targetCandidate).toBeDefined();
    const candId = targetCandidate!.id;
    const roleId = targetCandidate!.roleId;

    const beforeShortlisted =
      result.current.requisitions.find((r) => r.templateId === roleId)
        ?.shortlistedCount ?? 0;

    act(() => {
      result.current.updateCandidateStatus(candId, 'Shortlisted');
      result.current.updateCandidateNotes(
        candId,
        'Invite to Staff Systems panel'
      );
    });

    const updated = result.current.candidates.find((c) => c.id === candId);
    expect(updated?.status).toBe('Shortlisted');
    expect(updated?.recruiterNotes).toBe('Invite to Staff Systems panel');

    const afterShortlisted =
      result.current.requisitions.find((r) => r.templateId === roleId)
        ?.shortlistedCount ?? 0;
    expect(afterShortlisted).toBe(beforeShortlisted + 1);
  });

  it('creates/edits templates via saveTemplate() and prevents deleting the last remaining template', () => {
    const { result } = renderHook(() => usePlatform(), { wrapper });

    const newTemplate: InterviewTemplate = {
      id: 'tpl-custom-qa',
      roleTitle: 'Principal QA Automation Architect',
      department: 'Quality Engineering',
      seniority: 'Principal',
      location: 'Remote',
      followUpDepth: 'Deep Technical',
      openPositions: 2,
      questions: [
        {
          id: 'q-qa-1',
          prompt: 'How do you make Web Speech E2E suites deterministic?',
          competency: 'technical',
          expectedSignals: ['watchdog timers', 'mock fallback'],
          timeLimitSec: 90,
        },
      ],
    };

    let saveResult = false;
    act(() => {
      saveResult = result.current.saveTemplate(newTemplate);
    });
    expect(saveResult).toBe(true);
    expect(result.current.templates[0].roleTitle).toBe(
      'Principal QA Automation Architect'
    );
    expect(
      result.current.requisitions.some((r) => r.templateId === 'tpl-custom-qa')
    ).toBe(true);

    // Edit existing template and verify matching candidate roleTitle updates
    const existingCandidate = result.current.candidates[0];
    const existingTpl = result.current.templates.find(
      (t) => t.id === existingCandidate.roleId
    )!;
    act(() => {
      result.current.saveTemplate({
        ...existingTpl,
        roleTitle: 'Updated Role Title For Sync',
      });
    });
    const syncedCand = result.current.candidates.find(
      (c) => c.id === existingCandidate.id
    );
    expect(syncedCand?.roleTitle).toBe('Updated Role Title For Sync');

    // Delete until only 1 template remains, verifying deleteTemplate returns true synchronously
    const idsToDelete = result.current.templates.slice(1).map((t) => t.id);
    for (const id of idsToDelete) {
      const beforeLen = result.current.templates.length;
      let deleted = false;
      act(() => {
        deleted = result.current.deleteTemplate(id);
      });
      expect(deleted).toBe(true);
      expect(result.current.templates).toHaveLength(beforeLen - 1);
      expect(result.current.templates.some((t) => t.id === id)).toBe(false);
    }

    expect(result.current.templates).toHaveLength(1);
    const remainingId = result.current.templates[0].id;
    let lastDeleteResult = true;
    act(() => {
      lastDeleteResult = result.current.deleteTemplate(remainingId);
    });
    expect(lastDeleteResult).toBe(false);
    expect(result.current.templates).toHaveLength(1);
    expect(result.current.templates[0].id).toBe(remainingId);
  });

  it('reconciles TemplateBuilder selection cleanly on template delete and Reset Demo Data', () => {
    function TemplateBuilderHarness() {
      const { templates, saveTemplate, deleteTemplate, resetDemoData } =
        usePlatform();
      return (
        <div>
          <button type="button" onClick={resetDemoData}>
            Reset Demo Trigger
          </button>
          <TemplateBuilder
            templates={templates}
            onSaveTemplate={saveTemplate}
            onDeleteTemplate={deleteTemplate}
          />
        </div>
      );
    }

    render(
      <MemoryRouter>
        <PlatformProvider>
          <TemplateBuilderHarness />
        </PlatformProvider>
      </MemoryRouter>
    );

    // Create and save a custom template
    fireEvent.click(screen.getByRole('button', { name: 'New' }));
    const titleInput = screen.getByLabelText(/Role Title/i) as HTMLInputElement;
    fireEvent.change(titleInput, {
      target: { value: 'Staff Rust Audio Verification Engineer' },
    });
    fireEvent.click(
      screen.getByRole('button', { name: /Save Interview Template/i })
    );
    expect(titleInput.value).toBe('Staff Rust Audio Verification Engineer');

    // Delete the custom template -> should transition cleanly to a remaining seed template
    fireEvent.click(screen.getByRole('button', { name: /Delete Template/i }));
    expect(
      screen.queryByText('Staff Rust Audio Verification Engineer')
    ).not.toBeInTheDocument();
    expect(titleInput.value).toBe(SEED_PLATFORM_STATE.templates[0].roleTitle);

    // Create another custom template, save it, then trigger external Reset Demo Data
    fireEvent.click(screen.getByRole('button', { name: 'New' }));
    fireEvent.change(titleInput, {
      target: { value: 'Temporary Pre-Reset Role' },
    });
    fireEvent.click(
      screen.getByRole('button', { name: /Save Interview Template/i })
    );
    expect(titleInput.value).toBe('Temporary Pre-Reset Role');

    fireEvent.click(screen.getByRole('button', { name: 'Reset Demo Trigger' }));
    expect(
      screen.queryByText('Temporary Pre-Reset Role')
    ).not.toBeInTheDocument();
    expect(titleInput.value).toBe(SEED_PLATFORM_STATE.templates[0].roleTitle);
  });
});
