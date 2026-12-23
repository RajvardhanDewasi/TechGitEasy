# TechGitEasy

**An AI-Assisted Codebase Intelligence and Change Impact Analysis Platform Using Semantic Dependency Graphs and Retrieval-Augmented Generation**

B.Tech capstone · Rajvardhan Dewasi · [Original specification](TechGitEasy_Specification.md)

> **Phase 2A complete · brand and reusable design system.** Phase 2B through 2H are pending. The local Next.js application runs a two-file TypeScript demonstration in a browser worker. Repository import, the full explorer, accounts and AI are planned. No deployment has been made.

## Review the design system

After starting development, open [the local component showcase](http://localhost:3000/design-system) or choose **Design system** on the demo. Search with Ctrl/Cmd+K. Try the theme controls, copy a token and inspect the example graph labels. Theme choice persists on this browser. The showcase returns 404 in production.

**Understand your codebase. Before you change it.**

Explore repository architecture, trace dependencies and understand the impact of every code change. This describes the intended product. Today's working examples are the UI library and the worker sandbox.

## Run the demo

Use Node.js 24.x and npm in the repository root. Verified on Windows with Node 24.14.1 and npm 11.11.0. No environment file or external account is required.

```powershell
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000) and choose **Run analysis**. The worker reads `portfolio.ts` and `summary.ts` as text. It finds the exported `positionValue` function and the import from `./portfolio`. Both sites are on line 1. The theme switch, cancel while running and rerun controls work locally. The sample is a small compatibility check separate from the planned PaperTrade evaluation.

| npm script | Purpose |
|---|---|
| `npm run dev` | Start local development with Turbopack |
| `npm run build` / `npm run start` | Build then serve the production application locally |
| `npm run lint` / `npm run lint:fix` | Check ESLint rules or apply supported fixes |
| `npm run typecheck` | Generate route types and run strict TypeScript checks |
| `npm run format` / `npm run format:check` | Write or verify Prettier formatting for implementation files |
| `npm run test` / `npm run test:watch` | Run Vitest once or watch for changes |
| `npm run test:e2e` | Run Playwright against a managed local server. See [browser setup](docs/TESTING.md). |

See [installed versions](docs/DECISIONS.md), [directory guide](docs/ARCHITECTURE.md) and [environment template](.env.example). Use `npm ci` for a fresh checkout. Keep any future local secrets in an ignored `.env.local`.

## Three questions before changing code

A developer can read a calculation in isolation and still miss a screen that relies on it through an API. Running every test during every edit may be slow. Choosing tests by filename alone can miss indirect callers.

TechGitEasy will let a developer import a JS or TS project and ask **how it works**, **what an edit might affect** and **which tests to run first**. A parser will identify declarations and references. A directed graph will connect them to the source lines that justify each answer. Following incoming links finds consumers of a change, even through several layers.

In the [PaperTrade example](docs/REFERENCE_FIXTURE.md), `getSummary` calls `calculatePortfolioValue`. A controller calls the service and handles `GET /portfolio`. A matching fetch suggests that `PortfolioCard` may depend on the response. The application will show that last step as an inference. Each result is a reason to inspect code. Only testing can establish how the program behaved in a given run.

## Planned capabilities

- Open the bundled example, a local ZIP or a supported public GitHub revision. Keep private code on the device.
- Explore a grouped dependency graph, search symbols and open the exact definition or call site in a read-only viewer.
- Preview a hypothetical change or compare snapshots, retaining the old evidence for deleted functions.
- Explain cycles and complexity, prioritize Jest or Vitest files using static paths and optional per-test coverage, and export reproducible reports.
- Offer optional explanations for approved public example snippets after review. Analysis and reporting will work with AI disabled.

**Research question** — At equal execution time, do function paths and prior per-test coverage help detect more regressions than file dependencies alone? [Evaluation design](docs/TESTING.md)

## Proposed architecture

| Where | Responsibilities and candidate tools |
|---|---|
| Browser | Next.js App Router, React, strict TypeScript, Tailwind CSS and shadcn/ui. React Flow and ELK for diagrams, Monaco for source. |
| Local workers | Browser ZIP reader, TypeScript compiler over a virtual file map, custom graph, search and comparison algorithms. Opt-in IndexedDB persistence. |
| Optional server | Node.js route handlers on Vercel Hobby. GitHub OAuth, stable auth adapter subject to review, Prisma and Neon PostgreSQL for approved metadata and budgets. Restricted Gemini proxy. |
| Development | Windows 11, Node 24.x target, npm, ESLint, Vitest, React Testing Library and Playwright. Install by phase. |

The target is ₹0 for personal, non-commercial use within free allowances. A visitor should be able to open the sample without credentials. No dedicated server or student laptop needs to stay online after deployment. [Costs and eligibility](docs/DEPLOYMENT.md) · [Technology decisions and sources](docs/DECISIONS.md)

## Delivery and reading guide

| Phases | Intended outcome |
|---|---|
| 0 | Requirements, architecture and expected graph documented |
| 1–4 | Foundation, accessible interface, storage and optional identity, repository import |
| 5–9 | Analyzer, graph, visualization, source navigation and change impact MVP |
| 10–13 | Restricted assistant, quality, test intelligence and documentation |
| 14 | Optional extensions reviewed separately |
| 15–17 | Evaluation, authorized deployment and academic defense |

Start with [progress](docs/PROGRESS.md), the [roadmap](docs/ROADMAP.md) and [working instructions](AGENTS.md). See the [product requirements](docs/PRD.md) for acceptance criteria, [design system](docs/DESIGN_SYSTEM.md) for interaction patterns and [architecture](docs/ARCHITECTURE.md) for data flow. The [data model](docs/DATABASE.md), [contracts](docs/API.md) and [algorithms](docs/ALGORITHMS.md) define proposed interfaces. Phase 2B is the planned public landing page, pending explicit authorization.
