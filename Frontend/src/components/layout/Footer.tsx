import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { DefineLogo } from './BrandPrimitives';

export function Footer() {
  return (
    <footer className="mt-0 border-t border-[#bb8dc1]/30 bg-gradient-to-b from-[#ffffff] to-[#ece5eb] text-[#1b141c]">
      <div className="mx-auto w-full max-w-[1600px] px-5 py-14 sm:px-8 lg:px-12 xl:px-16">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="md:col-span-5 space-y-4">
            <Link
              to="/"
              className="inline-flex items-center rounded-full focus-visible:outline-2 focus-visible:outline-[#c81e1e]"
              aria-label="Define.ai Home"
            >
              <DefineLogo size="sm" />
            </Link>
            <p className="max-w-sm text-sm leading-relaxed text-[#4c3f4e]">
              A connected recruitment workspace for hiring teams and job
              seekers. Built around people, structured AI interviews, and
              clearer hiring decisions.
            </p>
          </div>

          <div className="md:col-span-3 space-y-3">
            <h3 className="font-sans text-xs font-bold uppercase tracking-[0.08em] text-[#68586a]">
              Platform
            </h3>
            <ul className="space-y-2.5 text-sm font-medium text-[#4c3f4e]">
              <li>
                <Link
                  to="/#how-it-works"
                  className="hover:text-[#c81e1e] transition-colors"
                >
                  Features
                </Link>
              </li>
              <li>
                <Link
                  to="/how-it-works"
                  className="hover:text-[#c81e1e] transition-colors"
                >
                  How it works
                </Link>
              </li>
              <li>
                <Link
                  to="/about"
                  className="hover:text-[#c81e1e] transition-colors"
                >
                  About us
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2 space-y-3">
            <h3 className="font-sans text-xs font-bold uppercase tracking-[0.08em] text-[#68586a]">
              Account
            </h3>
            <ul className="space-y-2.5 text-sm font-medium text-[#4c3f4e]">
              <li>
                <Link
                  to="/login"
                  className="hover:text-[#c81e1e] transition-colors"
                >
                  Login
                </Link>
              </li>
              <li>
                <Link
                  to="/signup"
                  className="hover:text-[#c81e1e] transition-colors"
                >
                  Get started
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2 space-y-3">
            <h3 className="font-sans text-xs font-bold uppercase tracking-[0.08em] text-[#68586a]">
              Contact
            </h3>
            <ul className="space-y-2.5 text-sm font-medium text-[#4c3f4e]">
              <li>
                <Link
                  to="/contact"
                  className="inline-flex items-center gap-1 font-semibold text-[#1b141c] hover:text-[#c81e1e] transition-colors"
                >
                  Get in touch
                  <ArrowUpRight className="h-3.5 w-3.5 text-[#c81e1e]" aria-hidden="true" />
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-[#bb8dc1]/25 pt-6 text-xs font-medium text-[#68586a] sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 Define.ai</p>
          <p>Recruitment management platform</p>
        </div>
      </div>
    </footer>
  );
}
