export type Lesson = {
  name: string;
  action: string;
  question: string;
  choices: string[];
  correct: number;
  why: string;
};
type Course = {
  title: string;
  url: string;
  cost: string;
  format: string;
  proof?: string;
};
type Path = {
  name: string;
  skill: string;
  lessons: Lesson[];
  project: string;
  brief: string;
  career: string;
  courses: Course[];
};
const openLearn = "https://www.open.edu/openlearn/";
const statement =
  "Free study and a participation statement after enrolment and completion.";
const checks: Course = {
  title: "W3C · Easy Checks",
  url: "https://www.w3.org/WAI/test-evaluate/preliminary/",
  format: "Written checklist",
  cost: "Free guide. No credential.",
};
const foundations: Course = {
  title: "W3C · Digital Accessibility Foundations",
  url: "https://www.w3.org/WAI/courses/foundations-course/",
  format: "Self-paced course",
  cost: "Free audit. Optional verified certificate costs extra.",
};
export const paths: Path[] = [
  {
    name: "Data analyst",
    skill: "Python and reporting",
    lessons: [
      {
        name: "Clean a dataset",
        action:
          "Create a table of five fictional equipment loans. Find duplicate IDs and label missing durations before calculating an average.",
        question: "A loan duration is blank. What should you do first?",
        choices: [
          "Record zero",
          "Flag the missing value",
          "Remove every short loan",
        ],
        correct: 1,
        why: "An unknown duration and a zero-day loan have different meanings.",
      },
      {
        name: "Summarise results",
        action:
          "Group loans by equipment type. Count unique requests and calculate the median wait in each group.",
        question:
          "Which measure best describes a typical wait of 2, 3, 3, 4 and 90 days?",
        choices: ["Median", "Maximum", "Sum"],
        correct: 0,
        why: "The median is 3 days and resists the influence of the 90-day outlier.",
      },
      {
        name: "Explain your findings",
        action:
          "Create a chart with named axes and units. Add the data table and write one conclusion plus a limitation.",
        question: "What helps a reader who cannot see the chart?",
        choices: [
          "More colours",
          "A decorative border",
          "A written takeaway and table",
        ],
        correct: 2,
        why: "A summary explains the insight and the table gives access to the values.",
      },
    ],
    project: "Equipment wait-time report",
    brief:
      "Use 20 fictional requests across Kanpur and Lucknow. Compare median wait times, explain one bottleneck and include a plain-text summary. Label the data as synthetic.",
    career:
      "Show the original table, your cleaning decisions and a conclusion. Explain how missing records might change it.",
    courses: [
      {
        title: "Harvard · CS50 Python",
        url: "https://cs50.harvard.edu/python/",
        proof: "https://cs50.harvard.edu/python/certificate/",
        format: "Lectures and practice",
        cost: "Free CS50 certificate for at least 70% on every problem and the final project. The edX verified credential is separate.",
      },
      {
        title: "OpenLearn · Presenting information",
        url: openLearn + "digital-computing/presenting-information",
        cost: statement,
        format: "Text and exercises",
      },
    ],
  },
  {
    name: "Web developer",
    skill: "HTML and interaction",
    lessons: [
      {
        name: "Structure a page",
        action:
          "Write an event page with one main heading, two sections and a link to registration.",
        question: "Which element should trigger a form submission?",
        choices: ["A clickable paragraph", "A button", "An image without text"],
        correct: 1,
        why: "A native submit button supports keyboard activation and identifies its role.",
      },
      {
        name: "Label a form",
        action:
          "Add a sign-up field with a visible label. Explain what to correct if the value is invalid.",
        question: "Which label stays available after someone types?",
        choices: [
          "A visible linked label",
          "Placeholder text",
          "A background image",
        ],
        correct: 0,
        why: "A linked label remains visible and gives the field a programmatic name.",
      },
      {
        name: "Test navigation",
        action:
          "Tab through your page, then use Shift+Tab. Confirm every control has a visible focus indicator.",
        question: "What should happen when a modal dialog closes?",
        choices: [
          "Reload the page",
          "Hide focus",
          "Return focus to the opener when available",
        ],
        correct: 2,
        why: "Restoring focus lets the user continue from their previous position.",
      },
    ],
    project: "Keyboard-friendly event signup",
    brief:
      "Build a small registration form for a campus meetup. Show errors and a success message without sending data. Demonstrate the entire flow with the keyboard.",
    career:
      "Publish a short test log with the steps you tried and a keyboard issue you fixed.",
    courses: [
      {
        title: "MDN · Getting started",
        url: "https://developer.mozilla.org/en-US/docs/Learn_web_development/Getting_started",
        format: "Written tutorials",
        cost: "Free reading. No certificate included.",
      },
      foundations,
    ],
  },
  {
    name: "Accessibility tester",
    skill: "Usability and testing",
    lessons: [
      {
        name: "Map the keyboard path",
        action:
          "Choose one demo task. Record Tab order, focus visibility and any control you cannot reach.",
        question: "Which test can reveal a keyboard trap?",
        choices: [
          "Check file size",
          "Navigate forward and backward with the keyboard",
          "Count images",
        ],
        correct: 1,
        why: "Attempting to enter and exit controls can expose trapped focus.",
      },
      {
        name: "Review accessible names",
        action:
          "Compare three visible control labels with their names in the browser accessibility tree.",
        question: "How should a purely decorative HTML image be described?",
        choices: ["Empty alt text", "Its filename", "A long description"],
        correct: 0,
        why: "An empty alt attribute lets assistive technology skip decorative images.",
      },
      {
        name: "Report and retest",
        action:
          "Write steps, expected and observed results, impact and a proposed fix. Retest after changing the example.",
        question: "An automated scan reports no issues. What comes next?",
        choices: [
          "Certify compliance",
          "Skip the keyboard test",
          "Test key tasks manually",
        ],
        correct: 2,
        why: "Automation misses many issues that require human judgement.",
      },
    ],
    project: "Campus portal accessibility review",
    brief:
      "Review a public registration flow without submitting a form. Document three checks with expected and actual behaviour. Include a retest plan.",
    career:
      "Bring a concise issue report to an interview. Distinguish what you tested from what remains unknown.",
    courses: [checks, foundations],
  },
  {
    name: "Project coordinator",
    skill: "Planning and teamwork",
    lessons: [
      {
        name: "Define a goal",
        action:
          "Write the purpose, audience and one measurable outcome for an inclusive workshop.",
        question: "Which is a measurable outcome?",
        choices: [
          "Make it better",
          "Send accessible materials to all registrants before Friday",
          "Work hard",
        ],
        correct: 1,
        why: "The output, audience and deadline can all be checked.",
      },
      {
        name: "Plan delivery",
        action:
          "List five tasks, assign one owner to each and mark dependencies. Include an access check before announcing the venue.",
        question:
          "A venue must be confirmed before printing invitations. What is the dependency?",
        choices: [
          "Venue confirmation",
          "Collecting feedback",
          "Closing the event",
        ],
        correct: 0,
        why: "The venue determines information needed on the invitation.",
      },
      {
        name: "Handle risks",
        action:
          "Record a captioning or venue risk, who will check it, and a practical backup plan.",
        question: "What makes a risk plan actionable?",
        choices: [
          "A longer title",
          "A colour alone",
          "An owner and a fallback",
        ],
        correct: 2,
        why: "Someone needs to know when to act and what to do.",
      },
    ],
    project: "Inclusive hackathon plan",
    brief:
      "Prepare a one-page schedule, volunteer assignments, an accessibility checklist and a backup plan for a Kanpur hackathon. Use fictional participants.",
    career:
      "Explain one trade-off you made and how you would collect feedback from participants.",
    courses: [
      {
        title: "OpenLearn · Project management",
        url:
          openLearn +
          "money-business/leadership-management/project-management-the-start-the-project-journey",
        format: "Reading and activities",
        cost: statement,
      },
      {
        title: "OpenLearn · Working in groups and teams",
        url:
          openLearn +
          "money-business/leadership-management/working-groups-and-teams",
        format: "Reading and activities",
        cost: statement,
      },
    ],
  },
];
export const mentors = [
  {
    name: "Ananya Rao",
    role: "Data analyst",
    tracks: [0],
    languages: ["Hindi", "English"],
    formats: ["Text chat", "Captioned video"],
    time: "18:00",
    focus: "Turn a spreadsheet into a clear portfolio report.",
  },
  {
    name: "Kabir Das",
    role: "Frontend engineer",
    tracks: [1, 2],
    languages: ["English"],
    formats: ["Text chat", "Audio"],
    time: "17:30",
    focus: "Debug keyboard navigation and accessible forms.",
  },
  {
    name: "Meera Shah",
    role: "Accessibility specialist",
    tracks: [2, 1],
    languages: ["Hindi", "English"],
    formats: ["Captioned video", "Text chat"],
    time: "11:00",
    focus: "Practise a usability review and write useful issue reports.",
  },
  {
    name: "Noor Ali",
    role: "Community organiser",
    tracks: [3],
    languages: ["Hindi", "English"],
    formats: ["Audio", "Text chat"],
    time: "16:00",
    focus: "Plan an inclusive event and coordinate volunteers.",
  },
  {
    name: "Dev Iyer",
    role: "Analytics lead",
    tracks: [0, 3],
    languages: ["English"],
    formats: ["Audio", "Captioned video"],
    time: "10:30",
    focus: "Choose success measures and communicate project results.",
  },
];
export const goals = [
  "Plan my next step",
  "Review my project",
  "Practise an interview",
];
export const paceOptions = [
  "1 hour per week",
  "3 hours per week",
  "5 hours per week",
];
