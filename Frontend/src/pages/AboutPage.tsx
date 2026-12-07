import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { Footer } from '../components/layout/Footer';
import { Navbar } from '../components/layout/Navbar';
import {
  GradientButton,
  SectionContainer,
  aiInterviewerOrbImg,
  hiringWorkspaceNetworkImg,
  resumeIntelligenceImg,
} from '../components/layout/BrandPrimitives';

const APPROACH_PILLARS = [
  {
    title: 'People first',
    description:
      'Give hiring teams and candidates a clearer, more organized experience.',
  },
  {
    title: 'Better context',
    description:
      'Keep applications, skills, and interview information together rather than treating them as isolated signals.',
  },
  {
    title: 'Human judgment',
    description:
      'AI assists the recruitment process; people remain responsible for decisions.',
  },
];

const PLATFORM_CARDS = [
  {
    title: 'Job management',
    description:
      'Create vacancies, organize roles by department, and manage draft, open and closed listings.',
    image: hiringWorkspaceNetworkImg,
  },
  {
    title: 'Resume screening',
    description:
      'Review resume match scores, relevant experience, skills and gaps alongside the original application.',
    image: resumeIntelligenceImg,
  },
  {
    title: 'Candidate tracking',
    description:
      'Keep applications and shortlists organized in a single hiring workspace.',
    image: hiringWorkspaceNetworkImg,
  },
  {
    title: 'Interview management',
    description:
      'Manage interview invitations, review completed interviews and keep track of candidate progress.',
    image: aiInterviewerOrbImg,
  },
  {
    title: 'Structured AI interviews',
    description:
      'Give candidates a structured conversation and review the resulting transcript and evaluation.',
    image: aiInterviewerOrbImg,
  },
  {
    title: 'Recruitment reporting',
    description:
      'Understand applications, interviews and skill demand with straightforward visualization.',
    image: resumeIntelligenceImg,
  },
];

export function AboutPage() {
  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar />
      <main className="flex-1">
        <div className="band-white">
          <SectionContainer className="py-16 sm:py-24">
            <div className="max-w-3xl space-y-5">
              <p className="font-sans text-xs sm:text-[13px] font-bold uppercase tracking-[0.1em] text-[#c81e1e]">
                About us
              </p>
              <h1 className="font-display text-4xl font-bold tracking-tight text-[#1b141c] sm:text-5xl lg:text-6xl">
                Better connections. Better hiring.
              </h1>
              <p className="text-lg leading-relaxed text-[#4c3f4e]">
                Define.ai is a recruitment workspace built around a simple idea:
                give people the right context to make informed decisions.
              </p>
              <div className="pt-2">
                <a href="#platform">
                  <GradientButton variant="primary" size="lg">
                    Explore the platform
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </GradientButton>
                </a>
              </div>
            </div>
          </SectionContainer>
        </div>

        <div className="band-mist">
          <SectionContainer className="py-16 sm:py-24 space-y-10">
            <div className="space-y-2">
              <p className="font-sans text-xs sm:text-[13px] font-bold uppercase tracking-[0.1em] text-[#c81e1e]">
                Our Approach
              </p>
              <h2 className="font-display text-3xl font-bold tracking-tight text-[#1b141c] sm:text-4xl">
                Intelligence with purpose.
              </h2>
            </div>

            <div className="grid gap-6 md:grid-cols-3">
              {APPROACH_PILLARS.map((item) => (
                <div
                  key={item.title}
                  className="surface-card rounded-3xl p-6 sm:p-7 space-y-3"
                >
                  <h3 className="font-display text-xl font-bold text-[#1b141c]">
                    {item.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-[#4c3f4e]">
                    {item.description}
                  </p>
                </div>
              ))}
            </div>
          </SectionContainer>
        </div>

        <div id="platform" className="band-white">
          <SectionContainer className="py-16 sm:py-24 space-y-12">
            <div className="max-w-2xl space-y-3">
              <p className="font-sans text-xs sm:text-[13px] font-bold uppercase tracking-[0.1em] text-[#c81e1e]">
                What We Do / The Platform
              </p>
              <h2 className="font-display text-3xl font-bold tracking-tight text-[#1b141c] sm:text-4xl">
                One connected recruitment process.
              </h2>
              <p className="text-base text-[#4c3f4e]">
                A practical workspace for hiring teams and job seekers — from a
                first application through interviews and reporting.
              </p>
            </div>

            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {PLATFORM_CARDS.map((card) => (
                <div
                  key={card.title}
                  className="surface-card overflow-hidden rounded-3xl flex flex-col"
                >
                  <img
                    src={card.image}
                    alt={card.title}
                    className="h-44 w-full object-cover border-b border-[#ece5eb]"
                  />
                  <div className="flex flex-1 flex-col justify-between p-6 space-y-4">
                    <div className="space-y-2">
                      <h3 className="font-display text-xl font-bold text-[#1b141c]">
                        {card.title}
                      </h3>
                      <p className="text-sm leading-relaxed text-[#4c3f4e]">
                        {card.description}
                      </p>
                    </div>
                    <Link
                      to="/how-it-works"
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#c81e1e] hover:text-[#1b141c] transition-colors"
                    >
                      Learn more
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </SectionContainer>
        </div>

        <div className="band-mist">
          <SectionContainer className="py-16 sm:py-20 text-center space-y-5">
            <h2 className="font-display text-3xl font-bold text-[#1b141c] sm:text-4xl">
              Make your next move.
            </h2>
            <p className="mx-auto max-w-xl text-base text-[#4c3f4e]">
              Find the right people. Find the right opportunity. Take the next
              step with clarity.
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <Link to="/signup?role=company">
                <GradientButton variant="primary" size="lg">
                  Start hiring
                </GradientButton>
              </Link>
              <Link to="/signup?role=candidate">
                <GradientButton variant="secondary" size="lg">
                  Find a job
                </GradientButton>
              </Link>
            </div>
          </SectionContainer>
        </div>

        <div className="bg-white border-t border-[#bb8dc1]/25">
          <SectionContainer className="py-14">
            <div className="rounded-3xl border border-[#bb8dc1]/35 bg-gradient-to-br from-[#ffffff] via-[#f8f5f8] to-[#ece5eb]/70 p-8 sm:p-10 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-medium text-[#68586a]">
                  Your next move
                </p>
                <h2 className="font-display text-3xl font-bold text-[#1b141c] sm:text-4xl">
                  Make it count.
                </h2>
              </div>
              <Link to="/signup">
                <GradientButton variant="primary" size="lg">
                  Create your account
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </GradientButton>
              </Link>
            </div>
          </SectionContainer>
        </div>
      </main>
      <Footer />
    </div>
  );
}

export default AboutPage;
