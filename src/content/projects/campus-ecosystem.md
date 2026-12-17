---
title: Integrated Campus Ecosystem & Course Scanner
tagline: >-
  Laravel 11 multi-tenant campus SaaS modernized with Inertia.js, featuring
  Faculty/Prodi/Room scheduling, automated DPA KRS approval, and per-session QR
  + selfie attendance verification.
category: saas
status: Completed
featured: true
order: 2
period: Jun 2026 – Sep 2026
role: Full Stack Developer (University Module)
client: CV. Kriselin Sacred Venture
coverImage: /images/projects/campus-ecosystem/coverImage.png
metrics:
  - value: 3-Devs
    label: Inertia.js Migration
  - value: QR + Selfie
    label: Session Attendance
  - value: Laravel 11
    label: Multi-Tenant SaaS
techStack:
  - Laravel 11
  - PHP
  - Inertia.js
  - React.js
  - Tailwind CSS
  - MySQL
repoUrl: https://github.com/Ikbal-hand
---
## Overview

Built as the University Module of a multi-tenant campus SaaS platform, this system unifies academic administration—from Faculty, Study Program, and Room registries to lecture scheduling, Course Plan (KRS) approvals, and classroom attendance.

## Architecture & Engineering Decisions

- **Laravel Native to Inertia.js Migration**: Collaborated with two fellow engineers to refactor legacy Blade/native endpoints into an Inertia.js + React SPA experience, eliminating full-page reloads across dense academic dashboards.
- **Academic Advisor (DPA) Approval Flow**: Connected student KRS submissions directly to advisor review queues with state-tracked approval rules and validation against schedule conflicts.
- **Course Scanner (QR + Selfie Verification)**: Engineered per-session QR Code attendance scanning paired with selfie capture and tenant-configurable lateness thresholds to automatically classify present, late, or absent statuses.

## Impact

- Significantly snappier dashboard interactions for academic staff, lecturers, and students.
- Automated attendance verification that reduced manual roll-call overhead while respecting institution-specific lateness policies.
