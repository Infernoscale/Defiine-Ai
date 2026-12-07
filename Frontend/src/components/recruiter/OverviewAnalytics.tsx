import { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowUpRight,
  Briefcase,
  CheckCircle2,
  Mic,
  Sparkles,
  Users,
} from 'lucide-react';
import type {
  CandidateRecord,
  CandidateStatus,
  RequisitionSummary,
} from '../../types/domain';
import { StatusPill } from '../layout/BrandPrimitives';

interface OverviewAnalyticsProps {
  candidates: CandidateRecord[];
  requisitions: RequisitionSummary[];
  onOpenCandidate: (
    candidate: CandidateRecord,
    triggerEl?: HTMLElement | null
  ) => void;
  onNavigateTab: (tab: 'candidates' | 'requisitions' | 'templates') => void;
}

const STATUS_CHART_COLORS: Record<CandidateStatus, string> = {
  New: '#ece5eb',
  'AI Interviewed': '#bb8dc1',
  Shortlisted: '#eb7b5c',
  Advanced: '#1b141c',
  Rejected: '#f03737',
};

interface LegendPayloadItem {
  value?: string;
  color?: string;
}

function renderAccessibleLegend({
  payload,
}: {
  payload?: readonly LegendPayloadItem[];
}) {
  if (!payload || payload.length === 0) return null;
  return (
    <ul className="recharts-default-legend flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 pt-2">
      {payload.map((entry, idx) => (
        <li
          key={`${entry.value ?? 'item'}-${idx}`}
          className="recharts-legend-item inline-flex items-center gap-1.5"
        >
          <span
            className="inline-block h-2.5 w-2.5 shrink-0 rounded-full border border-[#bb8dc1]/60"
            style={{ backgroundColor: entry.color ?? '#1b141c' }}
            aria-hidden="true"
          />
          <span className="recharts-legend-item-text text-xs font-medium text-[#4c3f4e]">
            {entry.value}
          </span>
        </li>
      ))}
    </ul>
  );
}

function EmptyChartState({
  title,
  message,
}: {
  title: string;
  message: string;
}) {
  return (
    <div className="flex h-[260px] flex-col items-center justify-center rounded-2xl border border-dashed border-[#bb8dc1]/45 bg-[#f7f3f7] px-6 text-center">
      <Sparkles className="mb-2 h-6 w-6 text-[#bb8dc1]" aria-hidden="true" />
      <p className="text-sm font-semibold text-[#1b141c]">{title}</p>
      <p className="mt-1 max-w-xs text-xs leading-relaxed text-[#68586a]">
        {message}
      </p>
    </div>
  );
}

