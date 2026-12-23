import feed from "./feed.json";
export type Source = [string, string];
export type Campus = {
  id: string;
  title: string;
  name: string;
  city: string;
  courses: string;
  access: string;
  fees: string;
  admission: string;
  sources: Source[];
};
export const campuses: Campus[] = [
  {
    id: "aitd",
    title: "Dr. AITD",
    name: "Dr. Ambedkar Institute of Technology for Divyangjan",
    city: "Kanpur",
    courses:
      "B.Tech and diploma programmes, including engineering and architecture assistantship options.",
    admission:
      "Check JEE Main and current UP counselling for first-year B.Tech. For diplomas, the institute lists the state joint entrance test, domicile conditions and at least 40% permanent physical disability. Check the current brochure before applying. The diploma restriction does not describe B.Tech admissions.",
    access:
      "The institute lists separate on-campus diploma hostels with wheelchair ramps. Its degree page for housing describes off-campus arrangements for first-year students only. Confirm transport, room access and vacancies with the warden.",
    fees: "A current blanket fee waiver could not be confirmed. Ask for a written breakdown of tuition, exam, hostel and mess charges for your programme.",
    sources: [
      ["Degree admissions", "https://aitd.ac.in/academic_pro_degree.aspx"],
      ["Diploma criteria", "https://aitd.ac.in/academic_pro_diploma.aspx"],
      ["Hostel arrangements", "https://aitd.ac.in/student_hostel.aspx"],
      ["Institute notices", "https://aitd.ac.in/"],
    ],
  },
  {
    id: "dsmnru",
    title: "DSMNRU",
    name: "Dr. Shakuntala Misra National Rehabilitation University",
    city: "Lucknow",
    courses:
      "Undergraduate and postgraduate programmes, including commerce and law.",
    admission:
      "Use the relevant CUET or non-CUET route in the admission notice. Check subject requirements and counselling dates for your programme.",
    access:
      "The UG prospectus describes hostels for both boys and girls and attendant support for students with disabilities. Ask about allotment, individual support and accessible bathrooms before travel.",
    fees: "The 2026–27 prospectus lists ₹4,105 for B.Com and ₹5,305 for B.Com LLB (Hons.) in the Divyang first-semester column. These figures cover only the named courses and semester. Confirm additional charges.",
    sources: [
      ["Admissions and counselling", "https://www.dsmnru.ac.in/"],
      [
        "UG prospectus 2026–27 (PDF)",
        "https://www.dsmnru.ac.in/Document26/Admission2026/Notices2026/UGProspectus26-27_22052026.pdf",
      ],
    ],
  },
  {
    id: "iitk",
    title: "IIT Kanpur",
    name: "Indian Institute of Technology Kanpur",
    city: "Kanpur",
    courses: "Undergraduate engineering and technology programmes.",
    admission:
      "Follow the JEE Advanced route for regular B.Tech admissions. Review the current eligibility and seat allocation instructions.",
    access:
      "IIT Kanpur lists ramps, elevators, requests for mobility support and possible hostel floor preferences. Confirm the route between your assigned room, labs and classrooms.",
    fees: "The orientation FAQ lists a tuition exemption for the PwD category with documentation. Budget separately for other institute, hostel and mess charges.",
    sources: [
      ["B.Tech admissions", "https://www.iitk.ac.in/dis/b-tech-admission"],
      [
        "Campus support",
        "https://www.iitk.ac.in/pwd/index.php/non-academic-support",
      ],
      [
        "Tuition FAQ",
        "https://iitk.ac.in/counsel/cmhw/pages/orientation-faqs.php",
      ],
    ],
  },
];
export type Channel = {
  id: string;
  title: string;
  kind: string;
  area: string;
  description: string;
  sources: Source[];
  deadline?: string;
  reserved?: boolean;
  imported?: string;
  provider?: string;
};

