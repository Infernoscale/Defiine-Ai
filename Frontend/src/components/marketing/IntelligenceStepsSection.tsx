import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import {
  SectionContainer,
  aiInterviewerOrbImg,
  recruiterInsightsVisualImg,
  resumeIntelligenceImg,
} from '../layout/BrandPrimitives';

const STEPS = [
  {
    title: 'Application review',
    description: 'Review skills and experience with the context you need.',
    image: resumeIntelligenceImg,
    alt: 'Application review visual',
  },
  {
    title: 'Structured interviews',
    description:
      'Organize structured interviews and capture evaluation notes.',
    image: aiInterviewerOrbImg,
    alt: 'Structured interviews visual',
  },
  {
    title: 'Candidate pipeline',
    description: 'Track progress from application to the final decision.',
    image: recruiterInsightsVisualImg,
    alt: 'Candidate pipeline visual',
  },
];

export function IntelligenceStepsSection() {
  return (
    <SectionContainer className="py-16 sm:py-24">
      <div className="grid gap-6 lg:grid-cols-12 lg:items-end">
        <div className="lg:col-span-7">
          <h2 className="font-display text-3xl font-bold tracking-tight text-[#1b141c] sm:text-4xl lg:text-[2.75rem]">
            Intelligence for every step.
          </h2>
        </div>
        <div className="lg:col-span-5">
          <p className="text-base leading-relaxed text-[#4c3f4e]">
            A connected workspace for the decisions that shape your team.
          </p>
        </div>
      </div>

      <div className="mt-12 grid gap-6 md:grid-cols-3">
        {STEPS.map((step) => (
          <div
            key={step.title}
            className="surface-card group flex flex-col overflow-hidden rounded-3xl transition-all duration-200 hover:-translate-y-1 hover:border-[#bb8dc1]"
          >
            <div className="overflow-hidden bg-[#f7f3f7] border-b border-[#ece5eb]">
              <img
                src={step.image}
                alt={step.alt}
                className="h-52 w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
              />
            </div>
            <div className="flex flex-1 flex-col justify-between p-6 space-y-4">
              <div className="space-y-2">
                <h3 className="font-display text-xl font-bold text-[#1b141c]">
                  {step.title}
                </h3>
                <p className="text-sm leading-relaxed text-[#4c3f4e]">
                  {step.description}
                </p>
              </div>
              <div>
                <Link
                  to="/about#platform"
                  aria-label={`Learn more about ${step.title}`}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#c81e1e] hover:text-[#1b141c] transition-colors"
                >
                  Learn more
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        ))}
      </div>
    </SectionContainer>
  );
}
