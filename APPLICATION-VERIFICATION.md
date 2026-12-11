# Define-Ai application handoff

## Ownership
Application frontend, Go APIs, storage integration, authentication, recruitment workflows and UI/UX are the scope of this development branch. AI/ATS internals, scoring, adaptive prompts, model connections, bot implementation, voice processing and recording/media service belong to the other team. Do not merge without owner approval.

## Automated checks
The development workflow runs Go tests, vet and compilation; frontend unit tests and production build; and a separate Playwright application smoke suite at desktop and mobile sizes. Browser fixtures use fresh temporary local storage and explicitly disable AWS and external OAuth. The new smoke suite is separate from legacy design-era E2E assertions; those are not asserted to pass.

## Required live acceptance checks
Before production or merge approval, run the application in a controlled environment with authorized test credentials and non-production DynamoDB/S3 resources. Confirm:
- registration, OTP/link verification, expiry, password reset and login persistence;
- Google/GitHub callbacks using registered URLs, GitHub connection from Settings, role and identity preservation;
- S3 image, photo, cover and resume upload, read, replacement and removal; access denial for unrelated users;
- applicant and recruiter workflow, scheduling and archived rounds; session pause/resume/termination; private data separation;
- application and scheduling email delivery and reminder behavior with the configured SMTP service;
- rendered desktop/mobile comparison against all approved design references.

The optional HR tile is a design preview, not remote video. Live participation remains disabled until the separate media service is supplied. Browser smoke tests do not certify live cloud, real email delivery, OAuth provider behavior or full visual parity.

Do not place secrets, live data files or credentials in the repository. Rotate any credentials previously exposed in conversation before using them. The reminder worker assumes a running single-writer backend. Use dedicated test accounts and resources, not the live database.
