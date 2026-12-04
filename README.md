# PathPilot AI 🚀
### Your AI-Powered Career Operating System

<p align="center">
  Discover your direction. Build your skills. Navigate your career.
</p>

<p align="center">
  <a href="https://pathpilot-ai-12.ai.studio/">Live Demo</a> •
  <a href="https://github.com/miryalkarvinay9346/PathPilot-AI">GitHub Repository</a>
</p>

---

## 📌 Overview

**PathPilot AI** is an AI-powered Career Operating System designed to help students and early-career individuals make informed career decisions and turn their ambitions into actionable plans.

Choosing a career, identifying skill gaps, finding learning resources, building projects, and discovering opportunities can be overwhelming. PathPilot AI brings these activities together in one platform, using Google's Gemini AI to provide personalized career guidance and assistance.

Instead of treating career development as a collection of disconnected tasks, PathPilot AI aims to make it a guided, continuous journey — from discovering career possibilities to preparing for professional opportunities.

## 🎯 Problem Statement

Students often face challenges such as:

- Uncertainty about which career path to choose.
- Difficulty identifying the skills required for a target role.
- Lack of a structured learning and career roadmap.
- Difficulty converting theoretical knowledge into practical projects.
- Limited awareness of relevant opportunities.
- Challenges preparing resumes, professional profiles, and interviews.

PathPilot AI addresses these challenges through an integrated, AI-assisted career guidance experience.

## ✨ Key Capabilities

The platform is organized around the following CareerOS building blocks:

| Building Block | Purpose |
|---|---|
| **Dashboard & Weekly Planner** | Live Career Readiness score breakdown, Next Best Move insight, Study Budget Utilization bar, and 7-day learning plan. |
| **Discover** | Explore AI-ranked career directions grounded in academic background, interests, and existing skills. |
| **Roadmap** | Turn career goals into 6-phase milestones with task checklists, phase filtering, custom milestones, and 1-click weekly focus scheduling. |
| **Skill Analyzer** | Audit target skill gaps, adjust proficiency levels with roadmap drift awareness, and schedule missing skills into the weekly plan. |
| **Project Studio** | Generate tailored Beginner, Intermediate, and Advanced projects with GitHub README blueprints and save favorites. |
| **Opportunities** | Track hackathons, internships, and scholarships with skill-match scoring, readiness tiers, application pipeline summary, reminder urgency, and 1-click prep milestones. |
| **Career Prep** | Transparent 4-factor readiness scorecard plus AI-tailored resume headline, bullets, LinkedIn summary, and interview prep. |
| **AI Career Agent** | Context-adaptive career companion with live workspace snapshot, copyable guidance, weekly schedule edits (on confirmation), and confirmed milestone proposals. |

*Built-in opportunities are clearly labeled as sample records unless added by the student as verified entries.*

## 🤖 AI Integration

PathPilot AI integrates **Google Gemini** (`@google/genai`) exclusively through a server-side Express API layer:

- Context-aware career guidance across every module.
- Structured JSON schema enforcement on the server plus runtime output validation and sanitization.
- Bounded LRU/TTL client response caching and in-flight request deduplication.
- The Gemini API key is read only on the server (`process.env.GEMINI_API_KEY`) and never exposed in frontend code.

## 🛠️ Technology Stack

| Category | Technologies |
|---|---|
| Frontend | React 19, TypeScript |
| Build Tool | Vite 8 |
| Styling | Tailwind CSS 4 |
| Backend | Node.js, Express 4 |
| Generative AI | Google Gemini API (`@google/genai`) |
| Icons | Lucide React |
| Runtime & Tests | TSX, Node built-in test runner (`node:test`) |
| Type Checking | TypeScript (`tsc --noEmit`) |

## 🏗️ Application Architecture

PathPilot AI follows a modular client-server architecture:

```text
                 ┌─────────────────────────┐
                 │       User              │
                 └────────────┬────────────┘
                              │
                              ▼
                 ┌─────────────────────────┐
                 │   React + TypeScript    │
                 │  Context, Hooks, Views  │
                 └────────────┬────────────┘
                              │
                              ▼
                 ┌─────────────────────────┐
                 │     Express Server      │
                 │   server/app.ts + AI    │
                 └────────────┬────────────┘
                              │
                              ▼
                 ┌─────────────────────────┐
                 │   Gemini Integration    │
                 │   Server-side API       │
                 └─────────────────────────┘
```

The backend exposes `/api/health` and `/api/ai/*` routes with request validation, `256kb` JSON payload bounds, security response headers, and per-IP sliding-window rate limiting.

## 🚀 Live Application

**Try PathPilot AI:**

https://pathpilot-ai-12.ai.studio/

The application is deployed through Google AI Studio.

## 💻 Run Locally

### Prerequisites

Make sure you have installed:

