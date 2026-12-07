import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, ArrowUpRight, Play, Square, Volume2 } from 'lucide-react';
import {
  GradientButton,
  SectionContainer,
  WaveformVisualizer,
  heroInterviewStageImg,
} from '../layout/BrandPrimitives';
import { speakText, type SpeakHandle } from '../../utils/tts';

const HERO_VOICE_SAMPLE =
  'Welcome to Define.ai. Walk me through a system decision where you balanced latency, reliability, and team velocity.';

export function HeroSection() {
  const [isPlaying, setIsPlaying] = useState(false);
  const speakHandleRef = useRef<SpeakHandle | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      speakHandleRef.current?.cancel();
      speakHandleRef.current = null;
    };
  }, []);

  const handleTogglePlay = async () => {
    if (isPlaying) {
      speakHandleRef.current?.cancel();
      speakHandleRef.current = null;
      setIsPlaying(false);
      return;
    }

    speakHandleRef.current?.cancel();
    const handle = speakText(
      HERO_VOICE_SAMPLE,
      { voiceName: 'Aria (Warm Studio)', rate: 1.02 },
      {
        onStart: () => {
          if (mountedRef.current) setIsPlaying(true);
        },
        onComplete: () => {
          if (mountedRef.current) setIsPlaying(false);
        },
        onCancel: () => {
          if (mountedRef.current) setIsPlaying(false);
        },
      }
    );

    speakHandleRef.current = handle;
    const result = await handle.promise;
    if (result.cancelled || !mountedRef.current) return;
  };

  return (
    <div className="relative overflow-hidden lg:min-h-[calc(100vh-76px)] lg:flex lg:items-center pt-8 pb-14 sm:pt-10 sm:pb-16 lg:py-12">
      <div
        className="architectural-rails pointer-events-none absolute inset-0"
        aria-hidden="true"
      />
      <SectionContainer className="relative z-10">
        <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-14 xl:gap-20">
          {/* Left editorial column */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="min-w-0 lg:col-span-6 space-y-7"
          >
            <h1 className="font-display text-4xl font-bold tracking-[-0.035em] leading-[1.03] text-[#1b141c] sm:text-5xl lg:text-[3.75rem] xl:text-[4.25rem]">
              Better hiring.
              <br />
              Built around{' '}
              <span className="text-[#c81e1e] italic editorial-underline">
                people.
              </span>
            </h1>

            <p className="max-w-lg font-sans text-base leading-relaxed text-[#4c3f4e] sm:text-lg">
              Discover talent, understand every application and make informed
              decisions. A connected recruitment workspace, built for hiring
              teams and job seekers.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-1">
              <Link to="/signup?role=company">
                <GradientButton variant="primary" size="lg">
                  Start hiring
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </GradientButton>
              </Link>
              <Link to="/signup?role=candidate">
                <GradientButton variant="secondary" size="lg">
                  Find a job
                  <ArrowRight className="h-4 w-4 text-[#c81e1e]" aria-hidden="true" />
                </GradientButton>
              </Link>
            </div>
          </motion.div>

          {/* Right visual stage */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
            className="min-w-0 lg:col-span-6"
          >
            <div className="studio-plinth rounded-[32px] p-3 sm:p-4">
              <div className="relative overflow-hidden rounded-[24px] border border-[#bb8dc1]/35 bg-[#f7f3f7] shadow-[0_24px_56px_-24px_rgba(27,20,28,0.22)]">
                <img
                  src={heroInterviewStageImg}
                  alt="Define.ai glassmorphic acoustic interview stage"
                  className="aspect-[16/11] w-full object-cover"
                />

                {/* Single understated floating voice preview control */}
                <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => void handleTogglePlay()}
                    aria-pressed={isPlaying}
                    className="inline-flex items-center gap-2.5 rounded-full border border-[#bb8dc1]/45 bg-white/92 px-4 py-2 text-xs font-semibold text-[#1b141c] shadow-lg backdrop-blur-md hover:bg-white transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-[#c81e1e]"
                  >
                    {isPlaying ? (
                      <>
                        <Square className="h-3.5 w-3.5 fill-[#c81e1e] text-[#c81e1e]" aria-hidden="true" />
                        <span>Stop AI Voice</span>
                      </>
                    ) : (
                      <>
                        <Play className="h-3.5 w-3.5 fill-[#c81e1e] text-[#c81e1e]" aria-hidden="true" />
                        <span>Preview AI Voice</span>
                      </>
                    )}
                    <WaveformVisualizer
                      active={isPlaying}
                      variant="ai"
                      barCount={8}
                      className="h-4"
                    />
                  </button>

                  {isPlaying && (
                    <span
                      role="status"
                      aria-live="polite"
                      className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-[#1b141c]/90 px-3 py-1.5 text-[11px] font-medium text-white backdrop-blur-md"
                    >
                      <Volume2 className="h-3.5 w-3.5 text-[#eb7b5c]" aria-hidden="true" />
                      Speaking AI prompt...
                    </span>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </SectionContainer>
    </div>
  );
}
