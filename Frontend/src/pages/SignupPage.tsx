import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Briefcase, Eye, EyeOff, User as UserIcon } from 'lucide-react';
import { ApiError } from '../api/client';
import { AuthSplitLayout, getAuthShowcaseConfig } from '../components/auth/AuthSplitLayout';
import { OAuthButtons } from '../components/auth/OAuthButtons';
import { GradientButton } from '../components/layout/BrandPrimitives';
import { useAuth } from '../context/AuthContext';
import type { AuthUser, UserRole } from '../types/domain';

const pendingOAuthCallbacks = new Map<string, Promise<AuthUser>>();

export function SignupPage() {
  const { register, completeGoogleOAuth, completeGitHubOAuth } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialRole: UserRole =
    searchParams.get('role') === 'candidate' ? 'candidate' : 'recruiter';

  const [role, setRole] = useState<UserRole>(initialRole);
  const [name, setName] = useState('');
  const [company, setCompany] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const isCompany = role === 'recruiter';
  const showcase = getAuthShowcaseConfig(role);

  useEffect(() => {
    const oauthError = searchParams.get('error');
    const code = searchParams.get('code');
    const state = searchParams.get('state');

    let provider: 'google' | 'github' = 'google';
    try {
      if (window.sessionStorage.getItem('defineai_oauth_provider') === 'github') {
        provider = 'github';
      }
    } catch {
      // Ignore storage errors
    }

    if (oauthError) {
      try {
        window.sessionStorage.removeItem('defineai_oauth_provider');
      } catch {
        // Ignore
      }
      setError(`${provider === 'github' ? 'GitHub' : 'Google'} sign-in was cancelled or denied.`);
      setSearchParams({}, { replace: true });
      return;
    }

    if (!code || !state) {
      return;
    }
    const callbackKey = `${provider}:${code}:${state}`;
    let activePromise = pendingOAuthCallbacks.get(callbackKey);
    if (!activePromise) {
      activePromise =
        provider === 'github'
          ? completeGitHubOAuth(code, state)
          : completeGoogleOAuth(code, state);
      pendingOAuthCallbacks.set(callbackKey, activePromise);
    }

    let cancelled = false;
    setError(null);
    setSubmitting(true);

    activePromise
      .then((signedInUser) => {
        try {
          window.sessionStorage.removeItem('defineai_oauth_provider');
        } catch {
          // Ignore
        }
        if (cancelled) return;
        navigate(
          signedInUser.role === 'recruiter' ? '/company' : '/candidate',
          { replace: true }
        );
      })
      .catch((err) => {
        pendingOAuthCallbacks.delete(callbackKey);
        try {
          window.sessionStorage.removeItem('defineai_oauth_provider');
        } catch {
          // Ignore
        }
        if (cancelled) return;
        if (err instanceof ApiError) {
          setError(
            err.status === 0
              ? 'Go backend is not reachable on port 8080 right now.'
              : err.message
          );
        } else {
          setError(
            `Could not complete ${provider === 'github' ? 'GitHub' : 'Google'} sign-in. Please try again.`
          );
        }
        setSearchParams({}, { replace: true });
        setSubmitting(false);
      });

    return () => {
      cancelled = true;
    };
  }, [completeGitHubOAuth, completeGoogleOAuth, navigate, searchParams, setSearchParams]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError('Please enter your full name.');
      return;
    }
    const trimmedEmail = email.trim();
    if (!trimmedEmail.includes('@') || !trimmedEmail.includes('.')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }

    setSubmitting(true);
    try {
      const createdUser = await register({
        name: name.trim(),
        email: trimmedEmail,
        password,
        role,
        company: isCompany ? company.trim() : '',
      });
      navigate(createdUser.role === 'recruiter' ? '/company' : '/candidate');
    } catch (err) {
      if (err instanceof ApiError) {
        setError(
          err.status === 0
            ? 'Go backend is not reachable on port 8080 right now.'
            : err.message
        );
      } else {
        setError('Could not create account. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthSplitLayout {...showcase}>
      <div className="space-y-6">
        <div className="space-y-1.5">
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#1b141c]">
            {isCompany ? 'Create your team account' : 'Create your account'}
          </h1>
          <p className="text-sm text-[#4c3f4e]">
            {isCompany
              ? 'Set up your Company / HR workspace on Define.ai.'
              : 'Get started as a candidate on Define.ai in seconds.'}
          </p>
        </div>

        {/* Clean 2-tab pill role selector */}
        <div
          role="radiogroup"
          aria-label="Account type"
          className="grid grid-cols-2 rounded-full border border-[#bb8dc1]/35 bg-[#f7f3f7] p-1"
        >
          <button
            type="button"
            role="radio"
            aria-checked={isCompany}
            onClick={() => setRole('recruiter')}
            className={`inline-flex items-center justify-center gap-2 rounded-full py-2.5 text-sm font-semibold transition-all cursor-pointer ${
              isCompany
                ? 'bg-white text-[#1b141c] shadow-xs'
                : 'text-[#4c3f4e] hover:text-[#1b141c]'
            }`}
          >
            <Briefcase className="h-4 w-4 text-[#c81e1e]" aria-hidden="true" />
            Company / HR
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={!isCompany}
            onClick={() => setRole('candidate')}
            className={`inline-flex items-center justify-center gap-2 rounded-full py-2.5 text-sm font-semibold transition-all cursor-pointer ${
              !isCompany
                ? 'bg-white text-[#1b141c] shadow-xs'
                : 'text-[#4c3f4e] hover:text-[#1b141c]'
            }`}
          >
            <UserIcon className="h-4 w-4 text-[#bb8dc1]" aria-hidden="true" />
            Candidate
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {isCompany ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="signup-name"
                  className="block text-sm font-medium text-[#1b141c] mb-1.5"
                >
                  Full name
                </label>
                <input
                  id="signup-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Maya Sterling"
                  required
                  className="w-full rounded-full border border-[#bb8dc1]/45 bg-[#f7f3f7] px-4 py-3 text-sm text-[#1b141c] placeholder:text-[#68586a]/70 focus:border-[#c81e1e] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="signup-company"
                  className="block text-sm font-medium text-[#1b141c] mb-1.5"
                >
                  Company name
                </label>
                <input
                  id="signup-company"
                  type="text"
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  placeholder="Acme Labs"
                  className="w-full rounded-full border border-[#bb8dc1]/45 bg-[#f7f3f7] px-4 py-3 text-sm text-[#1b141c] placeholder:text-[#68586a]/70 focus:border-[#c81e1e] focus:bg-white focus:outline-none"
                />
              </div>
            </div>
          ) : (
            <div>
              <label
                htmlFor="signup-name"
                className="block text-sm font-medium text-[#1b141c] mb-1.5"
              >
                Full name
              </label>
              <input
                id="signup-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Alex Rivera"
                required
                className="w-full rounded-full border border-[#bb8dc1]/45 bg-[#f7f3f7] px-4 py-3 text-sm text-[#1b141c] placeholder:text-[#68586a]/70 focus:border-[#c81e1e] focus:bg-white focus:outline-none"
              />
            </div>
          )}

          <div>
            <label
              htmlFor="signup-email"
              className="block text-sm font-medium text-[#1b141c] mb-1.5"
            >
              {isCompany ? 'Work email' : 'Email'}
            </label>
            <input
              id="signup-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={isCompany ? 'hr@company.com' : 'you@example.com'}
              required
              className="w-full rounded-full border border-[#bb8dc1]/45 bg-[#f7f3f7] px-4 py-3 text-sm text-[#1b141c] placeholder:text-[#68586a]/70 focus:border-[#c81e1e] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="signup-password"
              className="block text-sm font-medium text-[#1b141c] mb-1.5"
            >
              Password
            </label>
            <div className="relative">
              <input
                id="signup-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 8 characters"
                minLength={8}
                required
                className="w-full rounded-full border border-[#bb8dc1]/45 bg-[#f7f3f7] pl-4 pr-11 py-3 text-sm text-[#1b141c] placeholder:text-[#68586a]/70 focus:border-[#c81e1e] focus:bg-white focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#68586a] hover:text-[#1b141c] cursor-pointer"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-2xl border border-[#c81e1e]/35 bg-[#c81e1e]/8 px-4 py-2.5 text-xs font-medium text-[#c81e1e]"
            >
              {error}
            </div>
          )}

          <GradientButton
            type="submit"
            variant="primary"
            size="lg"
            disabled={submitting}
            className="w-full"
          >
            {submitting ? 'Creating account...' : 'Create account'}
          </GradientButton>
        </form>

        <OAuthButtons
          role={role}
          onSuccess={(u) =>
            navigate(u.role === 'recruiter' ? '/company' : '/candidate')
          }
          onError={(msg) => setError(msg || null)}
        />

        <p className="text-center text-sm text-[#4c3f4e]">
          Already have an account?{' '}
          <Link
            to="/login"
            className="font-semibold text-[#c81e1e] hover:underline"
          >
            Sign in
          </Link>
        </p>
      </div>
    </AuthSplitLayout>
  );
}

export default SignupPage;
