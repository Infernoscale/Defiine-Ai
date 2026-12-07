import { useMemo, useState } from 'react';
import {
  ArrowDownUp,
  FileSearch,
  MessageSquareText,
  Search,
  Sparkles,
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
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#68586a]"
              aria-hidden="true"
            />
            <input
              id="candidate-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name, role, or transcript keywords…"
              className="w-full rounded-2xl border border-[#bb8dc1]/45 bg-white py-2.5 pl-10 pr-9 text-sm text-[#1b141c] placeholder:text-[#68586a] focus:border-[#c81e1e] focus:ring-2 focus:ring-[#c81e1e]/20 focus:outline-none transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search query"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-[#68586a] hover:bg-[#ece5eb] hover:text-[#1b141c] cursor-pointer"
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
            <select
              id="candidate-role-filter"
              value={roleFilter}
              onChange={(e) => onRoleFilterChange(e.target.value)}
              className="w-full rounded-2xl border border-[#bb8dc1]/45 bg-white px-3.5 py-2.5 text-sm font-medium text-[#1b141c] focus:border-[#c81e1e] focus:ring-2 focus:ring-[#c81e1e]/20 focus:outline-none cursor-pointer transition-colors"
            >
              <option value="all">All Role Requisitions</option>
              {roleOptions.map((role) => (
                <option key={role.id} value={role.id}>
                  {role.roleTitle}
                </option>
              ))}
            </select>
          </div>

          {/* Sort dropdown */}
          <div className="min-w-0 md:col-span-3">
            <label htmlFor="candidate-sort" className="sr-only">
              Sort candidates
            </label>
            <div className="relative">
              <ArrowDownUp
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#68586a]"
                aria-hidden="true"
              />
              <select
                id="candidate-sort"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortKey)}
                className="w-full rounded-2xl border border-[#bb8dc1]/45 bg-white py-2.5 pl-10 pr-3.5 text-sm font-medium text-[#1b141c] focus:border-[#c81e1e] focus:ring-2 focus:ring-[#c81e1e]/20 focus:outline-none cursor-pointer transition-colors"
              >
                <option value="date-desc">Newest Interviewed</option>
                <option value="date-asc">Oldest Interviewed</option>
                <option value="score-desc">Highest Rubric Score</option>
                <option value="score-asc">Lowest Rubric Score</option>
              </select>
            </div>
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
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                    active
                      ? 'bg-[#1b141c] text-white shadow-xs'
                      : 'bg-[#f7f3f7] text-[#4c3f4e] border border-[#bb8dc1]/35 hover:bg-[#ece5eb] hover:text-[#1b141c]'
                  }`}
                >
                  <span>{status}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums ${
                      active
                        ? 'bg-white/20 text-white'
                        : 'bg-white text-[#4c3f4e]'
                    }`}
                  >
                    {statusCounts[status]}
                  </span>
                </button>
              );
            })}
          </div>

          <p className="font-mono text-xs font-medium text-[#68586a] tabular-nums">
            Showing {filteredCandidates.length} of {candidates.length} candidates
          </p>
        </div>
      </div>

      {/* Empty State or Table */}
      {filteredCandidates.length === 0 ? (
        <div className="surface-card flex flex-col items-center justify-center rounded-3xl px-6 py-14 text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#ece5eb]">
            <FileSearch className="h-6 w-6 text-[#c81e1e]" aria-hidden="true" />
          </div>
          <h3 className="font-display text-lg font-bold text-[#1b141c]">
            No matching candidates found
          </h3>
          <p className="mt-1.5 max-w-md text-sm text-[#4c3f4e]">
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
                <tr className="border-b border-[#bb8dc1]/30 bg-[#f7f3f7] font-mono text-[11px] font-semibold uppercase tracking-wider text-[#4c3f4e]">
                  <th className="px-5 py-3.5">Candidate</th>
                  <th className="px-4 py-3.5">Role Track</th>
                  <th className="px-4 py-3.5">
                    <button
                      type="button"
                      onClick={toggleScoreSort}
                      className="inline-flex items-center gap-1 uppercase hover:text-[#c81e1e] cursor-pointer"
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
                      className="inline-flex items-center gap-1 uppercase hover:text-[#c81e1e] cursor-pointer"
                    >
                      Interviewed
                      <ArrowDownUp className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ece5eb]">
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
                    className="group cursor-pointer bg-white transition-colors hover:bg-[#f7f3f7]/90 focus-visible:bg-[#f7f3f7]"
                  >
                    <td className="px-5 py-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-sm text-[#1b141c] group-hover:text-[#c81e1e] transition-colors">
                          {cand.name}
                        </span>
                        {cand.isNewSubmission && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#eb7b5c]/45 border border-[#eb7b5c] px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#1b141c]">
                            <Sparkles className="h-3 w-3 text-[#c81e1e]" aria-hidden="true" />
                            New AI Interview
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-[#68586a]">{cand.email}</p>
                    </td>
                    <td className="px-4 py-4">
                      <p className="text-sm font-medium text-[#1b141c]">
                        {cand.roleTitle}
                      </p>
                    </td>
                    <td className="px-4 py-4">
                      {cand.overallScore > 0 ? (
                        <div className="flex items-center gap-2.5">
                          <span className="font-display text-lg font-bold text-[#1b141c] tabular-nums">
                            {cand.overallScore}
                          </span>
                          <div className="h-2 w-16 overflow-hidden rounded-full bg-[#ece5eb]">
                            <div
                              className="h-full rounded-full brand-ribbon"
                              style={{ width: `${cand.overallScore}%` }}
                            />
                          </div>
                        </div>
                      ) : (
                        <span className="font-mono text-xs font-medium text-[#68586a]">
                          Awaiting
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-4">
                      <StatusPill status={cand.status} />
                    </td>
                    <td className="px-4 py-4">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f7f3f7] px-2.5 py-1 font-mono text-xs font-medium text-[#4c3f4e] border border-[#bb8dc1]/30 tabular-nums">
                        <MessageSquareText className="h-3.5 w-3.5 text-[#bb8dc1]" aria-hidden="true" />
                        {cand.transcript.length}{' '}
                        {cand.transcript.length === 1 ? 'turn' : 'turns'}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-right font-mono text-xs font-medium text-[#68586a] tabular-nums">
                      {formatShortDate(cand.interviewedAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Card List */}
          <div className="divide-y divide-[#ece5eb] md:hidden">
            {filteredCandidates.map((cand) => (
              <button
                key={cand.id}
                type="button"
                onClick={(e) => onSelectCandidate(cand, e.currentTarget)}
                className="w-full min-w-0 p-4 text-left transition-colors hover:bg-[#f7f3f7] cursor-pointer space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-sm text-[#1b141c]">
                        {cand.name}
                      </span>
                      {cand.isNewSubmission && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#eb7b5c]/45 border border-[#eb7b5c] px-2 py-0.5 font-mono text-[10px] font-bold text-[#1b141c]">
                          New AI Interview
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-[#4c3f4e]">
                      {cand.roleTitle}
                    </p>
                  </div>
                  <span className="shrink-0 font-display text-base font-bold text-[#1b141c] tabular-nums">
                    {cand.overallScore > 0 ? `${cand.overallScore}/100` : '—'}
                  </span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <StatusPill status={cand.status} />
                  <span className="font-mono text-[11px] text-[#68586a] tabular-nums">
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
