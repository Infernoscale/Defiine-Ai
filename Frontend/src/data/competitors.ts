import type { CompetitorProfile } from '../types/domain';

export const DEFINE_AI_PROFILE: CompetitorProfile = {
  id: 'define-ai',
  name: 'Define.ai',
  category: 'Voice & Video AI',
  tagline: 'Bidirectional AI Voice + Candidate TTS Hiring Studio',
  interactionMode: 'AI Voice Interviewer + Candidate TTS / Mic Hybrid',
  candidateTtsSupport: 'Native',
  adaptiveFollowUps: true,
  explainableRubricOnly: true,
  pricingModel: 'Transparent SaaS + Go-Ready Scale',
  pricingSummary: 'Predictable per-seat & volume tiers (designed for Go microservices unit economics)',
  targetSegment: 'Engineering, Product & High-Growth Enterprise Teams',
  keyStrength:
    'Inclusive Type-to-Speech (TTS) & live mic hybrid with rubric-locked semantic scoring and zero facial bias',
  keyGapVsDefine:
    'Benchmark platform: combines spoken conversational rigor with universal TTS accessibility & XAI compliance',
  sourceUrl: '/interview',
};

export const COMPETITORS: CompetitorProfile[] = [
  {
    id: 'hirevue',
    name: 'HireVue',
    category: 'Enterprise Compliance',
    tagline: 'Legacy enterprise video, voice, and game-based assessment suite',
    interactionMode: 'Structured Video, Voice AI, Text & Game Assessments',
    candidateTtsSupport: 'None',
    adaptiveFollowUps: false,
    explainableRubricOnly: true,
    pricingModel: 'Quote-only Enterprise Annual',
    pricingSummary: '~$35,000–$145,000+/yr (~$50k avg) + $15k–$40k implementation',
    targetSegment: 'Global Enterprises (2,500+ employees)',
    keyStrength:
      'Deep Workday/Oracle/SAP integrations and DCI Consulting Group NYC LL 144 bias audits on static models (G2 ~4.1/5)',
    keyGapVsDefine:
      'Opaque $35k–$145k+ annual pricing, multi-month setup fees, rigid prompt UX, and no Candidate TTS response studio',
    sourceUrl: 'https://www.hirevue.com/',
  },
  {
    id: 'paradox',
    name: 'Paradox (Olivia)',
    category: 'Chat & High-Volume',
    tagline: 'Workday-acquired conversational SMS & chat assistant for frontline hiring',
    interactionMode: 'SMS, WhatsApp, Web Chat & Scheduling (100+ languages)',
    candidateTtsSupport: 'None',
    adaptiveFollowUps: false,
    explainableRubricOnly: true,
    pricingModel: 'Quote-only Enterprise Annual',
    pricingSummary: '~$1,000/mo entry to $30,000–$95,000+/yr + $5k–$35k setup',
    targetSegment: 'High-Volume Retail, Hospitality, Logistics & Healthcare',
    keyStrength:
      'Acquired by Workday (Oct 2025); unmatched 100+ language SMS/WhatsApp scheduling speed (G2 ~4.5–4.7/5)',
    keyGapVsDefine:
      'Built for shift qualification and scheduling rather than spoken competency interviews or adaptive technical probing',
    sourceUrl: 'https://www.paradox.ai/',
  },
  {
    id: 'karat',
    name: 'Karat',
    category: 'Technical Vetting',
    tagline: 'Live 60-minute human Interview Engineers paired with structured rubrics',
    interactionMode: 'Live Human Interview Engineers (IVEs) + AI Code Rubrics',
    candidateTtsSupport: 'None',
    adaptiveFollowUps: true,
    explainableRubricOnly: true,
    pricingModel: 'Per-Interview Enterprise Contract',
    pricingSummary: 'Quote-only per completed technical interview (volume commitments)',
    targetSegment: 'Mid-Market & Enterprise Engineering Organizations',
    keyStrength:
      'Reclaims internal senior engineering hours with 24/7 live coding & AI-code-validation rubrics',
    keyGapVsDefine:
      'High per-interview unit cost, strictly scoped to software engineering, and lacks automated TTS accessibility',
    sourceUrl: 'https://karat.com/',
  },
  {
    id: 'ribbon',
    name: 'Ribbon.ai',
    category: 'Voice & Video AI',
    tagline: 'Self-serve voice & video AI screeners with published SaaS tiers',
    interactionMode: 'Automated Voice & Video AI Interviews (10+ languages)',
    candidateTtsSupport: 'None',
    adaptiveFollowUps: true,
    explainableRubricOnly: true,
    pricingModel: 'Published Tiered SaaS',
    pricingSummary: 'Growth $499/mo (100) · Business $999/mo (400–500) · Scale $1,999/mo (1,000) annual',
    targetSegment: 'SMBs, Mid-Market & Staffing Agencies',
    keyStrength:
      'Transparent $499/$999/$1,999 annual tiers, live captions, adaptive follow-ups, and 45+ ATS connectors',
    keyGapVsDefine:
      'Requires spoken mic/camera responses without Candidate Type-to-Speech synthesis and has a lighter compliance dossier',
    sourceUrl: 'https://www.ribbon.ai/',
  },
  {
    id: 'heymilo',
    name: 'HeyMilo AI',
    category: 'Voice & Video AI',
    tagline: 'Omnichannel voice, video & SMS screening with monthly Warden AI audits',
    interactionMode: 'Voice, Video & SMS AI Interviewer (20+ languages)',
    candidateTtsSupport: 'Limited',
    adaptiveFollowUps: true,
    explainableRubricOnly: true,
    pricingModel: 'Credit-Based SaaS Tiers',
    pricingSummary: 'Trial $0 · Starter $159/mo · Growth $599/mo · Scale $999/mo + Enterprise',
    targetSegment: 'High-Growth SMBs, BPOs & Franchise Networks',
    keyStrength:
      'Accessible $159–$999/mo credit tiers, 20+ languages, SOC 2 Type II, and monthly Warden AI third-party bias audits',
    keyGapVsDefine:
      'SMS fallback only (no native in-room Candidate TTS synthesizer), credit-consumption unpredictability, and occasional voice latency',
    sourceUrl: 'https://www.heymilo.ai/',
  },
  {
    id: 'micro1',
    name: 'micro1 (Zara)',
    category: 'Technical Vetting',
    tagline: '2025–2026 AI data & evaluation lab using Zara internally to vet experts',
    interactionMode: 'Internal Spoken AI Technical Vet (20–40 min coding screens)',
    candidateTtsSupport: 'None',
    adaptiveFollowUps: true,
    explainableRubricOnly: true,
    pricingModel: 'External HR SaaS Discontinued',
    pricingSummary: 'Legacy $89–$399/mo plans retired; custom AI data-lab contracts (Realm/Cortex)',
    targetSegment: 'Frontier AI Labs & Enterprise Agent Eval Teams',
    keyStrength:
      'Strong GPT-4o technical certification engine (Zara) now powering Realm RL environments and Cortex agent benchmarks',
    keyGapVsDefine:
      'Pivoted away from selling external HR hiring SaaS to employers; no candidate TTS mode',
    sourceUrl: 'https://www.micro1.ai/',
  },
  {
    id: 'sapia',
    name: 'Sapia.ai',
    category: 'Chat & High-Volume',
    tagline: 'CV-blind untimed text chat with MyInsights candidate feedback',
    interactionMode: 'Asynchronous CV-Blind Text Chat (5–7 open-ended prompts)',
    candidateTtsSupport: 'None',
    adaptiveFollowUps: false,
    explainableRubricOnly: true,
    pricingModel: 'Quote-only Enterprise Annual',
    pricingSummary: '~$25,000–$145,000+/yr (~$50–$150+/hire volume bands)',
    targetSegment: 'Enterprise Retail, Banking, Airlines & Contact Centers',
    keyStrength:
      'BLDS LLC third-party adverse impact audits, CV-blind linguistic scoring, and candidate-friendly MyInsights profiles',
    keyGapVsDefine:
      'Silent text-only chat lacks spoken AI conversational depth, adaptive follow-ups, and transparent SMB/mid-market pricing',
    sourceUrl: 'https://sapia.ai/',
  },
  {
    id: 'talview',
    name: 'Talview',
    category: 'Enterprise Compliance',
    tagline: 'Ivy AI Interviewer paired with Alvy biometric proctoring & deepfake defense',
    interactionMode: 'Ivy Conversational Video/Audio AI + Alvy Proctoring Agent',
    candidateTtsSupport: 'None',
    adaptiveFollowUps: true,
    explainableRubricOnly: false,
    pricingModel: 'Quote-only Volume-Band Annual',
    pricingSummary: '~$25,000+/yr starting (200 to 5,000+ candidates; Azure Marketplace eligible)',
    targetSegment: 'Certification Bodies, Universities & Regulated Enterprises',
    keyStrength:
      'Real-time deepfake detection, continuous face/voice re-authentication, and immutable proctoring audit logs',
    keyGapVsDefine:
      'Adversarial proctoring-first UX and continuous facial/biometric monitoring conflict with zero-facial-inference AI hiring norms',
    sourceUrl: 'https://www.talview.com/',
  },
];
