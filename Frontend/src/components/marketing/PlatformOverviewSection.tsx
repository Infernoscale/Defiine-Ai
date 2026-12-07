import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import {
  SectionContainer,
  aiInterviewerOrbImg,
  hiringWorkspaceNetworkImg,
  resumeIntelligenceImg,
} from '../layout/BrandPrimitives';

const PLATFORM_PILLARS = [
  {
    title: 'Resume intelligence',
    description:
      'Review candidate skills, experience and AI-assisted analysis alongside the original application.',
    image: resumeIntelligenceImg,
    alt: 'Define.ai Resume intelligence frosted glass cards visual',
    to: '/about#platform',
  },
  {
    title: 'Structured interviews',
    description:
      'Coordinate interviews and review transcripts and evaluations in an organized workflow.',
    image: aiInterviewerOrbImg,
    alt: 'Define.ai Structured AI voice interviewer orb visual',
    to: '/about#platform',
  },
  {
    title: 'Hiring workspace',
    description:
      'Create openings, track applicants and keep each step of recruitment visible.',
    image: hiringWorkspaceNetworkImg,
    alt: 'Define.ai Connected hiring workspace visual',
    to: '/about#platform',
  },
];

export function PlatformOverviewSection() {
  return (
    <SectionContainer id="how-it-works" className="py-16 sm:py-24">
      <div className="grid gap-6 lg:grid-cols-12 lg:items-end">
        <div className="lg:col-span-7 space-y-2.5">
          <p className="text-sm font-medium text-[#68586a]">
            The platform
          </p>
          <h2 className="font-display text-3xl font-bold tracking-tight text-[#1b141c] sm:text-4xl lg:text-[2.75rem]">
            A better process, by design.
          </h2>
        </div>
        <div className="lg:col-span-5">
          <p className="text-base leading-relaxed text-[#4c3f4e]">
            Technology should make information easier to understand. Keep the
            people and context at the center of your hiring decisions.
          </p>
        </div>
      </div>

      <div className="mt-12 grid gap-6 md:grid-cols-3">
        {PLATFORM_PILLARS.map((item, idx) => (
          <motion.article
            key={item.title}
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.35, delay: idx * 0.08 }}
            className="surface-card group flex flex-col overflow-hidden rounded-3xl transition-all duration-200 hover:-translate-y-1 hover:border-[#bb8dc1]"
          >
            <div className="relative overflow-hidden bg-[#f7f3f7] border-b border-[#ece5eb]">
              <img
                src={item.image}
                alt={item.alt}
                className="h-56 w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
              />
            </div>

            <div className="flex flex-1 flex-col justify-between p-6 sm:p-7 space-y-5">
              <div className="space-y-2.5">
                <h3 className="font-display text-xl font-bold text-[#1b141c]">
                  {item.title}
                </h3>
                <p className="text-sm leading-relaxed text-[#4c3f4e]">
                  {item.description}
                </p>
              </div>

              <div>
                <Link
                  to={item.to}
                  aria-label={`Learn more about ${item.title}`}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#c81e1e] hover:text-[#1b141c] transition-colors"
                >
                  Learn more
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </motion.article>
        ))}
      </div>
    </SectionContainer>
  );
}
