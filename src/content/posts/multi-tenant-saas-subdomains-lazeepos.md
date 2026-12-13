---
title: Designing Subdomain Multi-Tenancy in LazeePOS
excerpt: How I structured tenant isolation, wildcard Nginx subdomain routing, and Midtrans subscription webhooks for a 16-module POS SaaS platform.
publishedDate: 2026-07-15
category: Architecture
readingTime: 5 min read
draft: false
tags:
  - SaaS
  - Multi-Tenant
  - PostgreSQL
  - Nginx
  - Midtrans
---

## Why Multi-Tenancy Matters for POS SaaS

When building **LazeePOS** for restaurants and retail stores, spinning up a separate database and server per merchant quickly becomes an operational bottleneck. A shared-application, tenant-isolated architecture lets every new store onboard in seconds with its own subdomain (`storename.lazeepos.id`) and automated landing page.

## Three Pillars of the Architecture

1. **Request-Level Tenant Resolution**: Nginx forwards wildcard subdomains to the Express.js API, where middleware resolves the tenant slug, validates subscription status from Redis cache, and attaches the `tenantId` context to the request lifecycle.
2. **Strict Data & Cache Partitioning**: Every operational query—orders, KDS tickets, table layouts, and inventory—is scoped by `tenant_id`, while Redis keys are namespaced per tenant to prevent cross-store cache leakage.
3. **Idempotent Midtrans Billing Webhooks**: Subscription renewals via QRIS and Virtual Account rely on signature-verified webhooks that safely handle duplicate delivery without double-extending billing cycles.
