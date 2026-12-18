import {
  Gamepad2,
  Library,
  BookOpenCheck,
  LayoutDashboard,
  Compass,
  ChartNoAxesColumnIncreasing,
  Users,
  Sparkles,
  Accessibility,
  HandHeart,
  TrainFront,
  MapPin,
  GraduationCap,
  BriefcaseBusiness,
  Route,
  MessagesSquare,
  Landmark,
  BookOpen,
  CalendarDays,
  Scale,
  Wrench,
  Bookmark,
  Bell,
  CircleUser,
  Settings,
  Heart,
  Building2,
  Shield,
  HelpingHand,
  type LucideIcon,
} from "lucide-react";
export type Item = [string, string, LucideIcon, string];
export const groups: [string, Item[]][] = [
  [
    "Home",
    [
      ["dashboard", "Dashboard", LayoutDashboard, "Your support overview"],
      [
        "chat",
        "Support chat",
        MessagesSquare,
        "Ask a question by voice or text and find human support.",
      ],
      [
        "academy",
        "Sign language & Braille",
        BookOpenCheck,
        "Watch Indian Sign Language lessons and practise the Braille alphabet.",
      ],
      [
        "guides",
        "Resource library",
        Library,
        "Find government websites, jobs and scheme articles, and AI tools.",
      ],
      [
        "games",
        "Learning games",
        Gamepad2,
        "Play Braille and memory games without a timer.",
      ],
      [
        "match",
        "Scheme & job finder",
        Compass,
        "Compare eligibility rules and find jobs that fit your skills.",
      ],
      [
        "impact",
        "My impact",
        ChartNoAxesColumnIncreasing,
        "Check your completed activities and contributions.",
      ],
      [
        "opportunities",
        "Opportunity Hub",
        BriefcaseBusiness,
        "Find jobs, scholarships, programmes and events.",
      ],
      [
        "community",
        "Community",
        Users,
        "Ask questions and share local knowledge with peers and caregivers.",
      ],
      [
        "ai",
        "AbilitiAI",
        Sparkles,
        "Describe what you need in your language and explore possible matches.",
      ],
    ],
  ],
  [
    "Support and mobility",
    [
      [
        "equipment",
        "Assistive Equipment",
        Accessibility,
        "Find wheelchairs, white canes and other aids to borrow or rent nearby.",
      ],
      [
        "assistance",
        "Request Assistance",
        HandHeart,
        "Request help and choose what to share with a volunteer.",
      ],
      [
        "travel",
        "Accessible Travel",
        TrainFront,
        "Check railway concessions and request journey assistance through official channels.",
      ],
      [
        "map",
        "Accessibility Map",
        MapPin,
        "Check reports of ramps, accessible toilets and lifts.",
      ],
      [
        "volunteers",
        "Volunteer Network",
        HelpingHand,
        "Offer local support with consent.",
      ],
      [
        "caregivers",
        "Caregiver Support",
        Heart,
        "Coordinate shared reminders and care with permission.",
      ],
    ],
  ],
  [
    "Education and career",
    [
      [
        "education",
        "Colleges and Education",
        GraduationCap,
        "Compare campus accessibility, admission policies and fee support.",
      ],
      [
        "jobs",
        "Jobs and Internships",
        BriefcaseBusiness,
        "Discover inclusive employers, internships and recruitment fairs.",
      ],
      [
        "learning",
        "Learning Roadmap",
        Route,
        "Set a learning goal and track your progress.",
      ],
      [
        "mentors",
        "Mentorship",
        MessagesSquare,
        "Meet mentors and plan your next learning or career step.",
      ],
    ],
  ],
  [
    "Resources",
    [
      [
        "schemes",
        "Government Schemes",
        Landmark,
        "Explore benefits, eligibility and application steps from official sources.",
      ],
      [
        "scholarships",
        "Scholarships",
        BookOpen,
        "Compare education funding and check current notices on official portals.",
      ],
      [
        "events",
        "Events and Camps",
        CalendarDays,
        "Find equipment camps, workshops and competitions.",
      ],
      [
        "rights",
        "Disability Rights",
        Scale,
        "Find official grievance channels and legal support.",
      ],
      [
        "tools",
        "Accessibility Tools",
        Wrench,
        "Read text aloud or show large messages in Hindi and English.",
      ],
    ],
  ],
  [
    "Account",
    [
      ["saved", "Saved Resources", Bookmark, "Return to your bookmarks."],
      [
        "notifications",
        "Notifications",
        Bell,
        "Review updates and deadline reminders.",
      ],
      [
        "profile",
        "Profile",
        CircleUser,
        "Manage your interests and personal information.",
      ],
      [
        "settings",
        "Accessibility Settings",
        Settings,
        "Customize your reading experience.",
      ],
    ],
  ],
  [
    "Organization and admin",
    [
      [
        "organizations",
        "Organization Portal",
        Building2,
        "Publish resources as an approved organization.",
      ],
      [
        "admin",
        "Administration",
        Shield,
        "Review reports and verify resources with authorized access.",
      ],
    ],
  ],
];
export const items = groups.flatMap(([, entries]) => entries);
export const findItem = (id: string) => items.find(([key]) => key === id);
