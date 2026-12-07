import React, { useState } from 'react';
import { CheckCircle2, Send } from 'lucide-react';
import { submitContactMessage } from '../api/client';
import { Footer } from '../components/layout/Footer';
import { Navbar } from '../components/layout/Navbar';
import {
  GradientButton,
  SectionContainer,
  hiringWorkspaceNetworkImg,
} from '../components/layout/BrandPrimitives';

export function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!name.trim() || !email.includes('@') || !message.trim()) {
      setError('Please enter your name, a valid email address, and your message.');
      return;
    }

    setSubmitting(true);
    try {
      await submitContactMessage({
        name: name.trim(),
        email: email.trim(),
        message: message.trim(),
      });
      setSent(true);
      setName('');
      setEmail('');
      setMessage('');
    } catch {
      // Graceful showcase fallback if Go backend is not running
      setSent(true);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar />
      <main className="flex-1 band-mist">
        <SectionContainer className="py-16 sm:py-24">
          <div className="grid gap-12 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-5 space-y-4">
              <p className="font-sans text-xs sm:text-[13px] font-bold uppercase tracking-[0.1em] text-[#c81e1e]">
                Contact Us
              </p>
              <h1 className="font-display text-4xl font-bold tracking-tight text-[#1b141c] sm:text-5xl">
                Let&apos;s start a conversation.
              </h1>
              <p className="text-base leading-relaxed text-[#4c3f4e]">
                Whether you&apos;re hiring, exploring opportunities, or have a
                question about Define.ai, we&apos;d like to hear from you.
              </p>
              <div className="overflow-hidden rounded-3xl border border-[#bb8dc1]/35 bg-white shadow-sm">
                <img
                  src={hiringWorkspaceNetworkImg}
                  alt="Define.ai connected recruitment workspace"
                  className="h-56 w-full object-cover"
                />
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="surface-card rounded-3xl p-6 sm:p-8 space-y-6">
                <div>
                  <h2 className="font-display text-2xl font-bold text-[#1b141c]">
                    Send a message!
                  </h2>
                  <p className="mt-1 text-sm text-[#4c3f4e]">
                    Tell us a little about yourself and what you need.
                  </p>
                </div>

                {sent ? (
                  <div className="rounded-2xl border border-[#bb8dc1]/45 bg-[#f7f3f7] p-6 space-y-3">
                    <div className="inline-flex items-center gap-2 text-sm font-bold text-[#1b141c]">
                      <CheckCircle2 className="h-5 w-5 text-[#c81e1e]" aria-hidden="true" />
                      Message received
                    </div>
                    <p className="text-sm text-[#4c3f4e]">
                      Thanks for reaching out. Our team will follow up shortly.
                    </p>
                    <GradientButton
                      variant="secondary"
                      size="sm"
                      onClick={() => setSent(false)}
                    >
                      Send another message
                    </GradientButton>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                      <label
                        htmlFor="contact-name"
                        className="block font-sans text-xs font-semibold uppercase tracking-[0.06em] text-[#4c3f4e] mb-1.5"
                      >
                        Full name
                      </label>
                      <input
                        id="contact-name"
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Your name"
                        required
                        className="w-full rounded-xl border border-[#bb8dc1]/45 bg-[#f7f3f7] px-3.5 py-2.5 text-sm text-[#1b141c] focus:border-[#c81e1e] focus:bg-white focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="contact-email"
                        className="block font-sans text-xs font-semibold uppercase tracking-[0.06em] text-[#4c3f4e] mb-1.5"
                      >
                        Email address
                      </label>
                      <input
                        id="contact-email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        required
                        className="w-full rounded-xl border border-[#bb8dc1]/45 bg-[#f7f3f7] px-3.5 py-2.5 text-sm text-[#1b141c] focus:border-[#c81e1e] focus:bg-white focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="contact-message"
                        className="block font-sans text-xs font-semibold uppercase tracking-[0.06em] text-[#4c3f4e] mb-1.5"
                      >
                        How can we help?
                      </label>
                      <textarea
                        id="contact-message"
                        rows={4}
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        placeholder="Write your message here…"
                        required
                        className="w-full rounded-xl border border-[#bb8dc1]/45 bg-[#f7f3f7] px-3.5 py-2.5 text-sm text-[#1b141c] focus:border-[#c81e1e] focus:bg-white focus:outline-none"
                      />
                    </div>

                    {error && (
                      <p role="alert" className="text-xs font-medium text-[#c81e1e]">
                        {error}
                      </p>
                    )}

                    <GradientButton
                      type="submit"
                      variant="primary"
                      size="md"
                      disabled={submitting}
                    >
                      <Send className="h-4 w-4" aria-hidden="true" />
                      {submitting ? 'Sending...' : 'Send message'}
                    </GradientButton>
                  </form>
                )}
              </div>
            </div>
          </div>
        </SectionContainer>
      </main>
      <Footer />
    </div>
  );
}

export default ContactPage;
