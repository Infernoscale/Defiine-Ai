import React from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import {
  DefineLogo,
  candidateVoiceStudioImg,
  companyHrBannerImg,
  heroInterviewStageImg,
} from '../layout/BrandPrimitives';
import type { UserRole } from '../../types/domain';

interface AuthSplitLayoutProps {
  headline: string;
  accentPhrase?: string;
  eyebrow?: string;
  subheadline: string;
  highlights?: string[];
  bannerImage?: string;
  bannerAlt?: string;
  bannerKey?: string;
  children: React.ReactNode;
}

export interface AuthShowcaseConfig {
  bannerKey: UserRole;
  eyebrow: string;
  headline: string;
  accentPhrase: string;
  subheadline: string;
  highlights: string[];
  bannerImage: string;
  bannerAlt: string;
}

/** Returns role-tailored editorial copy and artwork for /login and /signup. */
export function getAuthShowcaseConfig(role: UserRole): AuthShowcaseConfig {
  if (role === 'recruiter') {
    return {
      bannerKey: 'recruiter',
      eyebrow: 'For Hiring Teams & HR',
      headline: 'Find your best talent. Hire with clarity.',
      accentPhrase: 'best talent.',
      subheadline:
        'Screen applicants consistently, review structured interview insights, and align your team on every hire.',
      highlights: ['Structured rubrics', 'AI voice screening', 'Team shortlists'],
      bannerImage: companyHrBannerImg,
      bannerAlt: 'Define.ai HR & Company talent pipeline visual',
    };
  }

  return {
    bannerKey: 'candidate',
    eyebrow: 'For Job Seekers',
    headline: 'Find your best job. Built around you.',
    accentPhrase: 'best job.',
    subheadline:
      'Discover roles matched to your strengths, complete fair voice interviews, and track every step clearly.',
    highlights: ['Smart role matching', 'Fair voice interviews', 'Clear next steps'],
    bannerImage: candidateVoiceStudioImg,
    bannerAlt: 'Define.ai structured candidate interview visual',
  };
}

function renderHeadlineWithAccent(headline: string, accentPhrase?: string) {
  if (!accentPhrase) {
    return headline;
  }
  const idx = headline.indexOf(accentPhrase);
  if (idx === -1) {
    return headline;
  }
  const before = headline.slice(0, idx);
  const after = headline.slice(idx + accentPhrase.length);

  return (
    <>
      {before}
      <span
        className="bg-clip-text text-transparent"
        style={{
          backgroundImage:
            'linear-gradient(135deg, #c81e1e 0%, #f03737 38%, #eb7b5c 72%, #bb8dc1 100%)',
        }}
      >
        {accentPhrase}
      </span>
      {after}
    </>
  );
}

export function AuthSplitLayout({
  headline,
  accentPhrase,
  eyebrow,
  subheadline,
  highlights,
  bannerImage = heroInterviewStageImg,
  bannerAlt = 'Define.ai connected hiring workspace',
  bannerKey = 'default',
  children,
}: AuthSplitLayoutProps) {
  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-white">
      {/* Left Brand & Editorial Showcase Panel */}
      <div className="relative flex flex-col justify-between overflow-hidden border-b border-[#bb8dc1]/30 bg-gradient-to-br from-[#ffffff] via-[#f7f3f7] to-[#ece5eb] p-6 sm:p-10 lg:w-1/2 lg:border-b-0 lg:border-r lg:p-14 xl:p-16">
        {/* Top architectural hairline accent */}
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-[2px] opacity-85"
          style={{
            background:
              'linear-gradient(90deg, rgba(200,30,30,0.65) 0%, rgba(235,123,92,0.55) 45%, rgba(187,141,193,0.6) 100%)',
          }}
          aria-hidden="true"
        />

        {/* Subtle ambient orchid + coral radial auras */}
        <div
          className="pointer-events-none absolute -top-24 -left-24 h-80 w-80 rounded-full opacity-35 blur-3xl"
          style={{
            background:
              'radial-gradient(circle, rgba(187,141,193,0.45) 0%, rgba(236,229,235,0) 72%)',
          }}
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-24 -right-24 h-96 w-96 rounded-full opacity-45 blur-3xl"
          style={{
            background:
              'radial-gradient(circle, rgba(235,123,92,0.42) 0%, rgba(187,141,193,0.38) 52%, transparent 74%)',
          }}
          aria-hidden="true"
        />

        {/* Header Bar */}
        <div className="relative z-10 flex items-center justify-between gap-4">
          <Link
            to="/"
            aria-label="Define.ai Home"
            className="inline-flex rounded-full focus-visible:outline-2 focus-visible:outline-[#c81e1e]"
          >
            <DefineLogo size="md" />
          </Link>

          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#bb8dc1]/35 bg-white/75 px-3.5 py-1.5 text-xs font-semibold text-[#4c3f4e] backdrop-blur-sm hover:border-[#bb8dc1]/65 hover:text-[#1b141c] transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to home
          </Link>
        </div>

        {/* Center Showcase Content */}
        <AnimatePresence mode="wait">
          <motion.div
            key={bannerKey}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.25 }}
            className="relative z-10 my-7 flex flex-col gap-6"
          >
            <div className="hidden lg:block overflow-hidden rounded-[26px] border border-[#bb8dc1]/40 bg-white/85 p-2.5 shadow-[0_24px_56px_-26px_rgba(27,20,28,0.22),0_4px_18px_-6px_rgba(187,141,193,0.24)] backdrop-blur-sm">
              <img
                src={bannerImage}
                alt={bannerAlt}
                className="aspect-[16/10] w-full rounded-[18px] object-cover"
              />
            </div>

            <div className="max-w-lg space-y-3.5 pt-1 lg:pt-0">
              {eyebrow && (
                <div className="inline-flex items-center gap-2 rounded-full border border-[#bb8dc1]/40 bg-white/80 px-3 py-1 backdrop-blur-sm">
                  <span
                    className="h-1.5 w-1.5 rounded-full bg-[#c81e1e]"
                    aria-hidden="true"
                  />
                  <span className="font-brand text-[11px] font-semibold uppercase tracking-[0.16em] text-[#4c3f4e]">
                    {eyebrow}
                  </span>
                </div>
              )}

              <h2 className="font-display text-3xl font-bold tracking-[-0.03em] text-[#1b141c] sm:text-4xl leading-[1.08]">
                {renderHeadlineWithAccent(headline, accentPhrase)}
              </h2>

              <p className="text-sm sm:text-[15px] leading-[1.6] text-[#4c3f4e]">
                {subheadline}
              </p>

              {highlights && highlights.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {highlights.map((item) => (
                    <span
                      key={item}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#bb8dc1]/35 bg-white/85 px-3 py-1 text-xs font-medium text-[#1b141c] shadow-[0_2px_8px_-4px_rgba(27,20,28,0.1)]"
                    >
                      <CheckCircle2
                        className="h-3.5 w-3.5 text-[#c81e1e]"
                        aria-hidden="true"
                      />
                      {item}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Footer Strip */}
        <div className="relative z-10 hidden lg:flex items-center justify-between border-t border-[#bb8dc1]/25 pt-4 text-xs font-medium text-[#68586a]">
          <span>© 2026 Define.ai</span>
          <span>Connected recruitment workspace</span>
        </div>
      </div>

      {/* Right Form Panel */}
      <div className="flex flex-1 items-center justify-center bg-white px-6 py-12 sm:px-10 lg:w-1/2 lg:px-16">
        <div className="w-full max-w-md">{children}</div>
      </div>
    </div>
  );
}
