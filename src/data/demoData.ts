import type { Opportunity, PathPilotState, StudentProfile } from '../types';

export const DEMO_AVATAR_URL = '/src/assets/images/avatar_student_alex_1796276778218.jpg';

export const DEMO_STUDENT_PROFILE: StudentProfile = {
  name: 'Alex',
  educationLevel: 'Undergraduate',
  academicYear: 'First Year',
  branch: 'B.Tech Computer Science & Engineering',
  favoriteSubjects: ['Mathematics', 'Programming Fundamentals', 'Logic & Problem Solving'],
  interests: ['Artificial Intelligence', 'Programming', 'Problem Solving', 'Software Engineering'],
  skills: [
    { id: 'skill-python', name: 'Python', category: 'technical', proficiency: 3 },
    { id: 'skill-c', name: 'C Basics', category: 'technical', proficiency: 2 },
    { id: 'skill-html', name: 'HTML', category: 'technical', proficiency: 3 },
    { id: 'skill-css', name: 'CSS', category: 'technical', proficiency: 3 },
    { id: 'skill-ps', name: 'Problem Solving', category: 'non-technical', proficiency: 3 },
    { id: 'skill-comm', name: 'Technical Writing', category: 'non-technical', proficiency: 2 },
  ],
  strengths: ['Analytical Thinking', 'Rapid Self-Learning', 'Structured Debugging'],
  careerInterests: ['AI/ML Engineer', 'Full-Stack Software Engineer', 'Data Scientist'],
  targetCareer: 'AI/ML Engineer',
  hoursPerDay: 2,
  avatarUrl: DEMO_AVATAR_URL,
};

export const SAMPLE_OPPORTUNITIES: Opportunity[] = [
  {
    id: 'opp-sample-1',
    name: 'Campus Applied AI & Python Buildathon',
    category: 'Buildathon',
    description:
      '48-hour student buildathon focused on building practical AI utilities using Python, clean APIs, and lightweight web interfaces.',
    eligibility: 'First-year and second-year undergraduate students',
    requiredSkills: ['Python', 'HTML', 'CSS', 'Problem Solving'],
    deadline: null,
    applicationUrl: null,
    isSampleData: true,
    sourceNote: 'Sample demonstration record — verify live campus or community portal dates before applying.',
  },
  {
    id: 'opp-sample-2',
    name: 'Student Open-Source ML & Data Science Hackathon',
    category: 'Hackathon',
    description:
      'Collaborative team hackathon centered on interpretable datasets, exploratory notebooks, and reproducible machine learning demos.',
    eligibility: 'All undergraduate CS/IT students; beginner tracks included',
    requiredSkills: ['Python', 'Data Analysis', 'Machine Learning'],
    deadline: null,
    applicationUrl: null,
    isSampleData: true,
    sourceNote: 'Sample demonstration record — no external deadline or URL invented.',
  },
  {
    id: 'opp-sample-3',
    name: 'Summer Freshman Software & AI Foundations Internship',
    category: 'Internship',
    description:
      'Early-talent rotational program pairing first- and second-year students with engineering mentors on internal tooling and Python automation.',
    eligibility: 'First-year & second-year B.Tech / B.Sc CS students',
    requiredSkills: ['Python', 'C Basics', 'Git', 'Problem Solving'],
    deadline: null,
    applicationUrl: null,
    isSampleData: true,
    sourceNote: 'Sample demonstration record — check official company university-recruiting pages for active cohorts.',
  },
  {
    id: 'opp-sample-4',
    name: 'Algorithmic Foundations & Problem Solving Cup',
    category: 'Coding Competition',
    description:
      'Timed algorithmic coding contest testing data structures, logic, and clean implementation in Python or C/C++.',
    eligibility: 'Intermediate & Undergraduate students globally',
    requiredSkills: ['C Basics', 'Python', 'Algorithms', 'Problem Solving'],
    deadline: null,
    applicationUrl: null,
    isSampleData: true,
    sourceNote: 'Sample demonstration record — check competitive programming platforms for upcoming rounds.',
  },
  {
    id: 'opp-sample-5',
    name: 'Undergraduate STEM & Computing Merit Scholarship',
    category: 'Scholarship',
    description:
      'Merit-and-project scholarship supporting undergraduate students building impactful software or AI community initiatives.',
    eligibility: 'Enrolled undergraduate STEM students with demonstrated project curiosity',
    requiredSkills: ['Technical Writing', 'Python', 'Problem Solving'],
    deadline: null,
    applicationUrl: null,
    isSampleData: true,
    sourceNote: 'Sample demonstration record — verify official university or foundation eligibility windows.',
  },
  {
    id: 'opp-sample-6',
    name: 'Hands-On Linear Algebra & Neural Networks Workshop',
    category: 'Workshop',
    description:
      'Guided weekend technical workshop translating matrix math into working Python implementations from scratch.',
    eligibility: 'Students comfortable with basic Python syntax and high-school math',
    requiredSkills: ['Python', 'Mathematics'],
    deadline: null,
    applicationUrl: null,
    isSampleData: true,
    sourceNote: 'Sample demonstration record — consult campus technical clubs for live session schedules.',
  },
];