export function OverviewAnalytics({
  candidates,
  requisitions,
  onOpenCandidate,
  onNavigateTab,
}: OverviewAnalyticsProps) {
  const metrics = useMemo(() => {
    const activeReqs = requisitions.filter((r) => r.openPositions > 0);
    const totalOpenSeats = requisitions.reduce(
      (sum, r) => sum + r.openPositions,
      0
    );
    const completedInterviews = candidates.filter(
      (c) => c.status !== 'New' && (c.transcript.length > 0 || c.overallScore > 0)
    );
    const shortlistedOrAdvanced = candidates.filter(
      (c) => c.status === 'Shortlisted' || c.status === 'Advanced'
    );
    const shortlistRate =
      completedInterviews.length > 0
        ? Math.round(
            (shortlistedOrAdvanced.length / completedInterviews.length) * 100
          )
        : 0;
    const avgScore =
      completedInterviews.length > 0
        ? Math.round(
            completedInterviews.reduce((sum, c) => sum + c.overallScore, 0) /
              completedInterviews.length
          )
        : 0;
    const newSubmissionCount = candidates.filter(
      (c) => c.isNewSubmission
    ).length;

    return {
      activeReqCount: activeReqs.length,
      totalOpenSeats,
      totalCandidates: candidates.length,
      completedCount: completedInterviews.length,
      shortlistedCount: shortlistedOrAdvanced.length,
      shortlistRate,
      avgScore,
      newSubmissionCount,
      completedInterviews,
    };
  }, [candidates, requisitions]);

  const roleChartData = useMemo(() => {
    return requisitions.map((req) => {
      const shortTitle =
        req.roleTitle.length > 22
          ? `${req.roleTitle.slice(0, 20).trim()}…`
          : req.roleTitle;
      return {
        name: shortTitle,
        fullRole: req.roleTitle,
        Candidates: req.totalCandidates,
        Interviewed: req.interviewedCount,
        Qualified: req.shortlistedCount + req.advancedCount,
      };
    });
  }, [requisitions]);

  const statusDistributionData = useMemo(() => {
    const statuses: CandidateStatus[] = [
      'New',
      'AI Interviewed',
      'Shortlisted',
      'Advanced',
      'Rejected',
    ];
    return statuses
      .map((status) => ({
        name: status,
        value: candidates.filter((c) => c.status === status).length,
        color: STATUS_CHART_COLORS[status],
      }))
      .filter((entry) => entry.value > 0);
  }, [candidates]);

  const competencyBenchmarkData = useMemo(() => {
    const interviewed = metrics.completedInterviews;
    if (interviewed.length === 0) return [];
    const count = interviewed.length;
    const sum = interviewed.reduce(
      (acc, c) => ({
        technical: acc.technical + c.scores.technical,
        communication: acc.communication + c.scores.communication,
        problemSolving: acc.problemSolving + c.scores.problemSolving,
        roleAlignment: acc.roleAlignment + c.scores.roleAlignment,
      }),
      { technical: 0, communication: 0, problemSolving: 0, roleAlignment: 0 }
    );

    return [
      {
        competency: 'Technical Depth',
        Average: Math.round(sum.technical / count),
        Target: 82,
      },
      {
        competency: 'Communication',
        Average: Math.round(sum.communication / count),
        Target: 84,
      },
      {
        competency: 'Problem Solving',
        Average: Math.round(sum.problemSolving / count),
        Target: 80,
      },
      {
        competency: 'Role Alignment',
        Average: Math.round(sum.roleAlignment / count),
        Target: 82,
      },
    ];
  }, [metrics.completedInterviews]);

  const recentCandidates = useMemo(() => {
    return [...candidates]
      .sort((a, b) => {
        if (a.isNewSubmission && !b.isNewSubmission) return -1;
        if (!a.isNewSubmission && b.isNewSubmission) return 1;
        const dateA = new Date(a.interviewedAt ?? a.appliedAt).getTime();
        const dateB = new Date(b.interviewedAt ?? b.appliedAt).getTime();
        return dateB - dateA;
      })
      .slice(0, 4);
  }, [candidates]);

  const tooltipContentStyle = {
    backgroundColor: '#ffffff',
    borderColor: 'rgba(187, 141, 193, 0.45)',
    borderRadius: '14px',
    boxShadow: '0 14px 30px -12px rgba(27,20,28,0.18)',
    color: '#1b141c',
    fontSize: '12px',
    fontFamily: 'Plus Jakarta Sans, sans-serif',
  } as const;

  return (
    <div className="min-w-0 space-y-6">
      {/* 4 Editorial KPI Cards */}
      <div className="grid min-w-0 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <button
          type="button"
          onClick={() => onNavigateTab('requisitions')}
          className="surface-card surface-card-interactive group relative min-w-0 overflow-hidden rounded-3xl p-5 pt-6 text-left cursor-pointer"
        >
          <span
            className="brand-ribbon pointer-events-none absolute inset-x-0 top-0 h-1"
            aria-hidden="true"
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#ece5eb] text-[#1b141c]">
              <Briefcase className="h-5 w-5 text-[#c81e1e]" aria-hidden="true" />
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#f7f3f7] px-2.5 py-1 font-mono text-[11px] font-semibold text-[#4c3f4e] border border-[#bb8dc1]/30 tabular-nums">
              {metrics.totalOpenSeats} open seats
              <ArrowUpRight className="h-3.5 w-3.5 text-[#68586a] group-hover:text-[#c81e1e]" />
            </span>
          </div>
          <p className="mt-4 font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[#68586a]">
            Active Requisitions
          </p>
          <p className="mt-1 font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#1b141c] tabular-nums">
            {metrics.activeReqCount}
          </p>
          <p className="mt-1 text-xs text-[#4c3f4e]">
            Synced with Interview Templates
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('candidates')}
          className="surface-card surface-card-interactive group relative min-w-0 overflow-hidden rounded-3xl p-5 pt-6 text-left cursor-pointer"
        >
          <span
            className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-[#f03737]"
            aria-hidden="true"
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#ece5eb] text-[#1b141c]">
              <Users className="h-5 w-5 text-[#f03737]" aria-hidden="true" />
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#eb7b5c]/30 px-2.5 py-1 font-mono text-[11px] font-semibold text-[#1b141c] border border-[#eb7b5c]/60 tabular-nums">
              {metrics.newSubmissionCount > 0
                ? `${metrics.newSubmissionCount} new studio`
                : 'Pipeline live'}
            </span>
          </div>
          <p className="mt-4 font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[#68586a]">
            Total Candidates
          </p>
          <p className="mt-1 font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#1b141c] tabular-nums">
            {metrics.totalCandidates}
          </p>
          <p className="mt-1 text-xs text-[#4c3f4e]">
            Across {requisitions.length} active role tracks
          </p>
        </button>

        <div className="surface-card surface-card-interactive relative min-w-0 overflow-hidden rounded-3xl p-5 pt-6">
          <span
            className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-[#eb7b5c]"
            aria-hidden="true"
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#ece5eb] text-[#1b141c]">
              <Mic className="h-5 w-5 text-[#eb7b5c]" aria-hidden="true" />
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#bb8dc1]/30 px-2.5 py-1 font-mono text-[11px] font-semibold text-[#1b141c] border border-[#bb8dc1]/60 tabular-nums">
              Avg {metrics.avgScore}/100
            </span>
          </div>
          <p className="mt-4 font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[#68586a]">
            AI Interviews Completed
          </p>
          <p className="mt-1 font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#1b141c] tabular-nums">
            {metrics.completedCount}
          </p>
          <p className="mt-1 text-xs text-[#4c3f4e]">
            TTS + Voice rubric evaluated
          </p>
        </div>

        <div className="surface-card surface-card-interactive relative min-w-0 overflow-hidden rounded-3xl p-5 pt-6">
          <span
            className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-[#bb8dc1]"
            aria-hidden="true"
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#ece5eb] text-[#1b141c]">
              <CheckCircle2
                className="h-5 w-5 text-[#1b141c]"
                aria-hidden="true"
              />
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#ece5eb] px-2.5 py-1 font-mono text-[11px] font-semibold text-[#1b141c] border border-[#bb8dc1]/45 tabular-nums">
              {metrics.shortlistedCount} qualified
            </span>
          </div>
          <p className="mt-4 font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[#68586a]">
            Shortlist Rate
          </p>
          <p className="mt-1 font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#1b141c] tabular-nums">
            {metrics.shortlistRate}%
          </p>
          <p className="mt-1 text-xs text-[#4c3f4e]">
            Shortlisted or Advanced of interviewed
          </p>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid min-w-0 gap-6 lg:grid-cols-12">
        {/* Chart 1: Pipeline Funnel / Candidates per Role */}
        <div className="surface-card min-w-0 overflow-hidden rounded-3xl p-5 sm:p-6 lg:col-span-7">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <h2 className="font-display text-lg font-bold text-[#1b141c]">
                Pipeline Funnel by Role
              </h2>
              <p className="text-xs text-[#68586a]">
                Total candidates, AI interviewed, and shortlisted/advanced per requisition
              </p>
            </div>
            <span className="rounded-full bg-[#f7f3f7] px-3 py-1 font-mono text-[11px] font-semibold text-[#4c3f4e] border border-[#bb8dc1]/30">
              Live Store
            </span>
          </div>

          {roleChartData.length === 0 ? (
            <EmptyChartState
              title="No requisitions configured"
              message="Create an interview template to start tracking role pipeline metrics."
            />
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart
                data={roleChartData}
                margin={{ top: 10, right: 16, left: -12, bottom: 8 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="rgba(187, 141, 193, 0.25)"
                  vertical={false}
                />
                <XAxis
                  dataKey="name"
                  tick={{
                    fill: '#4c3f4e',
                    fontSize: 11,
                    fontFamily: 'Plus Jakarta Sans, sans-serif',
                  }}
                  axisLine={{ stroke: 'rgba(187, 141, 193, 0.4)' }}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{
                    fill: '#68586a',
                    fontSize: 11,
                    fontFamily: 'Plus Jakarta Sans, sans-serif',
                  }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip contentStyle={tooltipContentStyle} />
                <Legend content={renderAccessibleLegend} />
                <Bar
                  dataKey="Candidates"
                  fill="#bb8dc1"
                  radius={[8, 8, 0, 0]}
                  maxBarSize={28}
                />
                <Bar
                  dataKey="Interviewed"
                  fill="#eb7b5c"
                  radius={[8, 8, 0, 0]}
                  maxBarSize={28}
                />
                <Bar
                  dataKey="Qualified"
                  fill="#f03737"
                  radius={[8, 8, 0, 0]}
                  maxBarSize={28}
                />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Chart 2: Candidate Status Distribution Donut */}
        <div className="surface-card min-w-0 overflow-hidden rounded-3xl p-5 sm:p-6 lg:col-span-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <h2 className="font-display text-lg font-bold text-[#1b141c]">
                Candidate Status Distribution
              </h2>
              <p className="text-xs text-[#68586a]">
                Real-time breakdown across pipeline stages
              </p>
            </div>
          </div>

          {statusDistributionData.length === 0 ? (
            <EmptyChartState
              title="No candidates yet"
              message="Launch a candidate AI interview or reset demo data to inspect pipeline distribution."
            />
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie
                  data={statusDistributionData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="46%"
                  innerRadius={56}
                  outerRadius={86}
                  paddingAngle={3}
                >
                  {statusDistributionData.map((entry) => (
                    <Cell
                      key={entry.name}
                      fill={entry.color}
                      stroke={entry.name === 'New' ? '#bb8dc1' : '#ffffff'}
                      strokeWidth={1.5}
                    />
                  ))}
                </Pie>
                <Tooltip contentStyle={tooltipContentStyle} />
                <Legend
                  verticalAlign="bottom"
                  content={renderAccessibleLegend}
                />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Bottom Row: Competency Benchmark + Recent Activity */}
      <div className="grid min-w-0 gap-6 lg:grid-cols-12">
        <div className="surface-card min-w-0 overflow-hidden rounded-3xl p-5 sm:p-6 lg:col-span-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <h2 className="font-display text-lg font-bold text-[#1b141c]">
                Average Competency Benchmark
              </h2>
              <p className="text-xs text-[#68586a]">
                Mean semantic rubric scores across completed AI interviews vs. target bar
              </p>
            </div>
          </div>

          {competencyBenchmarkData.length === 0 ? (
            <EmptyChartState
              title="No completed evaluations"
              message="Complete an AI interview in Candidate Studio to plot competency averages."
            />
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <RadarChart
                cx="50%"
                cy="50%"
                outerRadius="72%"
                data={competencyBenchmarkData}
              >
                <PolarGrid stroke="rgba(187, 141, 193, 0.45)" />
                <PolarAngleAxis
                  dataKey="competency"
                  tick={{
                    fill: '#1b141c',
                    fontSize: 11,
                    fontWeight: 600,
                    fontFamily: 'Plus Jakarta Sans, sans-serif',
                  }}
                />
                <PolarRadiusAxis
                  angle={30}
                  domain={[0, 100]}
                  tick={{
                    fill: '#68586a',
                    fontSize: 10,
                    fontFamily: 'Plus Jakarta Sans, sans-serif',
                  }}
                />
                <Radar
                  name="Cohort Avg"
                  dataKey="Average"
                  stroke="#f03737"
                  fill="#eb7b5c"
                  fillOpacity={0.45}
                />
                <Radar
                  name="Target Bar"
                  dataKey="Target"
                  stroke="#1b141c"
                  fill="#bb8dc1"
                  fillOpacity={0.22}
                />
                <Tooltip contentStyle={tooltipContentStyle} />
                <Legend content={renderAccessibleLegend} />
              </RadarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Recent Candidate Activity */}
        <div className="surface-card min-w-0 overflow-hidden rounded-3xl p-5 sm:p-6 lg:col-span-6 flex flex-col justify-between">
          <div className="min-w-0">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <h2 className="font-display text-lg font-bold text-[#1b141c]">
                  Recent Evaluation Feed
                </h2>
                <p className="text-xs text-[#68586a]">
                  Click any candidate to inspect their TTS transcript &amp; rubric scorecard
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab('candidates')}
                className="font-mono text-xs font-semibold text-[#c81e1e] hover:underline cursor-pointer"
              >
                View all ({candidates.length})
              </button>
            </div>

            {recentCandidates.length === 0 ? (
              <EmptyChartState
                title="No candidate records"
                message="Run a Candidate Studio interview or reset demo data to populate the feed."
              />
            ) : (
              <ul className="space-y-3">
                {recentCandidates.map((cand) => (
                  <li key={cand.id} className="min-w-0">
                    <button
                      type="button"
                      onClick={(e) => onOpenCandidate(cand, e.currentTarget)}
                      className="w-full min-w-0 rounded-2xl border border-[#bb8dc1]/28 bg-[#f7f3f7]/80 px-4 py-3 text-left transition-all hover:border-[#bb8dc1] hover:bg-white cursor-pointer flex flex-wrap sm:flex-nowrap items-center justify-between gap-3"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-sm text-[#1b141c] truncate">
                            {cand.name}
                          </span>
                          {cand.isNewSubmission && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#eb7b5c]/40 border border-[#eb7b5c] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#1b141c]">
                              New AI Interview
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-xs text-[#4c3f4e] truncate">
                          {cand.roleTitle}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                        <span className="font-mono text-xs font-bold text-[#1b141c] tabular-nums">
                          {cand.overallScore > 0 ? `${cand.overallScore}/100` : '—'}
                        </span>
                        <StatusPill status={cand.status} />
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
