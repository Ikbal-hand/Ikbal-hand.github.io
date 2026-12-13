---
title: "Chaining Stored XSS & Missing HttpOnly: Lessons from Auditing OJS"
excerpt: Why a single unencoded field combined with a missing cookie flag can escalate into full editorial takeover—and how a one-line fix stops the chain.
publishedDate: 2026-05-20
category: Cybersecurity
readingTime: 4 min read
draft: false
tags:
  - OWASP WSTG
  - XSS
  - VAPT
  - AppSec
---

## Security Bugs Rarely Act Alone

During our grey-box VAPT assessment of `journal.sttcipasung.ac.id` (OJS 3.3.0-10) under **OWASP WSTG v4.2**, one of the clearest takeaways was how low-friction misconfigurations compound high-severity application bugs.

## Anatomy of the Takeover Chain

- **Step 1 — Stored XSS**: A persistent input field lacked proper output encoding when rendered in the editorial view.
- **Step 2 — Missing `HttpOnly` Flag**: Because the session cookie was readable from `document.cookie`, injected JavaScript could capture an editor's active session token.
- **Result**: Full editorial account takeover without needing the victim's password.

## Defense in Depth

Fixing the root cause only required a **one-line output-encoding patch**, but true resilience comes from layering defenses: enforce `HttpOnly` + `Secure` + `SameSite` on session cookies, add a strict `Content-Security-Policy`, and validate exploits safely in a **Docker replica** before touching production.
