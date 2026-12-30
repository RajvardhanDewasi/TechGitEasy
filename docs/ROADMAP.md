# Delivery roadmap

See [project status](PROGRESS.md) for completed milestones, [requirements](PRD.md) for scope and [testing](TESTING.md) for verification. Follow the [working instructions](../AGENTS.md) and [specification](../TechGitEasy_Specification.md) before starting a new phase.

## Phase 16 · Deployment and production readiness

- [x] ARC-1 through ARC-6 · [Evidence-backed architecture explorer](ARCHITECTURE.md#phase-7--imported-architecture) with role-only System projection, scoped module drill-down, endpoint inspection, worker layout and local views.

- [x] Consolidate workspace navigation, retain API Explorer under Explore and provide searchable, responsive Settings with local previews.
- [ ] Reassess Code Quality, Documentation Generator and Reports separately before reactivation. Require an explicit release decision and successful feature-specific browser checks. Keep existing storage readable.

| Gate | Plan |
|---|---|
| Prerequisites | Phase 15 gates and explicit permission for external publication. |
| Dependencies | Current Vercel Hobby eligibility, release revision, optional isolated service configuration and rollback plan. |
| Tasks | Recheck terms, budgets and notices. Build no-secret preview first, verify optional flags, secure callbacks and migrations, then release when authorized. |
| Deliverables | Verified deployment, environment inventory without secrets and operating checklist. |
| Testing | Smoke-test worker, source, ZIP, cancel, comparison, export and deletion from a clean second device. Check logs, network, quotas and fallback. |
| Acceptance | Second device completes the demo with developer laptop off. No paid dependency or unauthorized transfer. Record any disabled integration. |

- [x] 16A · [Prepare the controlled guest preview locally](VERCEL_SETUP.md)
- [x] Record the [guest release and verification evidence](PROGRESS.md)
- [x] Public closing section and responsive footer with verified GitHub destinations and workspace selection links.
- [x] 16E · [Production-first workspace and generated homepage architecture](PRODUCTION_EXPERIENCE_AUDIT.md) verified locally
- [ ] Verify hosted account services and AI eligibility before enabling them
- [ ] Verify rollback and cost monitoring

## Phase 17 · Academic documentation and research evaluation

Prepare a defensible report and viva.

| Gate | Plan |
|---|---|
| Prerequisites | Phase 16 release evidence and Phase 15 experiment records. |
| Dependencies | Literature review, citation checks, university format and sanitized results. |
| Tasks | Explain design, related tools, research question, baselines, results, limitations and future work. Prepare slides, reproducibility appendix and demo script. |
| Deliverables | Final report, references, slides, evaluation tables and viva walkthrough. |
| Testing | Trace every result to a run. Rehearse sample, S7 navigation, comparison, test rank, AI-off export and one missed dynamic edge. Check attribution. |
| Acceptance | Every claim is measured, cited or marked proposed. A reader can reproduce the method and understand negative findings. |

- [ ] Audit evidence and references
- [ ] Rehearse demonstration and limitations
