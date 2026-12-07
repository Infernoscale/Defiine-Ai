import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { Footer } from '../components/layout/Footer';
import { Navbar } from '../components/layout/Navbar';
import {
  GradientButton,
  SectionContainer,
  candidateVoiceStudioImg,
  recruiterInsightsVisualImg,
} from '../components/layout/BrandPrimitives';

const HIRING_STEPS = [
  {
    step: '01',
    title: 'Publish a role',
    description:
      'Create a job description and share the relevant requirements with applicants.',
  },
  {
    step: '02',
    title: 'Review applications',
    description:
      'Review skills, experience and resume analysis. Decide which applicants to shortlist.',
  },
  {
    step: '03',
    title: 'Interview candidates',
    description:
      'Make interviews available, then review responses and evaluations.',
  },
  {
    step: '04',
    title: 'Make your decision',
    description:
      'Compare candidate profiles and track the next step in your pipeline.',
  },
];

const SEEKER_STEPS = [
  {
    step: '01',
    title: 'Create your profile',
    description: 'Add your experience and relevant skills.',
  },
  {
    step: '02',
    title: 'Discover roles',
    description: 'Browse open jobs and apply to those that suit you.',
  },
  {
    step: '03',
    title: 'Take your interview',
    description:
      'Review invitations and complete the voice or TTS interview when ready.',
  },
  {
    step: '04',
    title: 'Track your progress',
    description:
      'Keep track of applications and available interview feedback.',
  },
];

export function HowItWorksPage() {
  const [path, setPath] = useState<'hiring' | 'seeker'>('hiring');
  const steps = path === 'hiring' ? HIRING_STEPS : SEEKER_STEPS;

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar />
      <main className="flex-1">
        <div className="band-white">
          <SectionContainer className="py-16 sm:py-24">
            <div className="max-w-3xl space-y-5">
              <p className="font-sans text-xs sm:text-[13px] font-bold uppercase tracking-[0.1em] text-[#c81e1e]">
                How it works
              </p>
              <h1 className="font-display text-4xl font-bold tracking-tight text-[#1b141c] sm:text-5xl lg:text-6xl">
                Two paths. One better hiring experience.
              </h1>
              <p className="text-lg leading-relaxed text-[#4c3f4e]">
                From finding the right role to finding the right person,
                here&apos;s how to get started.
              </p>
              <div className="pt-2">
                <a href="#process-steps">
                  <GradientButton variant="primary" size="lg">
                    Explore the process
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </GradientButton>
                </a>
              </div>
            </div>
          </SectionContainer>
        </div>

        <div id="process-steps" className="band-mist">
          <SectionContainer className="py-16 sm:py-24 space-y-10">
            <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
              <div className="space-y-2">
                <p className="font-sans text-xs sm:text-[13px] font-bold uppercase tracking-[0.1em] text-[#c81e1e]">
                  {path === 'hiring' ? 'For hiring teams' : 'For job seekers'}
                </p>
                <h2 className="font-display text-3xl font-bold tracking-tight text-[#1b141c]">
                  {path === 'hiring'
                    ? 'Manage the recruitment process.'
                    : 'Find and follow your opportunities.'}
                </h2>
              </div>

              <div
                role="tablist"
                aria-label="Choose path"
                className="inline-flex rounded-2xl border border-[#bb8dc1]/40 bg-white p-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={path === 'hiring'}
                  onClick={() => setPath('hiring')}
                  className={`rounded-xl px-4 py-2 text-sm font-semibold transition-colors cursor-pointer ${
                    path === 'hiring'
                      ? 'bg-[#1b141c] text-white'
                      : 'text-[#4c3f4e] hover:text-[#1b141c]'
                  }`}
                >
                  Hiring teams
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={path === 'seeker'}
                  onClick={() => setPath('seeker')}
                  className={`rounded-xl px-4 py-2 text-sm font-semibold transition-colors cursor-pointer ${
                    path === 'seeker'
                      ? 'bg-[#1b141c] text-white'
                      : 'text-[#4c3f4e] hover:text-[#1b141c]'
                  }`}
                >
                  Job seekers
                </button>
              </div>
            </div>

            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
              {steps.map((item) => (
                <div
                  key={item.step}
                  className="surface-card rounded-3xl p-6 space-y-4"
                >
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-full coral-orchid-pill font-display text-sm font-bold text-[#1b141c] tabular-nums">
                    {item.step}
                  </span>
                  <h3 className="font-display text-xl font-bold text-[#1b141c]">
                    {item.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-[#4c3f4e]">
                    {item.description}
                  </p>
                </div>
              ))}
            </div>

            <div>
              <Link to="/signup">
                <GradientButton variant="primary" size="md">
                  Get started
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </GradientButton>
              </Link>
            </div>
          </SectionContainer>
        </div>

        <div className="band-white">
          <SectionContainer className="py-16 sm:py-24 space-y-10">
            <div className="max-w-2xl space-y-3">
              <p className="font-sans text-xs sm:text-[13px] font-bold uppercase tracking-[0.1em] text-[#c81e1e]">
                Your next step
              </p>
              <h2 className="font-display text-3xl font-bold tracking-tight text-[#1b141c] sm:text-4xl">
                Good decisions start with the right context.
              </h2>
              <p className="text-base text-[#4c3f4e]">
                Bring your hiring journey into one place. Whether you&apos;re
                building a team or looking for your next role, choose the path
                that fits you.
              </p>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              <div className="surface-card rounded-3xl overflow-hidden grid sm:grid-cols-12">
                <div className="p-6 sm:col-span-7 flex flex-col justify-between gap-5">
                  <div className="space-y-2">
                    <h3 className="font-display text-2xl font-bold text-[#1b141c]">
                      Build your team.
                    </h3>
                    <p className="text-sm text-[#4c3f4e]">
                      Publish a role, see applications clearly, and move
                      candidates through your hiring process.
                    </p>
                  </div>
                  <Link to="/signup?role=company">
                    <GradientButton variant="primary" size="md">
                      Start hiring
                    </GradientButton>
                  </Link>
                </div>
                <img
                  src={recruiterInsightsVisualImg}
                  alt="Build your team visual"
                  className="h-48 w-full object-cover sm:col-span-5 sm:h-full"
                />
              </div>

              <div className="surface-card rounded-3xl overflow-hidden grid sm:grid-cols-12">
                <div className="p-6 sm:col-span-7 flex flex-col justify-between gap-5">
                  <div className="space-y-2">
                    <h3 className="font-display text-2xl font-bold text-[#1b141c]">
                      Find your next opportunity.
                    </h3>
                    <p className="text-sm text-[#4c3f4e]">
                      Create a profile, explore relevant jobs, and stay informed
                      as your applications progress.
                    </p>
                  </div>
                  <Link to="/signup?role=candidate">
                    <GradientButton variant="secondary" size="md">
                      Find a job
                    </GradientButton>
                  </Link>
                </div>
                <img
                  src={candidateVoiceStudioImg}
                  alt="Find your next opportunity visual"
                  className="h-48 w-full object-cover sm:col-span-5 sm:h-full"
                />
              </div>
            </div>
          </SectionContainer>
        </div>
      </main>
      <Footer />
    </div>
  );
}

export default HowItWorksPage;
