---
title: Grey-Box VAPT on Open Journal Systems (OJS)
tagline: OWASP WSTG v4.2 security assessment of journal.sttcipasung.ac.id in a Docker replica, uncovering 6 vulnerabilities including a Stored XSS + missing HttpOnly session hijacking chain.
category: security
status: Research
featured: true
order: 5
period: 2025 – 2026
role: Lead Security Researcher (Co-authored)
client: STT Cipasung (Final Thesis)
metrics:
  - value: 6 / 8
    label: Scenarios Validated
  - value: CVSS v3.1
    label: Risk Scored
  - value: 1-Line Fix
    label: Core Remediation
techStack:
  - OWASP WSTG v4.2
  - CVSS v3.1
  - Docker
  - OJS 3.3.0-10
  - Nginx
  - PHP
liveUrl: ""
repoUrl: https://github.com/Ikbal-hand
---

## Overview

Conducted as my Informatics Final Thesis (co-authored with Reza Febriana), this project executed a structured grey-box Vulnerability Assessment and Penetration Testing (VAPT) engagement against `journal.sttcipasung.ac.id` running Open Journal Systems (OJS) `3.3.0-10`.

## Methodology

- **Safe Docker Replica Testing**: Mirrored the production OJS stack inside an isolated Docker environment to safely test exploit payloads without risking live academic data.
- **Non-Destructive Production Validation**: Verified findings non-destructively against production under strict scope and OWASP Web Security Testing Guide (WSTG) v4.2 standards.
- **CVSS v3.1 Scoring**: Quantified severity and exploitability for every discovered issue.

## Key Finding & Remediation

- Across **8 test scenarios**, **6 vulnerabilities** were validated and **2 areas** were verified secure.
- Demonstrated a critical **Stored XSS** flaw chained with a missing **`HttpOnly`** session-cookie flag—allowing session hijacking and full editorial account takeover.
- Delivered an actionable remediation plan centered on a **one-line output-encoding fix** alongside cookie flag enforcement and server hardening.
