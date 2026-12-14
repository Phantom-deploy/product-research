# Product

<!-- impeccable:product-schema 1 -->

Facts marked (inferred) come from the written brief. No interview round was run because the owner asked for unattended work.

## Platform

web

## Stack

Static HTML, CSS and vanilla JavaScript. No build step. Opens by double-click from disk and deploys to any static host. Node is used only for the import script. (from brief)

## Users

One owner (and possibly a small team) choosing dropshipping products to test. They sit at a desk, compare many candidates, narrow by metrics, then open one product to check its ads, supplier and margin before deciding. (inferred)

## Product Purpose

Browse a scored research set of winning-product candidates, filter it by any metric, see the computed top list, and read one product's full evidence on a single page. Success: picking products to test in minutes, and loading a new research run in minutes. (from brief)

## Positioning

Unlike Dropship-style tracker apps, every number here comes from one documented research run with a transparent 21-criteria score, and anything not seen on a page is marked unverified rather than estimated. (inferred from the research report)

## Operating Context

Data arrives as a spreadsheet, CSV or JSON from another chat's research run. The owner runs one import command and reloads. (from brief)

## Capabilities and Constraints

- Views: all products, and the top N by score (computed, never hardcoded). Rejected products stay out of the top list.
- Filters for every metric, sort, search, active-filter chips, clear all.
- Detail view: Facebook Ad Library link and ad numbers, metric read, score breakdown, AliExpress link, price, landed cost and margin, reference accounts, notes. Blocks with no data are hidden.
- Every field is defined once in js/config.js.
- The current set has 110 products, not 100.

## Brand Commitments

Blue and white, with a dark mode toggle. References: three dropshipping research dashboards (product library, account home, store tracker table). No purple gradients, glows, emoji labels or loud copy. (from brief)

## Evidence on Hand

02-product-research.xlsx (110 products, 85 columns), 03-report.md (method). No product photos. No Instagram or YouTube account links. Never invent data; label unverified numbers.

## Product Principles

1. Truth over polish: show unverified as unverified.
2. Updating data must take minutes.
3. Dense and scannable beats decorative.