- [Node.js](https://nodejs.org/) — preferably a current LTS version.
- npm — included with Node.js.
- A Google Gemini API key.

### 1. Clone the repository

```bash
git clone https://github.com/miryalkarvinay9346/PathPilot-AI.git
```

### 2. Navigate to the project directory

```bash
cd PathPilot-AI
```

### 3. Install dependencies

```bash
npm install
```

### 4. Configure environment variables

Create a `.env` file in the project root directory.

Add the following configuration:

```env
GEMINI_API_KEY=your_gemini_api_key
APP_URL=http://localhost:3000
```

Replace `your_gemini_api_key` with your own Gemini API key.

**Important:** Never commit your `.env` file or expose your API key in frontend code.

### 5. Start the development server

```bash
npm run dev
```

Open `http://localhost:3000` in your browser.

## 🔐 Security

PathPilot AI implements defense-in-depth safeguards:

- Gemini API credentials are isolated strictly on the server (`process.env.GEMINI_API_KEY`) and scrubbed from error logs/responses via `redactSecrets()`.
- Student-supplied prompt text is wrapped in `<student_*>` boundary tags with cross-tag delimiter escaping.
- Request payloads are capped at `256kb`, validated for schema/bounds, and protected against unsafe URL schemes, path traversal, and prototype-pollution dictionary keys.
- Security response headers (`X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, `X-DNS-Prefetch-Control: off`, `x-powered-by` disabled) are set on every response.
- `/api/ai/*` endpoints enforce a per-IP sliding-window rate limiter (`30` requests/min, with `trust proxy` set to `1`). *Note: the built-in limiter uses process-local memory and is designed for single-instance hosting; horizontal multi-instance deployments should swap in a shared store such as Redis.*

## 📁 Project Structure

```text
PathPilot-AI/
│
├── src/
│   ├── components/       # Feature workspaces, dashboard cards, layout, and UI primitives
│   ├── context/          # CareerOSContext state provider and persistence sync
│   ├── data/             # Curated onboarding options & sample opportunities
│   ├── hooks/            # Reusable async action state hook
│   ├── services/         # Typed AI client (timeouts, deduplication, LRU/TTL cache)
│   ├── utils/            # Constants, security sanitizers, metrics, state transitions & unit tests
│   ├── App.tsx           # Root application shell
│   └── main.tsx          # Frontend entry point
│
├── server/
│   ├── app.ts            # Express app factory, rate limiter, headers, and error handler
│   ├── aiRoutes.ts       # Typed /api/ai/* route handlers and schemas
│   ├── geminiService.ts  # Server-side @google/genai client and prompt boundary helpers
│   └── app.test.ts       # Express API boundary and security unit/integration tests
│
├── server.ts             # Thin HTTP server entry point (port 3000)
├── index.html            # Application HTML entry
├── package.json          # Dependencies and scripts
├── tsconfig.json         # TypeScript configuration
├── vite.config.ts        # Vite configuration
├── walkthrough.md        # Security review summary and verification traces
├── .env.example          # Environment variable template
├── .gitignore            # Git exclusions
└── README.md             # Project documentation
```

## 🧪 Development and Validation

Available project scripts:

| Command | Description |
|---|---|
| `npm run dev` | Starts the Express + Vite development server on port 3000. |
| `npm run build` | Creates the frontend production build in `dist/`. |
| `npm run preview` | Previews the Vite production build. |
| `npm run lint` | Runs TypeScript type checking (`tsc --noEmit`). |
| `npm test` | Runs the `node:test` suite across `src/utils/*.test.ts` and `server/*.test.ts`. |

Run `npm run lint`, `npm test`, and `npm run build` before submitting changes.

## 🔮 Future Scope

Potential areas for further development include:

- More advanced personalized career assessments.
- Progress tracking across learning goals and projects.
- Expanded course and certification recommendations.
- Smarter internship and job matching.
- Application tracking and deadline reminders.
- Resume analysis and role-specific optimization.
- More comprehensive AI agent workflows.
- Integration with external learning and opportunity platforms.

## 🏆 Hackathon Project

**Built for:** PromptWars x InTheLoop  
**Problem Statement:** CareerOS  
**Development Environment:** Google AI Studio and Google Antigravity

PathPilot AI explores how generative AI can make career guidance more accessible, personalized, and actionable for students.

## ⚠️ Disclaimer

PathPilot AI is an AI-assisted career guidance prototype. Its recommendations are intended to support decision-making and should not be treated as guaranteed educational, career, or employment outcomes. Users should independently evaluate important decisions.

## 👨‍💻 Repository

**GitHub:** https://github.com/miryalkarvinay9346/PathPilot-AI

**Live Demo:** https://pathpilot-ai-12.ai.studio/

---

<p align="center">
  <b>PathPilot AI — Navigate Your Future, One Step at a Time. 🚀</b>
</p>
