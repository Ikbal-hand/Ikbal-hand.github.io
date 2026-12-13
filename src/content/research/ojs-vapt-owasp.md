---
title: Vulnerability Assessment & Penetration Testing (VAPT) on OJS Subdomain
subtitle: Grey-box security audit of journal.sttcipasung.ac.id using the OWASP Web Security Testing Guide (WSTG) v4.2 framework.
coAuthors: Muhamad Ikbal Handini & Reza Febriana
targetSystem: journal.sttcipasung.ac.id (Open Journal Systems 3.3.0-10)
methodology: OWASP WSTG v4.2 · CVSS v3.1 · Docker Replica + Non-Destructive Prod Validation
date: "2026"
featured: true
order: 1
stats:
  - value: 8 Scenarios
    label: Tested under OWASP WSTG v4.2
  - value: 6 Validated
    label: Actionable vulnerabilities
  - value: 2 Secure
    label: Controls verified resilient
  - value: 1-Line Fix
    label: Core output-encoding patch
tags:
  - OWASP WSTG v4.2
  - CVSS v3.1
  - Stored XSS
  - Session Hijacking
  - Docker Replica
  - Server Hardening
---

## Executive Summary

Academic journal portals manage sensitive reviewer feedback, unpublished manuscripts, and editorial credentials. This final thesis research evaluated the security posture of `journal.sttcipasung.ac.id` (powered by **Open Journal Systems 3.3.0-10**) through a disciplined grey-box VAPT methodology.

## Testing Architecture

1. **Dockerized Replica First**: Built a faithful local replica of the OJS 3.3.0-10 application stack and database in Docker to iterate on payloads safely.
2. **Non-Destructive Production Confirmation**: Validated confirmed weaknesses on the live subdomain using benign proof-of-concept markers without altering editorial records or disrupting availability.
3. **Standardized Risk Scoring**: Assigned **CVSS v3.1** base scores to prioritize remediation effort by real-world impact.

## Critical Attack Chain Uncovered

Across **8 structured test scenarios**, **6 vulnerabilities** were validated while **2 areas** passed verification:

- **Stored XSS -> Session Hijacking -> Full Editorial Takeover**: Identified an unencoded user-controlled input rendered inside the editorial context (Stored XSS). Because the session cookie lacked the `HttpOnly` attribute, an attacker could exfiltrate active editorial session tokens via JavaScript and hijack full journal administration privileges.

## Remediation & Hardening Plan

- **Output Encoding**: Provided a targeted **one-line output-encoding fix** at the vulnerable template/rendering boundary to neutralize script injection.
- **Session Cookie Hardening**: Enforced `HttpOnly`, `Secure`, and `SameSite` cookie flags.
- **Server Hardening**: Recommended security response headers (`Content-Security-Policy`, `X-Frame-Options`, `X-Content-Type-Options`) at the Nginx/web-server layer.