export type Batch = {
  date: string;
  items: { id: string; title: string; area: string; url: string }[];
};
export const fromBatches = (batches: Record<string, Batch>): Channel[] =>
  Object.entries(batches).flatMap(([provider, batch]) =>
    batch.items.map((item): Channel => ({
      id: item.id,
      title: item.title,
      provider,
      imported: batch.date,
      kind:
        provider === "Eyeway" ? "Disability employment" : "Employer listings",
      area: provider + " · " + item.area,
      description:
        provider === "Eyeway"
          ? "Disability-focused notice. Check the original recruitment advertisement for reservations, amendments and closing dates."
          : "General opening. Confirm accommodations, eligibility and current availability with the employer.",
      sources: [
        [
          provider === "Eyeway"
            ? "Read Eyeway notice"
            : "View on " + provider + " job board",
          item.url,
        ],
      ],
    })),
  );
export const imported = fromBatches(feed);
export const channels: Channel[] = [
  {
    id: "swaraj",
    title: "SwarajAbility · Youth4Jobs",
    kind: "Disability employment",
    area: "India",
    description:
      "Search disability-inclusive jobs and job-linked training. Candidate sign-in may be required.",
    sources: [
      ["Candidate portal", "https://portal.swarajability.org/candidate-login"],
      ["Youth4Jobs", "https://youth4jobs.org/"],
    ],
  },
  {
    id: "enable",
    title: "EnAble India",
    kind: "Disability employment",
    area: "India",
    description:
      "Explore training and employment support for jobseekers with disabilities.",
    sources: [
      [
        "Wage employment",
        "https://www.enableindia.org/livelihood/wage-employment/",
      ],
    ],
  },
  ...imported,
  {
    id: "epi",
    title: "Graduate Apprentice",
    kind: "Apprenticeships",
    area: "Engineering Projects (India) · Chennai or regional sites",
    description:
      "One training position. The notice lists Civil, Electrical and Mechanical engineering and at least 55% marks. Verify the exact discipline, age and graduation conditions. Use Annexure I and the email submission instructions in the notice.",
    deadline: "2026-12-28T17:30:00+05:30",
    sources: [
      [
        "EPIL notice and application (PDF)",
        "https://epi.gov.in/admin/image/1796705042_07122026_GRADUATE_APPRENTICE_ADVT_DT_07.12.2026.pdf",
      ],
    ],
  },
  {
    id: "upsc",
    reserved: true,
    title: "Assistant Legislative Counsel",
    kind: "Government",
    area: "UPSC · 15/2026",
    description:
      "Vacancy 26121501212. One of eight posts is reserved for eligible candidates with blindness or low vision under PwBD category (a). A law qualification and relevant experience are required. Check the full suitability table. Previous applicants must apply afresh.",
    deadline: "2027-01-01T18:00:00+05:30",
    sources: [
      [
        "Read UPSC notice (PDF)",
        "https://upsc.gov.in/uploads/2026/12/AdvtNo-15-2026-Engl-111226.pdf",
      ],
      ["UPSC online portal", "https://upsconline.nic.in/"],
    ],
  },
  {
    id: "tmc",
    title: "Multiskilled hospital support",
    kind: "Government",
    area: "Tata Memorial Centre · Mumbai",
    description:
      "TMC/AD/183/2026 covers ward boy and ayah roles. SSC or equivalent and at least one year of relevant experience are specified. Review the age correction and role requirements. This is a general recruitment notice.",
    deadline: "2026-12-31T17:30:00+05:30",
    sources: [
      [
        "TMC notice and corrigendum",
        "https://tmc.gov.in/postmaster/Details?adv=OsX5lpDriRD7SpubuG+Bjg%3D%3D",
      ],
    ],
  },
  {
    id: "daksh",
    title: "Divyangjan Rozgar Setu",
    kind: "Disability employment",
    area: "India · PM-DAKSH",
    description:
      "Explore the disability employment service and training partners. Check individual listings for location, accessibility and current dates.",
    sources: [
      ["PM-DAKSH portal", "https://pmdaksh.depwd.gov.in/login"],
      [
        "Department overview",
        "https://depwd.gov.in/en/pm-daksh-depwd-lanuched/",
      ],
    ],
  },
  {
    id: "aicte",
    title: "AICTE National Internship Portal",
    kind: "Internships",
    area: "India",
    description:
      "Search by field, location or stipend. Open the individual posting to check the work arrangement, closing date and eligibility.",
    sources: [["Find internships", "https://internship.aicte-india.org/"]],
  },
  {
    id: "remote",
    title: "Remote and hybrid internships",
    kind: "Work from home",
    area: "AICTE · India",
    description:
      "Start with the remote filter. Check attendance requirements, equipment and working hours before you apply. A hybrid role can require travel.",
    sources: [
      [
        "Browse remote internships",
        "https://internship.aicte-india.org/internships?mode=Remote",
      ],
    ],
  },
  {
    id: "nats",
    title: "National Apprenticeship Training Scheme",
    kind: "Apprenticeships",
    area: "NATS 2.0 · India",
    description:
      "Graduate and diploma holders can check student enrolment, qualification and prior training rules. Check the employer notice for eligible branches. Portal access could not be confirmed during review.",
    sources: [
      ["Student enrolment portal", "https://nats.education.gov.in/"],
      [
        "Student manual (PDF)",
        "https://boatwr.education.gov.in/wp-content/uploads/2023/08/student_manual.pdf",
      ],
    ],
  },
  {
    id: "mela",
    title: "UP Rojgaar Sangam",
    kind: "Rozgar Mela",
    area: "Uttar Pradesh",
    description:
      "Use the active mela calendar to check district events. Confirm registration, venue access, interview format and dates with the organiser before travelling.",
    sources: [
      ["Active Rojgaar Mela", "https://rojgaarsangam.up.gov.in/RojgaarMela"],
      ["UP employment portal", "https://rojgaarsangam.up.gov.in/"],
    ],
  },
  {
    id: "ncs",
    title: "National Career Service job fairs",
    kind: "Rozgar Mela",
    area: "India",
    description:
      "Check local and online recruitment events. Look specifically for the jobseeker participation dates, which can differ from employer dates.",
    sources: [["NCS job fair calendar", "https://ncs.gov.in/job-fair-list"]],
  },
  {
    id: "ms",
    title: "Microsoft India careers",
    kind: "Private employers",
    area: "India",
    description:
      "Explore India vacancies and the separate neurodiversity hiring programme. Check whether a specific role or location participates before applying.",
    sources: [
      [
        "India jobs",
        "https://careers.microsoft.com/v2/global/en/locations/india.html",
      ],
      [
        "Neurodiversity programme",
        "https://careers.microsoft.com/v2/global/en/neurodiversity.html",
      ],
    ],
  },
  {
    id: "amazon",
    title: "Amazon India careers",
    kind: "Private employers",
    area: "India",
    description:
      "Search for work from home openings. Confirm permitted states, shifts and any on-site days in each listing. Consult the accommodations page for interview or onboarding support.",
    sources: [
      [
        "Search India roles",
        "https://www.amazon.jobs/en/search?base_query=work+from+home&country%5B%5D=IND",
      ],
      [
        "Hiring accommodations",
        "https://amazon.jobs/content/en/how-we-hire/accommodations",
      ],
    ],
  },
];
export const applicationSteps = [
  "Shortlisted by me",
  "Preparing",
  "Applied",
  "Interview",
  "Offer",
  "Closed",
];
export const reviewDate = "13 Dec 2026";
export function deadlineLabel(iso: string, now = Date.now()) {
  const end = Date.parse(iso);
  const date = new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  }).format(end);
  return (now >= end ? "Deadline passed · " : "Apply by ") + date + " IST";
}

export function inFeed(c: Channel, now: number) {
  const end =
    c.provider === "Eyeway" &&
    c.area.match(/Reported closing date (\d{4}-\d{2}-\d{2})$/);
  return (
    c.provider !== "Eyeway" ||
    (!!end && now < Date.parse(end[1] + "T23:59:59.999+05:30"))
  );
}
