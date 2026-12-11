import { SelectDropdown } from '../ui/SelectDropdown';
import { RecordAvatar } from './RecordAvatar';
import { useMemo, useState } from 'react';
import {
  FileSearch,
  ArrowDownUp,
  Search,

  X,
} from 'lucide-react';
import type {
  CandidateRecord,
  CandidateStatus,
  InterviewTemplate,
} from '../../types/domain';
import { GradientButton, StatusPill } from '../layout/BrandPrimitives';

interface CandidateTableProps {
  candidates: CandidateRecord[];
  templates: InterviewTemplate[];
  roleFilter: string;
  onRoleFilterChange: (roleId: string) => void;
  onSelectCandidate: (
    candidate: CandidateRecord,
    triggerEl: HTMLElement | null
  ) => void;
}

type StatusFilter = 'All' | CandidateStatus;
type SortKey = 'score-desc' | 'score-asc' | 'date-desc' | 'date-asc';

const STATUS_OPTIONS: StatusFilter[] = [
  'All',
  'New',
  'Screening passed',
  'Hired',
  'AI Interviewed',
  'Shortlisted',
  'Advanced',
  'Rejected',
];

function formatShortDate(iso?: string): string {
  if (!iso) return 'Pending';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Pending';
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function CandidateTable({
  candidates,
  templates,
  roleFilter,
  onRoleFilterChange,
  onSelectCandidate,
}: CandidateTableProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('All');
  const [sortBy, setSortBy] = useState<SortKey>('date-desc');

  const roleOptions = useMemo(() => {
    const map = new Map<string, string>();
    templates.forEach((t) => map.set(t.id, t.roleTitle));
    candidates.forEach((c) => {
      if (!map.has(c.roleId)) {
        map.set(c.roleId, c.roleTitle);
      }
    });
    return Array.from(map.entries()).map(([id, roleTitle]) => ({
      id,
      roleTitle,
    }));
  }, [templates, candidates]);

  const filteredCandidates = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const matches = candidates.filter((cand) => {
      if (roleFilter !== 'all' && cand.roleId !== roleFilter) {
        return false;
      }
      if (statusFilter !== 'All' && cand.status !== statusFilter) {
        return false;
      }
      if (!query) return true;

      const inHeader =
        cand.name.toLowerCase().includes(query) ||
        cand.roleTitle.toLowerCase().includes(query) ||
        cand.email.toLowerCase().includes(query) ||
        cand.status.toLowerCase().includes(query) ||
        cand.summary.toLowerCase().includes(query);

      if (inHeader) return true;

      return cand.transcript.some(
        (turn) =>
          turn.question.toLowerCase().includes(query) ||
          turn.candidateAnswer.toLowerCase().includes(query) ||
          turn.rubricSignal.toLowerCase().includes(query)
      );
    });

    return [...matches].sort((a, b) => {
      if (sortBy === 'score-desc') {
        return b.overallScore - a.overallScore;
      }
      if (sortBy === 'score-asc') {
        return a.overallScore - b.overallScore;
      }
      const dateA = new Date(a.interviewedAt ?? a.appliedAt).getTime();
      const dateB = new Date(b.interviewedAt ?? b.appliedAt).getTime();
      return sortBy === 'date-desc' ? dateB - dateA : dateA - dateB;
    });
  }, [candidates, roleFilter, statusFilter, searchQuery, sortBy]);

  const statusCounts = useMemo(() => {
    const counts: Record<StatusFilter, number> = {
      All: candidates.length,
      New: 0,
      'Screening passed':0,
      Hired:0,
      'AI Interviewed': 0,
      Shortlisted: 0,
      Advanced: 0,
      Rejected: 0,
    };
    for (const c of candidates) {
      counts[c.status] += 1;
    }
    return counts;
  }, [candidates]);

  const hasActiveFilters =
    searchQuery.trim().length > 0 ||
    roleFilter !== 'all' ||
    statusFilter !== 'All';

  const resetFilters = () => {
    setSearchQuery('');
    onRoleFilterChange('all');
    setStatusFilter('All');
  };

  const toggleScoreSort = () => {
    setSortBy((prev) => (prev === 'score-desc' ? 'score-asc' : 'score-desc'));
  };

  const toggleDateSort = () => {
    setSortBy((prev) => (prev === 'date-desc' ? 'date-asc' : 'date-desc'));
  };

  return (
    <div className="min-w-0 space-y-5">
      {/* Filter Controls Card */}
      <div className="surface-card min-w-0 rounded-3xl p-5 space-y-4">
        <div className="grid gap-3 md:grid-cols-12">
          {/* Search input */}
          <div className="relative min-w-0 md:col-span-5">
            <label htmlFor="candidate-search" className="sr-only">
              Search candidates by name, role, or transcript keywords
            </label>
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#705b5d]"
              aria-hidden="true"
            />
            <input
              id="candidate-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name, role, or transcript keywords…"
              className="w-full rounded-2xl border border-[#c5a09b]/45 bg-white py-2.5 pl-10 pr-9 text-sm text-[#281a1c] placeholder:text-[#705b5d] focus:border-[#aa2630] focus:ring-2 focus:ring-[#aa2630]/20 focus:outline-none transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search query"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-[#705b5d] hover:bg-[#eee5e2] hover:text-[#281a1c] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          {/* Role dropdown */}
          <div className="min-w-0 md:col-span-4">
            <label htmlFor="candidate-role-filter" className="sr-only">
              Filter by role
            </label>
            <SelectDropdown id="candidate-role-filter" value={roleFilter} onChange={onRoleFilterChange} options={[{value:'all',label:'All roles'},...roleOptions.map(role=>({value:role.id,label:role.roleTitle}))]}/>
          </div>

          {/* Sort dropdown */}
          <div className="min-w-0 md:col-span-3">
            <label htmlFor="candidate-sort" className="sr-only">
              Sort candidates
            </label>
            <SelectDropdown id="candidate-sort" value={sortBy} onChange={v=>setSortBy(v as SortKey)} options={[{value:'date-desc',label:'Newest interviewed'},{value:'date-asc',label:'Oldest interviewed'},{value:'score-desc',label:'Highest score'},{value:'score-asc',label:'Lowest score'}]}/>
          </div>
        </div>

        {/* Status Pill Filters */}
        <div
          className="flex flex-wrap items-center justify-between gap-3 pt-1"
          role="group"
          aria-label="Filter candidates by pipeline status"
        >
          <div className="flex flex-wrap items-center gap-2">
            {STATUS_OPTIONS.map((status) => {
              const active = statusFilter === status;
              return (
                <button
                  key={status}
                  type="button"
                  onClick={() => setStatusFilter(status)}
                  aria-pressed={active}
                  data-stage={status}
                  className="stage-filter inline-flex items-center gap-2 px-2 py-2 text-sm font-semibold cursor-pointer"
                >
                  <span>{status}</span>
                  <span className="tabular-nums">
                    {statusCounts[status]}
                  </span>
                </button>
              );
            })}
          </div>

          <p className="font-mono text-xs font-medium text-[#705b5d] tabular-nums">
            Showing {filteredCandidates.length} of {candidates.length} candidates
          </p>
        </div>
      </div>

      {/* Empty State or Table */}
      {filteredCandidates.length === 0 ? (
        <div className="surface-card flex flex-col items-center justify-center rounded-3xl px-6 py-14 text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#eee5e2]">
            <FileSearch className="h-6 w-6 text-[#aa2630]" aria-hidden="true" />
          </div>
          <h3 className="font-display text-lg font-bold text-[#281a1c]">
            No matching candidates found
          </h3>
          <p className="mt-1.5 max-w-md text-sm text-[#514042]">
            Try clearing your transcript search keywords or switching the role
            and pipeline status filters.
          </p>
          {hasActiveFilters && (
            <GradientButton
              variant="secondary"
              size="sm"
              className="mt-5"
              onClick={resetFilters}
            >
              Reset Filters
            </GradientButton>
          )}
        </div>
      ) : (
        <div className="surface-card min-w-0 overflow-hidden rounded-3xl">
          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-[#c5a09b]/30 bg-[#f8f2f0] font-mono text-[11px] font-semibold uppercase tracking-wider text-[#514042]">
                  <th className="px-5 py-3.5">Candidate</th>
                  <th className="px-4 py-3.5">Role Track</th>
                  <th className="px-4 py-3.5">
                    <button
                      type="button"
                      onClick={toggleScoreSort}
                      className="inline-flex items-center gap-1 uppercase hover:text-[#aa2630] cursor-pointer"
                    >
                      Overall Score
                      <ArrowDownUp className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Transcript</th>
                  <th className="px-5 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={toggleDateSort}
                      className="inline-flex items-center gap-1 uppercase hover:text-[#aa2630] cursor-pointer"
                    >
                      Interviewed
                      <ArrowDownUp className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eee5e2]">
                {filteredCandidates.map((cand) => (
                  <tr
                    key={cand.id}
                    tabIndex={0}
                    role="button"
                    aria-label={`Inspect scorecard for ${cand.name}`}
                    onClick={(e) => onSelectCandidate(cand, e.currentTarget)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSelectCandidate(cand, e.currentTarget);
                      }
                    }}
                    className="group cursor-pointer bg-white transition-colors hover:bg-[#f8f2f0]/90 focus-visible:bg-[#f8f2f0]"
                  >
                    <td className="px-5 py-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-sm text-[#281a1c] group-hover:text-[#aa2630] transition-colors">
                          <RecordAvatar name={cand.name} applicationId={cand.id}/>{cand.name}
                        </span>
                        {cand.isNewSubmission && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#d1876d]/45 border border-[#d1876d] px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#281a1c]">

                            New AI Interview
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-[#705b5d]">{cand.email}</p>
                    </td>
                    <td className="px-4 py-4">
                      <p className="text-sm font-medium text-[#281a1c]">
                        {cand.roleTitle}
                      </p>
                    </td>
                    <td className="px-4 py-4">
                      {cand.interviewedAt ? (
                        <div className="flex items-center gap-2.5">
                          <span className="font-display text-lg font-bold text-[#281a1c] tabular-nums">
                            {cand.overallScore}
                          </span>
                          <div className="h-2 w-16 overflow-hidden rounded-full bg-[#eee5e2]">
                            <div
                              className="h-full rounded-full brand-ribbon"
                              style={{ width: `${cand.overallScore}%` }}
                            />
                          </div>
                        </div>
                      ) : (
                        <span className="font-mono text-xs font-medium text-[#705b5d]">
                          Awaiting
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-4">
                      <StatusPill status={cand.status} />
                    </td>
                    <td className="px-4 py-4">
                      <span className={cand.transcript.length ? 'workspace-transcript-count' : 'workspace-transcript-empty'}>{cand.transcript.length ? `${cand.transcript.length} ${cand.transcript.length === 1 ? 'turn' : 'turns'}` : '—'}</span>
                    </td>
                    <td className="px-5 py-4 text-right font-mono text-xs font-medium text-[#705b5d] tabular-nums">
                      {formatShortDate(cand.interviewedAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Card List */}
          <div className="divide-y divide-[#eee5e2] md:hidden">
            {filteredCandidates.map((cand) => (
              <button
                key={cand.id}
                type="button"
                onClick={(e) => onSelectCandidate(cand, e.currentTarget)}
                className="w-full min-w-0 p-4 text-left transition-colors hover:bg-[#f8f2f0] cursor-pointer space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-sm text-[#281a1c]">
                        <RecordAvatar name={cand.name} applicationId={cand.id}/>{cand.name}
                      </span>
                      {cand.isNewSubmission && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#d1876d]/45 border border-[#d1876d] px-2 py-0.5 font-mono text-[10px] font-bold text-[#281a1c]">
                          New AI Interview
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-[#514042]">
                      {cand.roleTitle}
                    </p>
                  </div>
                  <span className="shrink-0 font-display text-base font-bold text-[#281a1c] tabular-nums">
                    {cand.interviewedAt ? `${cand.overallScore}/100` : '—'}
                  </span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <StatusPill status={cand.status} />
                  <span className="font-mono text-[11px] text-[#705b5d] tabular-nums">
                    {cand.transcript.length} turns ·{' '}
                    {formatShortDate(cand.interviewedAt)}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
