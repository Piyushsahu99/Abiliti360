import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
const template = JSON.parse(
  execFileSync(process.execPath, [
    new URL("./rental-stack.mjs", import.meta.url).pathname,
    "--caregivers",
  ]),
);
const { Resources: r, Parameters: p } = template;
const fn = r.Service.Properties;
fn.Runtime = "nodejs22.x";
fn.MemorySize = 256;
fn.Timeout = 120;
fn.Code.ZipFile = readFileSync(
  new URL("./platform.cjs", import.meta.url),
  "utf8",
);
fn.Code.ZipFile = fn.Code.ZipFile.replace(
  'require("./identity.cjs")',
  "(" +
    readFileSync(new URL("./identity.cjs", import.meta.url), "utf8").split(
      "module.exports",
    )[0] +
    ")",
);
fn.Code.ZipFile = fn.Code.ZipFile.replace(
  'require("./practice.cjs")',
  () =>
    "(" +
    readFileSync(new URL("./practice.cjs", import.meta.url), "utf8").split(
      "module.exports",
    )[0] +
    ")",
);
fn.Code.ZipFile = fn.Code.ZipFile.replace(
  'require("./trust.cjs")',
  () =>
    "(" +
    readFileSync(new URL("./trust.cjs", import.meta.url), "utf8").split(
      "module.exports",
    )[0] +
    ")",
);
fn.Code.ZipFile = fn.Code.ZipFile.replace(
  'require("./feedback.cjs")',
  () =>
    "(" +
    readFileSync(new URL("./feedback.cjs", import.meta.url), "utf8").split(
      "module.exports",
    )[0] +
    ")",
);
const policy = r.Role.Properties.Policies[0];
policy.PolicyName = "PlatformUpdates";
policy.PolicyDocument.Statement[0].Action.push("dynamodb:DeleteItem");
const arns = [];
for (const key of [
  "NETWORK",
  "CARE",
  "RENTALS",
  "COMMUNITY",
  "ORGANIZATIONS",
]) {
  p[key] = { Type: "String", AllowedPattern: "[A-Za-z0-9_.-]+" };
  fn.Environment.Variables[key] = { Ref: key };
  arns.push({
    "Fn::Sub":
      "arn:${AWS::Partition}:dynamodb:${AWS::Region}:${AWS::AccountId}:table/${" +
      key +
      "}",
  });
}
policy.PolicyDocument.Statement.push({
  Effect: "Allow",
  Action: "dynamodb:Scan",
  Resource: arns,
});
policy.PolicyDocument.Statement.push({
  Effect: "Allow",
  Action: "dynamodb:BatchGetItem",
  Resource: [{ "Fn::GetAtt": ["Inventory", "Arn"] }, arns[3]],
});
if (process.argv.includes("--digilocker")) {
  fn.Environment.Variables.DIGILOCKER_SECRET = "abiliti360/digilocker";
  policy.PolicyDocument.Statement.push({
    Effect: "Allow",
    Action: "secretsmanager:GetSecretValue",
    Resource: {
      "Fn::Sub":
        "arn:${AWS::Partition}:secretsmanager:${AWS::Region}:${AWS::AccountId}:secret:abiliti360/digilocker-??????",
    },
  });
}
r.Tick = {
  Type: "AWS::Events::Rule",
  Properties: {
    ScheduleExpression: "rate(15 minutes)",
    Targets: [
      {
        Arn: { "Fn::GetAtt": ["Service", "Arn"] },
        Id: "Refresh",
        RetryPolicy: { MaximumRetryAttempts: 0 },
      },
    ],
  },
};
r.ScheduleInvoke = {
  Type: "AWS::Lambda::Permission",
  Properties: {
    Action: "lambda:InvokeFunction",
    FunctionName: { Ref: "Service" },
    Principal: "events.amazonaws.com",
    SourceArn: { "Fn::GetAtt": ["Tick", "Arn"] },
  },
};
r.Route.Properties.RouteKey = "POST /platform";
r.Invoke.Properties.SourceArn["Fn::Sub"] = r.Invoke.Properties.SourceArn[
  "Fn::Sub"
].replace("/caregivers", "/platform");
template.Outputs = {
  Endpoint: {
    Value: {
      "Fn::Sub":
        "https://${Api}.execute-api.${AWS::Region}.amazonaws.com/platform",
    },
  },
};
console.log(JSON.stringify(template));
