import { Link } from 'react-router-dom';
import {
  Briefcase,
  ExternalLink,
  MapPin,
  Minus,
  Plus,
  SlidersHorizontal,
  Users,
} from 'lucide-react';
import type { RequisitionSummary } from '../../types/domain';
import { GradientButton } from '../layout/BrandPrimitives';

interface RequisitionsPanelProps {
  requisitions: RequisitionSummary[];
  onUpdatePositions: (templateId: string, openPositions: number) => void;
  onFilterCandidatesByRole: (templateId: string) => void;
  onEditTemplate: (templateId: string) => void;
}

export function RequisitionsPanel({
  requisitions,
  onUpdatePositions,
  onFilterCandidatesByRole,
  onEditTemplate,
}: RequisitionsPanelProps) {
  if (requisitions.length === 0) {
    return (
      <div className="surface-card flex flex-col items-center justify-center rounded-3xl px-6 py-14 text-center">
        <Briefcase className="mb-3 h-8 w-8 text-[#bb8dc1]" aria-hidden="true" />
        <h3 className="text-lg font-bold text-[#1b141c]">
          No open requisitions
        </h3>
        <p className="mt-1 max-w-md text-sm text-[#4c3f4e]">
          Create an interview template to automatically open a requisition track.
        </p>
      </div>
    );
  }

  return (
    <div className="grid min-w-0 gap-5 md:grid-cols-2">
      {requisitions.map((req) => {
        const isActive = req.openPositions > 0;
        return (
          <article
            key={req.templateId}
            className="surface-card surface-card-interactive relative min-w-0 overflow-hidden rounded-3xl p-5 pt-6 sm:p-6 sm:pt-7 flex flex-col justify-between gap-5"
          >
            <span
              className={`pointer-events-none absolute inset-x-0 top-0 h-1 ${
                isActive ? 'brand-ribbon' : 'bg-[#bb8dc1]/45'
              }`}
              aria-hidden="true"
            />
            <div className="min-w-0 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-[#ece5eb] px-2.5 py-0.5 font-mono text-[11px] font-bold uppercase tracking-wider text-[#1b141c]">
                      {req.department}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] font-bold ${
                        isActive
                          ? 'bg-[#eb7b5c]/35 text-[#1b141c] border border-[#eb7b5c]'
                          : 'bg-[#f7f3f7] text-[#68586a] border border-[#bb8dc1]/30'
                      }`}
                    >
                      {isActive ? 'Hiring Active' : 'Paused (0 seats)'}
                    </span>
                  </div>
                  <h3 className="mt-2 font-display text-lg font-bold text-[#1b141c] leading-snug">
                    {req.roleTitle}
                  </h3>
                  <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-[#68586a]">
                    <span>{req.seniority}</span>
                    <span>·</span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-[#bb8dc1]" aria-hidden="true" />
                      {req.location}
                    </span>
                  </div>
                </div>

                {/* Open Positions Stepper */}
                <div className="rounded-2xl border border-[#bb8dc1]/40 bg-[#f7f3f7] px-3 py-2 text-center shrink-0">
                  <span className="block font-mono text-[10px] font-bold uppercase tracking-[0.1em] text-[#68586a]">
                    Open Seats
                  </span>
                  <div className="mt-1 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        onUpdatePositions(
                          req.templateId,
                          Math.max(0, req.openPositions - 1)
                        )
                      }
                      disabled={req.openPositions <= 0}
                      aria-label={`Decrease open seats for ${req.roleTitle}`}
                      className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-[#bb8dc1]/50 bg-white text-[#1b141c] hover:bg-[#ece5eb] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                    >
                      <Minus className="h-3 w-3" aria-hidden="true" />
                    </button>
                    <span className="min-w-[1.5rem] font-display text-lg font-bold text-[#1b141c] tabular-nums">
                      {req.openPositions}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdatePositions(req.templateId, req.openPositions + 1)
                      }
                      aria-label={`Increase open seats for ${req.roleTitle}`}
                      className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-[#bb8dc1]/50 bg-white text-[#1b141c] hover:bg-[#ece5eb] cursor-pointer"
                    >
                      <Plus className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Pipeline Metrics Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 rounded-2xl bg-[#f7f3f7] p-3 border border-[#bb8dc1]/25 text-center">
                <div className="min-w-0">
                  <span className="block font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-[#68586a]">
                    Total
                  </span>
                  <span className="mt-0.5 block font-display text-lg font-bold text-[#1b141c] tabular-nums">
                    {req.totalCandidates}
                  </span>
                </div>
                <div className="min-w-0">
                  <span className="block font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-[#68586a]">
                    AI Screened
                  </span>
                  <span className="mt-0.5 block font-display text-lg font-bold text-[#1b141c] tabular-nums">
                    {req.interviewedCount}
                  </span>
                </div>
                <div className="min-w-0">
                  <span className="block font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-[#68586a]">
                    Qualified
                  </span>
                  <span className="mt-0.5 block font-display text-lg font-bold text-[#1b141c] tabular-nums">
                    {req.shortlistedCount + req.advancedCount}
                  </span>
                </div>
                <div className="min-w-0">
                  <span className="block font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-[#68586a]">
                    Avg Score
                  </span>
                  <span className="mt-0.5 block font-display text-lg font-bold text-[#c81e1e] tabular-nums">
                    {req.avgScore > 0 ? req.avgScore : '—'}
                  </span>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#ece5eb] pt-4">
              <div className="flex flex-wrap items-center gap-2">
                <GradientButton
                  size="sm"
                  variant="secondary"
                  onClick={() => onFilterCandidatesByRole(req.templateId)}
                >
                  <Users className="h-3.5 w-3.5" aria-hidden="true" />
                  Candidates ({req.totalCandidates})
                </GradientButton>
                <GradientButton
                  size="sm"
                  variant="ghost"
                  onClick={() => onEditTemplate(req.templateId)}
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                  Edit Rubric
                </GradientButton>
              </div>

              <Link
                to={`/interview?role=${encodeURIComponent(req.templateId)}`}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#c81e1e] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#a91818] transition-colors shadow-[0_6px_16px_-8px_rgba(200,30,30,0.5),inset_0_1px_0_rgba(255,255,255,0.2)]"
              >
                Launch Interview
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </article>
        );
      })}
    </div>
  );
}
