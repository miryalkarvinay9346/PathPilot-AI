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
| **Discover** | Explore career directions and understand possible pathways. |
| **Roadmap** | Turn career goals into structured milestones and action plans. |
| **Learn & Upskill** | Identify skills to develop and plan learning activities. |
| **Build & Showcase** | Get guidance for practical projects and showcasing skills. |
| **Opportunities** | Explore relevant competitions, events, and opportunities. |
| **Professional Identity** | Improve career readiness through resume and profile preparation tools. |
| **Internships & Jobs** | Support preparation for internships and employment opportunities. |
| **AI Career Agent** | Provide contextual AI assistance across the career journey. |

*The availability and depth of individual capabilities depend on the current prototype implementation.*

## 🤖 AI Integration

PathPilot AI integrates **Google Gemini** through a server-side API architecture.

The AI layer is intended to support:

- Context-aware career guidance.
- Personalized recommendations.
- Career planning and roadmap assistance.
- Skill and career preparation guidance.
- Interactive AI-powered assistance.

The Gemini API key is configured on the server side rather than exposed in frontend application code.

## 🛠️ Technology Stack

| Category | Technologies |
|---|---|
| Frontend | React 19, TypeScript |
| Build Tool | Vite |
| Styling | Tailwind CSS |
| Backend | Node.js, Express |
| Generative AI | Google Gemini API |
| AI SDK | `@google/genai` |
| Icons | Lucide React |
| Development Runtime | TSX |
| Type Checking | TypeScript |

## 🏗️ Application Architecture

PathPilot AI follows a frontend-and-backend architecture.

```text
                 ┌─────────────────────────┐
                 │       User              │
                 └────────────┬────────────┘
                              │
                              ▼
                 ┌─────────────────────────┐
                 │   React + TypeScript    │
                 │      Frontend           │
                 └────────────┬────────────┘
                              │
                              ▼
                 ┌─────────────────────────┐
                 │     Express Server      │
                 │       API Layer         │
                 └────────────┬────────────┘
                              │
                              ▼
                 ┌─────────────────────────┐
                 │   Gemini Integration    │
                 │   Server-side API       │
                 └────────────┬────────────┘
                              │
                              ▼
                 ┌─────────────────────────┐
                 │   AI-generated Output   │
                 │  Guidance & Assistance  │
                 └─────────────────────────┘
```

The backend exposes AI-related API routes and a health endpoint. The server also includes request-size handling, rate limiting, and security-related response headers.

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

Open the local URL displayed in your terminal.

## 🔐 Security

PathPilot AI follows several security-conscious implementation practices:

- Gemini API credentials are handled on the server side.
- Environment variables are used for sensitive configuration.
- API request payloads have a configured size limit.
- AI API routes include rate-limiting logic.
- Security-related HTTP response headers are configured.
- Environment files are excluded from Git using `.gitignore`.

Users should keep their API credentials private and configure their own environment variables when running the project locally.

## 📁 Project Structure

The application uses a modular frontend and backend structure.

```text
PathPilot-AI/
│
├── src/
│   ├── components/       # Reusable UI components
│   ├── services/         # Application services
│   ├── views/            # Application screens and modules
│   └── main.tsx          # Frontend entry point
│
├── server/
│   └── ...               # Backend modules and AI services
│
├── server.ts             # Express server entry point
├── index.html            # Application HTML entry
├── package.json          # Dependencies and scripts
├── tsconfig.json         # TypeScript configuration
├── vite.config.ts        # Vite configuration
├── .env.example          # Environment variable template
├── .gitignore            # Git exclusions
└── README.md             # Project documentation
```

*The structure above describes the main project areas; individual filenames may vary as the project evolves.*

## 🧪 Development and Validation

Available project scripts:

| Command | Description |
|---|---|
| `npm run dev` | Starts the development server. |
| `npm run build` | Creates the frontend production build. |
| `npm run preview` | Previews the Vite production build. |
| `npm run lint` | Runs TypeScript type checking. |

Run the build and type-check commands before submitting changes.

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