export const SUBJECT_SUGGESTIONS = [
  'Mathematics',
  'Programming Fundamentals',
  'Logic & Problem Solving',
  'Physics',
  'Statistics',
  'Computer Architecture',
  'Economics',
  'Design & Systems',
];

export const INTEREST_SUGGESTIONS = [
  'Artificial Intelligence',
  'Programming',
  'Problem Solving',
  'Software Engineering',
  'Data Science',
  'Web Development',
  'Cybersecurity',
  'Robotics & Embedded Systems',
  'Cloud & DevOps',
  'UI/UX Product Design',
];

export const STRENGTH_SUGGESTIONS = [
  'Analytical Thinking',
  'Rapid Self-Learning',
  'Structured Debugging',
  'Creative Problem Framing',
  'Team Collaboration',
  'Clear Communication',
  'Attention to Detail',
  'Persistence on Hard Problems',
];

export const TECHNICAL_SKILL_SUGGESTIONS = [
  'Python',
  'C Basics',
  'C++',
  'Java',
  'JavaScript',
  'TypeScript',
  'HTML',
  'CSS',
  'SQL',
  'Git',
  'NumPy',
  'PyTorch',
  'React',
];

export const NON_TECHNICAL_SKILL_SUGGESTIONS = [
  'Problem Solving',
  'Technical Writing',
  'Public Speaking',
  'Time Management',
  'Team Leadership',
  'Research & Synthesis',
];

export const EDUCATION_LEVELS = [
  'Class 10 Graduate (Starting High School / Stream Selection)',
  'Intermediate / High School (11th–12th)',
  'Diploma / Polytechnic',
  'Undergraduate (B.Tech / B.E. / B.Sc / BCA)',
  'Postgraduate',
];

export const ACADEMIC_YEARS = [
  'Completed Class 10',
  'Class 11',
  'Class 12',
  'First Year',
  'Second Year',
  'Third Year',
  'Final Year',
];

export const CAREER_ROLE_SUGGESTIONS = [
  'AI/ML Engineer',
  'Full-Stack Software Engineer',
  'Data Scientist',
  'Cloud & DevOps Engineer',
  'Cybersecurity Analyst',
  'Product Engineer',
];

export function createDemoInitialState(): PathPilotState {
  const now = new Date().toISOString();
  return {
    profile: { ...DEMO_STUDENT_PROFILE, skills: DEMO_STUDENT_PROFILE.skills.map((s) => ({ ...s })) },
    isDemoProfile: true,
    careerDiscoveryOverview: null,
    careerRecommendations: [],
    roadmap: [],
    roadmapRationale: null,
    roadmapCareer: null,
    roadmapSkillSnapshot: null,
    skillGap: null,
    projects: [],
    opportunityTracking: {
      bookmarkedIds: ['opp-sample-1'],
      statusById: {
        'opp-sample-1': 'Interested',
      },
      notesById: {},
      reminderById: {},
      customOpportunities: [],
    },
    weeklyPlan: [],
    careerPrep: null,
    chatMessages: [],
    activities: [
      {
        id: 'act-demo-init',
        text: 'Loaded demonstration profile for Alex (First Year B.Tech CSE, Target: AI/ML Engineer)',
        category: 'profile',
        timestamp: now,
      },
    ],
    nextBestMove: null,
  };
}

export function createEmptyState(): PathPilotState {
  return {
    profile: null,
    isDemoProfile: false,
    careerDiscoveryOverview: null,
    careerRecommendations: [],
    roadmap: [],
    roadmapRationale: null,
    roadmapCareer: null,
    roadmapSkillSnapshot: null,
    skillGap: null,
    projects: [],
    opportunityTracking: {
      bookmarkedIds: [],
      statusById: {},
      notesById: {},
      reminderById: {},
      customOpportunities: [],
    },
    weeklyPlan: [],
    careerPrep: null,
    chatMessages: [],
    activities: [],
    nextBestMove: null,
  };
}
