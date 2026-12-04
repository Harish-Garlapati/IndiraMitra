# SakhiSetu Security & Privacy Architecture

- **Password Hashing:** Argon2id (`memoryCost: 19456`, `timeCost: 2`, `parallelism: 1`).
- **Authentication:** Short-lived JWT access tokens (`15m`) + SHA-256 hashed refresh tokens (`7d`) stored in `refresh_tokens` with session family tracking (`familyId`). Refresh token reuse automatically revokes the entire session family and records a `CRITICAL` `SecurityEvent`.
- **Field-Level PII Encryption:** Synthetic member phones and bank account numbers are encrypted using AES-256-GCM (`PII_ENCRYPTION_KEY`) and exposed to UI/API consumers only in masked form (`XXXXXX4001`, `XXXXXXXX1001`).
- **Authorization:** Server-side `JwtAuthGuard`, `PermissionsGuard`, and `GeographyScopeService` filter every SHG, member, savings, loan, meeting, and report query to the caller's authorized geography/SHG scope.
- **HTTP Hardening:** `helmet()`, strict `CORS_ORIGINS`, `@nestjs/throttler` rate limiting, centralized exception handling without production stack traces, and `X-Request-Id` correlation headers.
- **DPDP Alignment & Prototype Boundaries:** Explicit consent tracking (`member_consents`), peer-member privacy filtering, no real Aadhaar/UIDAI integration, no real bank/UPI settlement, and no cached credentials in PWA offline storage.
