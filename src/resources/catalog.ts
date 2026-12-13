export const reviewed = "2026-12-13";
export const stages = [
  "Classes 9–10",
  "Classes 11–12",
  "Diploma or degree",
  "Postgraduate",
];
export type Resource = {
  id: string;
  title: string;
  category:
    | "Identity"
    | "Equipment"
    | "Pension"
    | "Scholarships"
    | "Training"
    | "Travel"
    | "Rights";
  benefit: string;
  eligibility: string;
  documents: string[];
  steps: string[];
  sources: [string, string][];
  action: [string, string];
  region?: string;
  levels?: string[];
  income?: number;
  warning?: string;
};
const dep = "https://depwd.gov.in/en/";
const [school, senior, degree, pg] = stages;
function scholarship(
  id: string,
  title: string,
  levels: string[],
  income: number,
  benefit: string,
  slug: string,
): Resource {
  return {
    id,
    title,
    levels,
    income,
    category: "Scholarships",
    benefit,
    eligibility:
      levels.join(" or ") +
      (id === "top" ? " at a notified institution." : ".") +
      " Indian students with at least 40% benchmark disability and annual family income up to ₹" +
      income.toLocaleString("en-IN") +
      ". Check restrictions on concurrent stipends or scholarships and family limits.",
    documents: [
      "UDID card",
      "Aadhaar card",
      "Check the current notice for income, enrolment and bank evidence.",
    ],
    steps: [
      "Check the current session and deadline on the National Scholarship Portal (NSP).",
      "Complete one-time registration or sign in. Choose the disability scholarship for your course.",
      "Submit through NSP and follow up with your institution for verification.",
    ],
    sources: [["DEPwD student guide", dep + slug + "/"]],
    action: ["Check NSP applications", "https://scholarships.gov.in/Students"],
  };
}
export const resources: Resource[] = [
  {
    id: "udid",
    category: "Identity",
    title: "UDID card and disability certificate",
    benefit:
      "Get a nationally recognised disability record or digitise an existing paper certificate.",
    eligibility:
      "Indian citizens with a disability recognised under the RPwD Act. A legal guardian may apply for a minor or someone unable to apply independently.",
    documents: [
      "Recent passport photo and signature or thumbprint",
      "Identity and residence proof. Check Aadhaar requirements for your age.",
      "Relevant medical records and any existing certificate",
    ],
    steps: [
      "Register on the UDID portal and select the certificate and card application.",
      "Enter your details on the official site, attach records and submit. Follow the medical authority’s assessment instructions.",
      "Keep the application number to check progress.",
    ],
    sources: [
      ["DEPwD application guide", dep + "udid-scheme/"],
      ["Identity requirements", dep + "unique-disability-id-udid/"],
    ],
    action: ["Open UDID portal", "https://www.swavlambancard.gov.in/"],
  },
  {
    id: "pension",
    category: "Pension",
    region: "Uttar Pradesh",
    title: "UP Divyang pension",
    warning:
      "The application portal could not be checked directly. If it does not load, use the district guide below or contact your district disability welfare office.",
    benefit:
      "Recurring financial assistance for eligible Uttar Pradesh residents.",
    eligibility:
      "UP domicile, age 18 or older, at least 40% disability and no other pension. The state notice lists annual income ceilings of ₹46,080 rural and ₹56,460 urban. Confirm the current ceiling and local requirements with your district.",
    documents: [
      "Disability and income certificates",
      "Aadhaar, bank passbook and photo",
      "Confirm local residence, age and any category evidence with the district office.",
    ],
    steps: [
      "Check eligibility with your own district. The state notice takes priority here because one district checklist reverses the rural and urban figures.",
      "On the UP pension portal, select the Divyang pension service.",
      "Check the district checklist before registering. Submit your application and keep its reference for tracking.",
    ],
    sources: [
      [
        "District application guide (English)",
        "https://mau.nic.in/en/service/application-for-disability-grant-disability-pension/",
      ],
      [
        "UP government notice (Hindi PDF)",
        "https://information.up.gov.in/admin/UploadDocument/OtherPress/compressed_130220260419012.pdf",
      ],
      [
        "District eligibility (Hindi)",
        "https://ambedkarnagar.nic.in/hi/दिव्यांगजन-सशक्तीकरण-विभ/",
      ],
      [
        "Hamirpur document list",
        "https://hamirpur.nic.in/hi/handicap-welfare-department/",
      ],
    ],
    action: ["Open UP pension portal", "https://sspy-up.gov.in/"],
  },
  {
    id: "adip",
    category: "Equipment",
    title: "ADIP assistive devices",
    benefit:
      "Help towards the cost of approved aids through an implementing agency.",
    warning:
      "The cited approval runs through 31 March 2026. Later continuation and current intake are unconfirmed. Ask the agency before applying.",
    eligibility:
      "Published criteria include Indian citizenship, disability of at least 40% and monthly income up to ₹30,000. For the same purpose, the usual gap since earlier aid is three years, or one year for children under 18.",
    documents: [
      "UDID or enrolment number with disability certificate",
      "Aadhaar and address proof",
      "Income certificate or accepted alternative",
    ],
    steps: [
      "Confirm current intake with an agency listed on ARJUN.",
      "If available, choose Beneficiary Registration, select the agency and upload the requested records. Keep the confirmation.",
    ],
    sources: [
      ["ARJUN eligibility and documents", "https://adip.depwd.gov.in/faqs"],
      ["DEPwD approval period", dep + "adip/"],
    ],
    action: ["Check ARJUN portal", "https://adip.depwd.gov.in/"],
  },
  scholarship(
    "pre",
    "Pre-matric scholarship",
    [school],
    250000,
    "Book grant, disability allowance and monthly support for students in classes 9 and 10.",
    "scholership-schemes-pre-matric",
  ),
  scholarship(
    "post",
    "Post-matric scholarship",
    [senior, degree, pg],
    250000,
    "Support for tuition or admission fees, books and disability-related expenses after class 10.",
    "scholarship-post-matric",
  ),
  scholarship(
    "top",
    "Top Class education support",
    [degree, pg],
    800000,
    "Tuition and admission fee support for students at notified institutions. Check applicable caps.",
    "scholarship-top-class-fellowship",
  ),
  {
    id: "iitk",
    category: "Scholarships",
    region: "IIT Kanpur",
    levels: [degree],
    title: "IIT Kanpur tuition exemption",
    benefit:
      "The institute’s orientation FAQ lists a full tuition waiver for PwD students. Hostel, mess and other charges may still apply.",
    eligibility:
      "Students admitted to IIT Kanpur under the applicable PwD category. Confirm your entry year and programme with the institute.",
    documents: [
      "PwD category certificate. Check the current reporting checklist for additional records.",
    ],
    steps: [
      "Review your programme’s fee circular and category on the admission record.",
      "If tuition is still charged, contact the institute before the fee deadline to confirm documentation.",
    ],
    sources: [
      [
        "IIT Kanpur orientation FAQ",
        "https://iitk.ac.in/counsel/cmhw/pages/orientation-faqs.php",
      ],
    ],
    action: ["Visit IIT Kanpur", "https://www.iitk.ac.in/"],
  },
  {
    id: "skill",
    category: "Training",
    title: "PM-DAKSH disability skill training",
    benefit: "Explore job skills courses with participating training partners.",
    eligibility:
      "The department FAQ lists Indian citizens aged 15–59 with at least 40% certified disability and no other Government of India sponsored skill course in the preceding two years. Check the course notice for cut-off dates.",
    documents: [
      "Disability certificate",
      "UDID or enrolment number",
      "Check the batch notice for age and course prerequisites.",
    ],
    steps: [
      "Select the candidate route on PM-DAKSH and register.",
      "Look for a training provider and confirm the batch dates, entry criteria and accessibility before enrolling.",
    ],
    sources: [
      ["Training eligibility", dep + "faqs-3/"],
      ["Programme guidance", dep + "skill-development-of-pwds/"],
    ],
    action: ["Open PM-DAKSH", "https://pmdaksh.depwd.gov.in/login"],
  },
  {
    id: "rail",
    category: "Travel",
    title: "Railway Divyangjan ID and fare concessions",
    benefit:
      "An approved Railway ID supports concessional bookings. Discounts depend on the travel class, category and escort rules.",
    eligibility:
      "Railway definitions cover blindness, combined total hearing and speech impairment, and specified orthopaedic, paraplegic or intellectual disabilities requiring an escort. A UDID alone does not establish eligibility.",
    documents: [
      "Prescribed concession certificate or qualifying UDID under railway rules",
      "Photo, date of birth evidence, address and photo ID",
      "Disability certificate if requested",
    ],
    steps: [
      "Check the category rules before choosing a train.",
      "Register on the Divyangjan ID portal and apply for a concession card. Upload the applicable evidence.",
      "After approval check the concession and escort fare through IRCTC or a reservation counter before paying.",
    ],
    sources: [
      [
        "Railway eligibility and instructions",
        "https://scr.indianrailways.gov.in/ministry/our-division/preview/1655",
      ],
      [
        "Concession table (PDF)",
        "https://nfr.indianrailways.gov.in/railwayboard/uploads/directorate/traffic_comm/Comm_Cir_2025/ANNEXURE-1-01_06_2025.pdf",
      ],
      [
        "Application manual (PDF)",
        "https://ecr.indianrailways.gov.in/ecr-view/HQ/Head%20Quarter/DivyangjanManual.pdf",
      ],
    ],
    action: [
      "Open Railway ID portal",
      "https://divyangjanid.indianrail.gov.in/",
    ],
  },
  {
    id: "ccpd",
    category: "Rights",
    title: "Disability rights complaint",
    benefit:
      "Raise a rights complaint with the Chief Commissioner for Persons with Disabilities (CCPD).",
    eligibility:
      "An affected person with a disability or their authorised representative. Check central jurisdiction first. State and local authority matters should be directed to the relevant State Commissioner.",
    documents: [
      "Disability certificate",
      "Supporting records under Rule 38, including evidence of the issue",
      "Authorisation if acting for someone else",
    ],
    steps: [
      "Check the CCPD jurisdiction FAQ. Identify the organisation and describe what happened and what remedy you seek.",
      "Submit the complaint and evidence through the official court portal and retain the reference.",
    ],
    sources: [
      ["CCPD jurisdiction", "https://ccpd.nic.in/faqs/"],
      [
        "Filing instructions",
        "https://ccpd.nic.in/learn-how-to-register-a-complaint/",
      ],
    ],
    action: ["Open CCPD court", "https://ccpdcourt.gov.in/"],
  },
  {
    id: "grievance",
    category: "Rights",
    title: "Public service grievance (CPGRAMS)",
    benefit:
      "Ask the Department of Empowerment of Persons with Disabilities to review a service problem.",
    eligibility:
      "Citizens with a grievance about the department’s public services. Check portal exclusions before filing.",
    documents: [
      "The department lists no universal document checklist. Prepare your reference number and relevant correspondence if available.",
    ],
    steps: [
      "Use the government grievance portal to register or sign in. Select the relevant department.",
      "Describe the service issue, include relevant evidence and save the registration number.",
    ],
    sources: [["DEPwD grievance guidance", dep + "public-grievance/"]],
    action: ["Open CPGRAMS", "https://pgportal.gov.in/"],
  },
  {
    id: "legal",
    category: "Rights",
    title: "Free legal aid through NALSA",
    benefit:
      "Request legal advice or representation through a legal services authority.",
    eligibility:
      "Disability is a qualifying category for free legal services. The authority reviews each request.",
    documents: [
      "Proof of identity",
      "Relevant certificate or affidavit establishing eligibility",
      "Case documents where applicable",
    ],
    steps: [
      "Use the online application link on the legal aid page or approach the District Legal Services Authority.",
      "Describe the legal issue, provide the requested proof and retain the application reference.",
    ],
    sources: [
      ["NALSA eligibility and documents", "https://nalsa.gov.in/faqs/"],
    ],
    action: [
      "Find the legal aid application",
      "https://nalsa.gov.in/legal-aid/",
    ],
  },
  {
    id: "madad",
    category: "Travel",
    title: "RailMadad journey assistance",
    benefit:
      "Raise a train-related accessibility issue or request assistance from Indian Railways.",
    eligibility:
      "Passengers with a train journey to report. This channel does not reserve equipment or guarantee assistance.",
    documents: [
      "Mobile number for OTP verification",
      "PNR or UTS and train details as applicable",
      "Incident date and description. Supporting file if needed.",
    ],
    steps: [
      "Open the official form, verify your mobile number and confirm your journey.",
      "Select the relevant issue, enter details and submit. Keep a copy of the acknowledgement.",
    ],
    sources: [
      [
        "Indian Railways train form",
        "https://railmadad.indianrailways.gov.in/madad/final/ComplaintOnTrain.jsp",
      ],
    ],
    action: ["Visit RailMadad", "https://railmadad.indianrailways.gov.in/"],
  },
];
