export const features = [
  "Step-free entry",
  "Ramp",
  "Lift",
  "Accessible toilet",
  "Accessible parking",
];
export const cities = ["Kanpur", "Lucknow"];
const types = [
  "Equipment provider",
  "Hospital",
  "College",
  "Public space",
  "NGO",
  "Public transport",
];
const positions = [
  [22, 23],
  [65, 17],
  [81, 49],
  [49, 43],
  [18, 72],
  [61, 79],
];
// All coordinates are percentages on a fictional neighbourhood diagram.
export const places = [
  [
    "Willow Mobility Centre",
    "Orchard Hospital",
    "Riverbend College",
    "Meadow Hall",
    "Sunrise Support Centre",
    "Lakeview Station",
  ],
  [
    "Cedar Aid Centre",
    "Brookside Hospital",
    "Lotus College",
    "Garden Plaza",
    "Bridge Foundation",
    "Mill Station",
  ],
].flatMap((names, c) =>
  names.map((name, i) => {
    const position = (i + 2 * c) % 6;
    const [x, y] = positions[position];
    const flags = ["0134", "01234", "0123", "014", "13", "0234"][i];
    return {
      name,
      id: c * 6 + i,
      city: cities[c],
      type: types[i],
      x,
      y,
      distance: Math.round(Math.hypot(x - 50, y - 60) * 6) / 100,
      access: features.filter((_, j) => flags.includes(String(j))),
      note: [
        "Ramp at the side gate. Ask for the wide counter.",
        "Use the main lobby lift to reach reception.",
        "The east entrance has a ramp to the lecture hall.",
        "Level path from the parking area to the hall.",
        "Ramp reaches the yard. A step remains at reception.",
        "Lift connects the concourse and platform.",
      ][i],
    };
  }),
);
export const events = (
  [
    [
      "Wheelchair and cane distribution",
      "Equipment camp",
      0,
      "Try mobility aids and practise adjusting the fit with a facilitator.",
      "10:00",
      "Hindi interpretation",
    ],
    [
      "Inclusive hiring · Rojgaar Mela",
      "Employment fair",
      8,
      "Meet recruiters and practise requesting interview accommodations.",
      "11:30",
      "Quiet interview room",
    ],
    [
      "Build for access",
      "Hackathon",
      2,
      "Prototype a keyboard-friendly campus directory with a team.",
      "09:00",
      "Live captions",
    ],
    [
      "Adaptive sports meet",
      "Sports",
      9,
      "Explore seated games and team competitions.",
      "15:00",
      "Seated activities",
    ],
    [
      "Scholarship application clinic",
      "Scholarships",
      4,
      "Practise filling out a sample scholarship form.",
      "14:00",
      "Large print",
    ],
    [
      "Mobility and rehabilitation day",
      "Rehabilitation camp",
      7,
      "Explore rehabilitation services and assistive devices.",
      "10:30",
      "Sign language",
    ],
    [
      "Inclusive arts festival",
      "Culture",
      3,
      "Join a storytelling circle and open stage.",
      "16:00",
      "Audio description",
    ],
    [
      "Access awareness walk",
      "Awareness",
      10,
      "Learn how to record barriers around a neighbourhood.",
      "08:00",
      "Rest stops",
    ],
    [
      "Accessible documents lab",
      "Workshop",
      2,
      "Create a structured document and test its reading order.",
      "12:00",
      "Live captions",
    ],
    [
      "Free mobility aid distribution",
      "Equipment camp",
      6,
      "Explore wheelchairs and walking aids at demonstration stations.",
      "10:00",
      "Sign language",
    ],
  ] as const
).map(([name, type, venue, detail, time, support], i) => {
  const date = "2027-01-" + String(2 + i * 3).padStart(2, "0");
  return {
    id: i,
    name,
    type,
    place: places[venue],
    detail,
    time,
    support,
    date,
    start: Date.parse(date + "T" + time + ":00+05:30"),
  };
});
