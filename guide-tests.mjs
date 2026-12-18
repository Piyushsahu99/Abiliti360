import assert from "node:assert/strict";
import { rank, topics } from "./src/support/guide.ts";
import { resources } from "./src/resources/catalog.ts";
const cases = [
  ["verify my profile", "trust"],
  ["डिजिलॉकर", "trust"],
  ["community badge", "trust"],
  ["I need a volunteer", "volunteer"],
  ["I want to volunteer", "offer"],
  ["मुझे स्वयंसेवक बनना है", "offer"],
  ["How do I find a train ticket discount?", "rail"],
  ["scholrship", "fund"],
  ["मुझे पढ़ाई के लिए आर्थिक मदद चाहिए", "fund"],
  ["padhai ke liye paise", "fund"],
  ["How do I get a UDID card?", "identity"],
  ["Kanpur mein wheelchair aur scheme", "equipment"],
  ["मुझे नौकरी चाहिए", "work"],
  ["work from home", "work"],
  ["training", "skill"],
  ["ADIP", "aid"],
  ["engineering institute", "college"],
  ["सरकारी योजना", "schemes"],
  ["what's the weather?", undefined],
  ["", undefined],
];
for (const [question, id] of cases)
  assert.equal(rank(question)[0], id, question);
for (const [, , title, hi, enStep, hiStep, path, source] of topics) {
  assert(title && hi && enStep && hiStep && path.startsWith("/"));
  if (source)
    assert(
      resources.find((r) => r.id === source)?.action[1].startsWith("https://"),
    );
}
console.log(
  cases.length +
    " routing checks and " +
    topics.length +
    " guide checks passed",
);
assert.deepEqual(rank("Can someone accompany me to the station?").sort(), [
  "rail",
  "volunteer",
]);
