// Access policy, required strings and optional strings. The API never accepts an owner.
export const models = {
  Profile: ["private", "alias", "city language education career reading"],
  Post: ["review", "title body topic", "region"],
  Comment: ["review", "postId body", "parentId"],
  HelpRequest: ["review", "category city body", "region"],
  VolunteerResponse: ["private", "requestId body", ""],
  EquipmentListing: [
    "review",
    "title category city condition",
    "description availability",
  ],
  EquipmentReservation: ["private", "listingId start end", ""],
  RentalRequest: ["private", "listingId start end", "message"],
  Scheme: ["staff", "title url summary", "region"],
  Scholarship: ["staff", "title url summary", "deadline"],
  Job: ["staff", "title organization url", "city deadline"],
  Internship: ["staff", "title organization url", "city deadline"],
  Institution: ["staff", "title city url", "summary"],
  Event: ["staff", "title city start url", "end"],
  Mentor: ["review", "alias topic", "language"],
  MentorshipRequest: ["private", "mentorId topic", "message"],
  SavedResource: ["private", "resourceId", "title"],
  Notification: ["system", "title body", "resourceId"],
  OpportunitySubmission: ["queue", "title url summary", "deadline"],
  AccessibilityReport: ["queue", "title city body", ""],
  CrawlerSource: ["system", "title url", "license"],
  CrawlerRun: ["system", "sourceId start outcome", "end"],
  ModerationReport: ["queue", "resourceId reason", "body"],
};
export function fields(s) {
  return s.split(" ").filter(Boolean);
}
export function schema(registry = models) {
  const entries = Object.entries(registry);
  return [
    "enum Kind { " + Object.keys(registry).join(" ") + " }",
    "type Entry { id: ID! kind: Kind! created: AWSDateTime! state: String! data: AWSJSON! }",
    "type Page { items: [Entry!]! nextToken: String }",
    "type Query { mine(kind: Kind!, limit: Int, nextToken: String): Page! shared(kind: Kind!, limit: Int, nextToken: String): Page! queue(kind: Kind!, limit: Int, nextToken: String): Page! }",
    ...entries.map(
      ([k, [, required, optional]]) =>
        "input " +
        k +
        "Input { " +
        [
          ...fields(required).map((f) => f + ": String!"),
          ...fields(optional).map((f) => f + ": String"),
        ].join(" ") +
        " }",
    ),
    "type Mutation { " +
      entries
        .filter(([, v]) => v[0] !== "system")
        .map(([k]) => "create" + k + "(data: " + k + "Input!): Entry!")
        .join(" ") +
      " decide(kind: Kind!, id: ID!, approve: Boolean!): Entry! removeMine(kind: Kind!, id: ID!): Entry! }",
  ].join("\n");
}
