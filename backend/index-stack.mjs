import { readFileSync } from "node:fs";
const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
const code =
  read("../scripts/jobs.py").split("def main():")[0] +
  "\n" +
  read("../scripts/programmes.py")
    .replace("from jobs import AGENT, NOW, fetch", "")
    .split("def refresh():")[0] +
  "\n" +
  read("../scripts/inclusive.py").replace("from jobs import AGENT, fetch", "") +
  "\n" +
  read("indexer.py");
const ref = (Ref) => ({ Ref }),
  arn = (n) => ({ "Fn::GetAtt": [n, "Arn"] }),
  sub = (s) => ({ "Fn::Sub": s }),
  res = (Type, Properties) => ({ Type: "AWS::" + Type, Properties }),
  api = (type, p) => res("ApiGatewayV2::" + type, { ApiId: ref("Api"), ...p });
const permission = (Principal, SourceArn) =>
  res("Lambda::Permission", {
    Principal,
    SourceArn,
    FunctionName: ref("Service"),
    Action: "lambda:InvokeFunction",
  });
const Resources = {
  Snapshots: res("DynamoDB::Table", {
    BillingMode: "PAY_PER_REQUEST",
    AttributeDefinitions: [{ AttributeName: "id", AttributeType: "S" }],
    KeySchema: [{ AttributeName: "id", KeyType: "HASH" }],
  }),
  Role: res("IAM::Role", {
    AssumeRolePolicyDocument: {
      Version: "2012-10-17",
      Statement: [
        {
          Effect: "Allow",
          Principal: { Service: "lambda.amazonaws.com" },
          Action: "sts:AssumeRole",
        },
      ],
    },
    Policies: [
      {
        PolicyName: "PublicIndex",
        PolicyDocument: {
          Version: "2012-10-17",
          Statement: [
            {
              Effect: "Allow",
              Action: ["dynamodb:GetItem", "dynamodb:PutItem"],
              Resource: arn("Snapshots"),
            },
          ],
        },
      },
    ],
  }),
  Service: res("Lambda::Function", {
    Runtime: "python3.13",
    Handler: "index.handler",
    Timeout: 120,
    MemorySize: 256,
    Role: arn("Role"),
    Environment: { Variables: { TABLE: ref("Snapshots") } },
    Code: { ZipFile: code },
  }),
  Daily: res("Events::Rule", {
    ScheduleExpression: "cron(30 0 * * ? *)",
    State: "ENABLED",
    Targets: [
      {
        Arn: arn("Service"),
        Id: "Daily",
        Input: JSON.stringify({ task: "refresh" }),
      },
    ],
  }),
  CronPermission: permission("events.amazonaws.com", arn("Daily")),
  Api: res("ApiGatewayV2::Api", {
    Name: ref("AWS::StackName"),
    ProtocolType: "HTTP",
    CorsConfiguration: {
      AllowOrigins: ["https://abiliti360.amplify.app"],
      AllowMethods: ["GET"],
    },
  }),
  Integration: api("Integration", {
    IntegrationType: "AWS_PROXY",
    IntegrationUri: arn("Service"),
    PayloadFormatVersion: "2.0",
  }),
  Route: api("Route", {
    RouteKey: "GET /index",
    AuthorizationType: "NONE",
    Target: sub("integrations/${Integration}"),
  }),
  Invoke: permission(
    "apigateway.amazonaws.com",
    sub(
      "arn:${AWS::Partition}:execute-api:${AWS::Region}:${AWS::AccountId}:${Api}/$default/GET/index",
    ),
  ),
  Stage: {
    ...api("Stage", {
      StageName: "$default",
      AutoDeploy: true,
      DefaultRouteSettings: {
        ThrottlingBurstLimit: 15,
        ThrottlingRateLimit: 5,
      },
    }),
    DependsOn: ["Invoke", "Route"],
  },
};
console.log(
  JSON.stringify({
    Description: "Public opportunity index using fixed organiser sources and scheduled bounded refreshes",
    Metadata: { AWSToolsMetrics: { AWSAgentToolkit: "aws-cloudformation@3" }, "com.aws.cloudformation.Context": { ref: [{ at: "README.md", has: "Public index source and deployment constraints" }] } },
    Resources,
    Outputs: { Endpoint: { Value: sub("${Api.ApiEndpoint}/index") } },
  }),
);
