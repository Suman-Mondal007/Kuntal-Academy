/**
 * Editable configuration for the teacher's profile & landing page copy.
 * Replace /client/public/teacher.jpg with your real photo anytime.
 */
export const teacherProfile = {
  brandName: 'Sahitya Bhavan',
  name: 'Ananya Chatterjee',
  honorific: 'Lead Educator & Founder',
  photoUrl: '/teacher.jpg',
  qualifications: 'M.A. (Literature), B.Ed., 10+ Years Teaching Experience',
  experienceYears: '10+ Years',
  classesCovered: 'Class 1 to Class 10',
  boardsSupported: 'CBSE, ICSE & State Boards',
  subjects: [
    'English & Literature',
    'Mathematics',
    'Science',
    'Social Studies',
    'Hindi / Bengali',
  ],
  heroHeadline: 'Where Strong Foundations Shape Confident Learners',
  heroQuote:
    '“Education is not the filling of a pail, but the lighting of a fire.”',
  heroQuoteAuthor: 'W. B. Yeats',
  heroTagline:
    'Calm, structured, and deeply personal coaching for Class 1 to Class 10 — turning curiosity into lasting clarity.',
  aboutSummary:
    'At Sahitya Bhavan, every student is heard, understood, and guided at their own pace. With over a decade of classroom and mentoring experience, I focus on building conceptual depth from the ground up rather than rote memorisation — ensuring young learners grow both in marks and in confidence.',
  philosophy:
    'Small batches, unhurried doubt clearing, weekly conceptual check-ins, and regular parent updates so no child is ever left behind.',
  highlights: [
    {
      title: 'Class 1 to 10',
      description: 'Dedicated stage-wise curriculum from foundational literacy to board readiness.',
      iconName: 'GraduationCap',
    },
    {
      title: 'Personal Attention',
      description: 'Small, focused batches where every student receives individual guidance.',
      iconName: 'HeartHandshake',
    },
    {
      title: 'Concept-Based Learning',
      description: 'Visual explanations and real-world examples instead of rote memorisation.',
      iconName: 'Lightbulb',
    },
    {
      title: 'Regular Progress Tracking',
      description: 'Weekly assessments and clear parent communication on strengths and growth.',
      iconName: 'TrendingUp',
    },
  ],
  whySahityaBhavan: [
    {
      quote:
        'My son used to fear Mathematics in Class 6. Within four months at Sahitya Bhavan, his basics clicked and he started enjoying solving problems on his own.',
      author: 'Parent of Aarav Sen',
      meta: 'Class 7 Student',
    },
    {
      quote:
        'The calm atmosphere and step-by-step explanations helped my daughter score 96% in her Class 10 pre-boards without last-minute stress.',
      author: 'Parent of Diya Mukherjee',
      meta: 'Class 10 Student',
    },
    {
      quote:
        'Regular writing practice, neat presentation habits, and personal care make Sahitya Bhavan feel like a second home for learning.',
      author: 'Parent of Rohan Verma',
      meta: 'Class 4 Student',
    },
  ],
  contact: {
    phone: '+91 98300 00000',
    whatsapp: '919830000000',
    email: 'contact@sahityabhavan.in',
    address: '14B Vidyasagar Lane, Kolkata – 700009',
    timings: 'Mon – Sat: 3:30 PM – 8:00 PM',
    doubtClearingHours: 'Mon – Sat, 5:00 PM – 8:00 PM',
    officeHours: 'Mon – Sat, 3:30 PM – 8:00 PM',
    // Structured hours in Asia/Kolkata (0=Sun, 1=Mon ... 6=Sat) for live availability badge
    availabilitySchedule: {
      days: [1, 2, 3, 4, 5, 6],
      startHour: 17, // 5:00 PM IST
      startMinute: 0,
      endHour: 20, // 8:00 PM IST
      endMinute: 0,
    },
  },
};
