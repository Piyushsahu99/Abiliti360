// Reuse the project's authenticated HTTP API template, deployed as an independent stack.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
const stack = JSON.parse(
  execFileSync(process.execPath, [
    fileURLToPath(new URL("rental-stack.mjs", import.meta.url)),
  ]),
);
const R = stack.Resources,
  sub = (s) => ({ "Fn::Sub": s }),
  get = (r, k = "Arn") => ({ "Fn::GetAtt": [r, k] });
const tasks = {
  career:
    "Practise asking a recruiter for an accessible interview without disclosing a diagnosis.",
  skills:
    "Teach a beginner how to test keyboard navigation and report a missing focus indicator.",
  benefits:
    "Practise comparing an issuing authority, deadline and required documents in a fictional scholarship notice.",
  mobility:
    "Practise asking a provider about loan dates, equipment condition and accessible pickup.",
  travel:
    "Practise requesting step-free station assistance and confirming a meeting point.",
};
R.HynesRole = {
  Type: "AWS::IAM::Role",
  Properties: {
    AssumeRolePolicyDocument: {
      Version: "2012-10-17",
      Statement: [
        {
          Effect: "Allow",
          Principal: { Service: "bedrock-agentcore.amazonaws.com" },
          Action: "sts:AssumeRole",
          Condition: {
            StringEquals: { "aws:SourceAccount": { Ref: "AWS::AccountId" } },
            ArnLike: {
              "aws:SourceArn": sub(
                "arn:aws:bedrock-agentcore:${AWS::Region}:${AWS::AccountId}:harness/*",
              ),
            },
          },
        },
      ],
    },
    Policies: [
      {
        PolicyName: "ErgoOnly",
        PolicyDocument: {
          Version: "2012-10-17",
          Statement: [
            {
              Effect: "Allow",
              Action: [
                "bedrock:InvokeModel",
                "bedrock:InvokeModelWithResponseStream",
              ],
              Resource: [
                sub(
                  "arn:aws:bedrock:${AWS::Region}:${AWS::AccountId}:inference-profile/us.amazon.ergo-1.0",
                ),
                ...["us-east-1", "us-east-2", "us-west-2"].map(
                  (region) =>
                    "arn:aws:bedrock:" +
                    region +
                    "::foundation-model/amazon.ergo-1.0",
                ),
              ],
            },
          ],
        },
      },
    ],
  },
};
const skills = Object.keys(tasks).map((id) => ({
  Git: {
    Url: "https://github.com/Piyushsahu99/Abiliti360.git",
    Path: "agents/" + id,
  },
}));
R.Hynes = {
  Type: "AWS::BedrockAgentCore::Harness",
  Properties: {
    HarnessName: "Abiliti360_Hynes",
    ExecutionRoleArn: get("HynesRole"),
    Memory: { Disabled: {} },
    AllowedTools: ["@builtin/read"],
    MaxIterations: 3,
    MaxTokens: 1200,
    TimeoutSeconds: 20,
    Model: {
      BedrockModelConfig: {
        ModelId: "us.amazon.ergo-1.0",
        ApiFormat: "converse_stream",
        MaxTokens: 600,
      },
    },
    Skills: skills,
    SystemPrompt: [
      {
        Text: "You are Hynes, a practical accessibility coach for Divyangjan in India. Give a fictional scenario, one task and one example answer. Under 90 words. Plain text for a screen reader. Respect independence and avoid assumptions about disability. Never request documents, health data or contact details. No links, legal or medical advice, live claims, benefit decisions, bookings or submissions. Use only the relevant skill and the supplied practice goal.",
      },
    ],
  },
};
R.Inventory.Properties.TimeToLiveSpecification = {
  AttributeName: "expires",
  Enabled: true,
};
const runtime = get(
  "Hynes",
  "Environment.AgentCoreRuntimeEnvironment.AgentRuntimeArn",
);
R.Role.Properties.Policies = [
  {
    PolicyName: "HynesOnly",
    PolicyDocument: {
      Version: "2012-10-17",
      Statement: [
        {
          Effect: "Allow",
          Action: "dynamodb:UpdateItem",
          Resource: get("Inventory"),
        },
        {
          Effect: "Allow",
          Action: "bedrock-agentcore:InvokeHarness",
          Resource: [
            get("Hynes"),
            { "Fn::Join": ["", [get("Hynes"), "/endpoint/DEFAULT"]] },
          ],
        },
        {
          Effect: "Allow",
          Action: "bedrock-agentcore:InvokeAgentRuntime",
          Resource: [
            runtime,
            { "Fn::Join": ["", [runtime, "/runtime-endpoint/DEFAULT"]] },
          ],
        },
      ],
    },
  },
];
Object.assign(R.Service.Properties, {
  Timeout: 26,
  Environment: {
    Variables: { TABLE: { Ref: "Inventory" }, HARNESS: get("Hynes") },
  },
  Code: {
    ZipFile: read("hynes.py") + "\nTASKS = " + JSON.stringify(tasks) + "\n",
  },
});
R.Route.Properties.RouteKey = "POST /hynes";
R.Invoke.Properties.SourceArn = sub(
  "arn:aws:execute-api:${AWS::Region}:${AWS::AccountId}:${Api}/$default/POST/hynes",
);
R.Stage.Properties.DefaultRouteSettings = {
  ThrottlingBurstLimit: 3,
  ThrottlingRateLimit: 1,
};
stack.Outputs = {
  Endpoint: { Value: sub("${Api.ApiEndpoint}/hynes") },
  HarnessArn: { Value: get("Hynes") },
};
console.log(JSON.stringify(stack));
