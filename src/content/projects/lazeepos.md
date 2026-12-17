---
title: LazeePOS — Multi-Tenant POS SaaS Platform
tagline: >-
  End-to-end multi-tenant Point of Sale SaaS for restaurants and retail,
  featuring per-store subdomains, Midtrans subscription billing (QRIS & Virtual
  Account), Kitchen Display System, and QR self-ordering.
category: saas
status: Production
featured: true
order: 1
period: Jun 2026 – Present
role: Creator & Lead Full Stack Engineer
client: Independent SaaS Product
coverImage: /images/projects/lazeepos/coverImage.png
metrics:
  - value: 16 Modules
    label: Product Roadmap
  - value: Multi-Tenant
    label: Per-Store Subdomains
  - value: Midtrans
    label: QRIS & VA Billing
techStack:
  - React.js
  - Node.js
  - Express.js
  - PostgreSQL
  - Redis
  - Midtrans API
  - Docker
  - Nginx
repoUrl: https://github.com/ball-hand/saas-lazeePOS
---
## Overview

LazeePOS is an independent Software as a Service (SaaS) Point of Sale ecosystem built from ideation through production to serve modern restaurants, cafes, and retail outlets. Rather than deploying isolated single-store instances, every merchant signs up once and receives a dedicated workspace, custom subdomain, and automated public storefront.

## Architecture & Engineering Decisions

- **Tenant Data Isolation**: Enforced strict tenant scoping across database queries and Redis-backed session/cache keys so store transactions, menus, and staff records remain cleanly partitioned.
- **Per-Store Subdomain & Auto Landing Page**: Configured wildcard Nginx routing paired with dynamic tenant resolution, automatically provisioning a branded store landing page and QR ordering entrypoint upon onboarding.
- **Self-Service Subscription Billing**: Integrated Midtrans payment gateways (QRIS and Virtual Account) with idempotent webhook verification to automate plan upgrades, renewals, and grace-period enforcement.

## Key Modules Executed

1. **Kitchen Display System (KDS)**: Real-time order ticket routing from cashier and self-order channels directly to kitchen stations.
1. **QR Code Self-Ordering**: Contactless table-bound ordering that syncs straight into active table bills.
1. **Drag-and-Drop Table Layout**: Visual floorplan editor allowing staff to mirror physical restaurant seating and monitor table occupancy in real time.
1. **16-Module Roadmap**: Covering inventory, modifiers, shift closing, multi-outlet reporting, and subscription tiers.
