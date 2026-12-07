import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { Footer } from '../components/layout/Footer';
import { Navbar } from '../components/layout/Navbar';
import { GradientButton, SectionContainer } from '../components/layout/BrandPrimitives';
import { ArchitectureFaqSection } from '../components/marketing/ArchitectureFaqSection';
import { HeroSection } from '../components/marketing/HeroSection';
import { IntelligenceStepsSection } from '../components/marketing/IntelligenceStepsSection';
import { PlatformOverviewSection } from '../components/marketing/PlatformOverviewSection';
import { TwoPerspectivesSection } from '../components/marketing/TwoPerspectivesSection';
import { WorkspacePreviewSection } from '../components/marketing/WorkspacePreviewSection';

export function MarketingPage() {
  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar />
      <main className="flex-1">
        <div className="band-white">
          <HeroSection />
        </div>
        <div className="band-mist">
          <PlatformOverviewSection />
        </div>
        <div className="band-white">
          <WorkspacePreviewSection />
        </div>
        <div className="band-mist">
          <TwoPerspectivesSection />
        </div>
        <div className="band-white">
          <IntelligenceStepsSection />
        </div>
        <div className="band-mist border-b-0">
          <ArchitectureFaqSection />
        </div>

        {/* Bottom CTA Banner */}
        <div className="bg-white border-t border-[#bb8dc1]/25">
          <SectionContainer className="py-16 sm:py-20">
            <div className="rounded-3xl border border-[#bb8dc1]/35 bg-gradient-to-br from-[#ffffff] via-[#f8f5f8] to-[#ece5eb]/70 p-8 sm:p-12 shadow-[0_20px_48px_-28px_rgba(27,20,28,0.18)] flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-2">
                <p className="text-sm font-medium text-[#68586a]">
                  Your next move
                </p>
                <h2 className="font-display text-3xl font-bold tracking-tight text-[#1b141c] sm:text-5xl">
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

export default MarketingPage;
