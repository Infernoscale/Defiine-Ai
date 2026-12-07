import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, HelpCircle, MessageCircle } from 'lucide-react';
import { GradientButton, SectionContainer } from '../layout/BrandPrimitives';

const FAQS = [
  {
    q: 'Who is Define.ai for?',
    a: 'Define.ai is for hiring teams managing recruitment and job seekers looking for their next opportunity.',
  },
  {
    q: 'What can hiring teams manage?',
    a: 'Create job listings, review applications, maintain shortlists, and organize interviews in a connected workspace.',
  },
  {
    q: 'How does AI fit into hiring?',
    a: 'AI-assisted tools help organize application information and interview evaluations. Hiring decisions remain with people.',
  },
  {
    q: 'How do job seekers follow their applications?',
    a: 'Candidates can browse jobs, apply, and follow the status of their applications in their workspace.',
  },
  {
    q: 'How are interviews organized?',
    a: 'Hiring teams manage interview invitations and review completed interviews, while candidates can access their available interviews.',
  },
  {
    q: 'How can I get help?',
    a: 'Use the contact page to send questions about the platform or your recruitment experience.',
  },
];

export function ArchitectureFaqSection() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <SectionContainer id="architecture" className="py-16 sm:py-24">
      <div className="grid gap-10 lg:grid-cols-12">
        <div className="lg:col-span-5 space-y-6">
          <div className="space-y-3">
            <h2 className="font-display text-3xl font-bold tracking-tight text-[#1b141c] sm:text-4xl">
              Before you get started.
            </h2>
            <p className="text-base leading-relaxed text-[#4c3f4e]">
              Everything you need to know about using Define.ai, whether
              you&apos;re hiring or applying.
            </p>
          </div>

          <div className="rounded-3xl border border-[#bb8dc1]/35 bg-[#1b141c] p-6 text-white space-y-4 shadow-lg">
            <div className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-white/10 text-[#eb7b5c]">
              <HelpCircle className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <h3 className="font-display text-xl font-bold text-white">
                Still have a question?
              </h3>
              <p className="mt-1 text-sm text-white/75">
                We&apos;re here to help.
              </p>
            </div>
            <div>
              <Link to="/contact">
                <GradientButton variant="primary" size="sm">
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  Get in touch
                </GradientButton>
              </Link>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 space-y-3">
          {FAQS.map((item, idx) => {
            const isOpen = openIdx === idx;
            return (
              <div
                key={item.q}
                className="surface-card overflow-hidden rounded-2xl transition-colors"
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenIdx(isOpen ? null : idx)}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left cursor-pointer"
                >
                  <span className="font-display text-base font-bold text-[#1b141c]">
                    {item.q}
                  </span>
                  <ChevronDown
                    className={`h-5 w-5 shrink-0 text-[#4c3f4e] transition-transform duration-200 ${
                      isOpen ? 'rotate-180 text-[#c81e1e]' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      className="overflow-hidden"
                    >
                      <div className="border-t border-[#ece5eb] px-5 py-4 text-sm leading-relaxed text-[#4c3f4e]">
                        {item.a}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>
    </SectionContainer>
  );
}
