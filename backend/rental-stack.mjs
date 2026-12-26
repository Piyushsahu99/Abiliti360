import { readFileSync } from "node:fs";
const gemini = process.argv.includes("--gemini");
const assistant = gemini || process.argv.includes("--assistant");
const network = process.argv.includes("--network");
const discovery = process.argv.includes("--discovery");
const organizations = process.argv.includes("--organizations");
const care = process.argv.includes("--caregivers");
const path = assistant
  ? "assistant"
  : care
    ? "caregivers"
    : organizations
      ? "organizations"
      : discovery
        ? "discovery"
        : network
          ? "network"
          : "rentals";
const ref = (Ref) => ({ Ref }),
  sub = (value) => ({ "Fn::Sub": value }),
  arn = (name) => ({ "Fn::GetAtt": [name, "Arn"] });
const resource = (Type, Properties) => ({ Type: "AWS::" + Type, Properties });
const api = (type, props) =>
  resource("ApiGatewayV2::" + type, { ApiId: ref("Api"), ...props });
const Resources = {
  Inventory: {
    ...resource("DynamoDB::Table", {
      BillingMode: "PAY_PER_REQUEST",
      AttributeDefinitions: [{ AttributeName: "id", AttributeType: "S" }],
      KeySchema: [{ AttributeName: "id", KeyType: "HASH" }],
    }),
    DeletionPolicy: "Retain",
    UpdateReplacePolicy: "Retain",
  },
  Api: resource("ApiGatewayV2::Api", {
    Name: ref("AWS::StackName"),
    ProtocolType: "HTTP",
    CorsConfiguration: {
      AllowOrigins: ["https://abiliti360.amplify.app"],
      AllowMethods: ["POST"],
      AllowHeaders: ["authorization", "content-type"],
    },
  }),
  Auth: api("Authorizer", {
    Name: "Members",
    AuthorizerType: "JWT",
    IdentitySource: ["$request.header.Authorization"],
    JwtConfiguration: {
      Audience: [ref("ClientId")],
      Issuer: sub("https://cognito-idp.${AWS::Region}.amazonaws.com/${PoolId}"),
    },
  }),
  Role: resource("IAM::Role", {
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
        PolicyName: organizations
          ? "OrganizationPortal"
          : discovery
            ? "LocalDiscovery"
            : network
              ? "VolunteerNetwork"
              : "Equipment",
        PolicyDocument: {
          Version: "2012-10-17",
          Statement: [
            {
              Effect: "Allow",
              Action: ["dynamodb:Scan", "dynamodb:GetItem", "dynamodb:PutItem"],
              Resource: arn("Inventory"),
            },
            {
              Effect: "Allow",
              Action: "cognito-idp:AdminListGroupsForUser",
              Resource: sub(
                "arn:${AWS::Partition}:cognito-idp:${AWS::Region}:${AWS::AccountId}:userpool/${PoolId}",
              ),
            },
          ],
        },
      },
    ],
  }),
  Service: resource("Lambda::Function", {
    Runtime: "python3.13",
    Handler: "index.handler",
    Timeout: 12,
    MemorySize: 256,
    Role: arn("Role"),
    Environment: {
      Variables: { TABLE: ref("Inventory"), POOL: ref("PoolId") },
    },
    Code: {
      ZipFile: readFileSync(
        new URL("./" + path + ".py", import.meta.url),
        "utf8",
      ),
    },
  }),
  Integration: api("Integration", {
    IntegrationType: "AWS_PROXY",
    IntegrationUri: arn("Service"),
    PayloadFormatVersion: "2.0",
  }),
  Route: api("Route", {
    RouteKey: "POST /" + path,
    AuthorizationType: "JWT",
    AuthorizerId: ref("Auth"),
    AuthorizationScopes: ["aws.cognito.signin.user.admin"],
    Target: sub("integrations/${Integration}"),
  }),
  Invoke: resource("Lambda::Permission", {
    Action: "lambda:InvokeFunction",
    Principal: "apigateway.amazonaws.com",
    FunctionName: ref("Service"),
    SourceArn: sub(
      "arn:${AWS::Partition}:execute-api:${AWS::Region}:${AWS::AccountId}:${Api}/$default/POST/" +
        path,
    ),
  }),
  Stage: {
    ...api("Stage", {
      StageName: "$default",
      AutoDeploy: true,
      DefaultRouteSettings: {
        ThrottlingBurstLimit: 12,
        ThrottlingRateLimit: 5,
      },
    }),
    DependsOn: ["Invoke", "Route"],
  },
};
if (care || assistant) {
  Resources.Inventory.Properties.TimeToLiveSpecification = {
    AttributeName: "expires",
    Enabled: true,
  };
  const policy = Resources.Role.Properties.Policies[0];
  policy.PolicyName = "CaregiverBoard";
  policy.PolicyDocument.Statement.pop();
}
if (assistant) {
  const { topics } = await import("../src/support/guide.ts");
  const guides = Object.fromEntries(
    topics.map(([id, , title, , body]) => [id, title + ". " + body]),
  );
  const service = Resources.Service.Properties;
  service.Code.ZipFile += "\nGUIDES = " + JSON.stringify(guides) + "\n";
  if (gemini) {
    const { tasks } = await import("./exercises.mjs");
    service.Code.ZipFile += "EXERCISES = " + JSON.stringify(tasks) + "\n";
  }
  service.Environment.Variables = {
    TABLE: ref("Inventory"),
    ...(gemini
      ? { GEMINI_PARAMETER: ref("GeminiParameter") }
      : { MODEL_REGION: ref("ModelRegion") }),
  };
  const policy = Resources.Role.Properties.Policies[0];
  policy.PolicyName = "GuideSummaries";
  policy.PolicyDocument.Statement = [
    {
      Effect: "Allow",
      Action: "dynamodb:UpdateItem",
      Resource: arn("Inventory"),
    },
    gemini
      ? {
          Effect: "Allow",
          Action: "ssm:GetParameter",
          Resource: sub(
            "arn:${AWS::Partition}:ssm:${AWS::Region}:${AWS::AccountId}:parameter${GeminiParameter}",
          ),
        }
      : {
          Effect: "Allow",
          Action: "bedrock:InvokeModel",
          Resource: sub(
            "arn:${AWS::Partition}:bedrock:${ModelRegion}::foundation-model/amazon.nova-lite-v1:0",
          ),
        },
  ];
  Resources.Stage.Properties.DefaultRouteSettings = {
    ThrottlingBurstLimit: 4,
    ThrottlingRateLimit: 2,
  };
}
const rental = !assistant && !network && !discovery && !organizations && !care;
if (rental) {
  Object.assign(Resources.Service.Properties.Environment.Variables, {
    VERIFICATION_TABLE: ref("VerificationTable"),
    ORGANIZATION_TABLE: ref("OrganizationTable"),
  });
  Resources.Role.Properties.Policies[0].PolicyDocument.Statement.push({
    Effect: "Allow",
    Action: "dynamodb:GetItem",
    Resource: [
      sub(
        "arn:${AWS::Partition}:dynamodb:${AWS::Region}:${AWS::AccountId}:table/${VerificationTable}",
      ),
      sub(
        "arn:${AWS::Partition}:dynamodb:${AWS::Region}:${AWS::AccountId}:table/${OrganizationTable}",
      ),
    ],
  });
  Resources.Role.Metadata = {
    "com.aws.cloudformation.Context": {
      why: "Existing rental API may write ephemeral delivery location rows in the platform TTL table without adding infrastructure.",
      must: [
        "PutItem is restricted to delivery:* leading keys; no access expansion to verification or profile rows.",
        "Owner/recipient authorization and expiry are enforced by Lambda.",
      ],
      mutable: "change-with-constraints",
    },
  };
  Resources.Service.Metadata = {
    "com.aws.cloudformation.Context": {
      why: "Handles authenticated rental transactions and owner-consented approximate location updates.",
      must: [
        "Only active dispatched bookings may share; only owner and recipient may read; no route history.",
        "Expiry hides data immediately; TTL asynchronously removes expired rows.",
      ],
      mutable: "change-with-constraints",
    },
  };
  // Location rows are isolated by prefix in the existing TTL-enabled platform table.
  Resources.Role.Properties.Policies[0].PolicyDocument.Statement.push({
    Effect: "Allow",
    Action: "dynamodb:PutItem",
    Resource: sub(
      "arn:${AWS::Partition}:dynamodb:${AWS::Region}:${AWS::AccountId}:table/${VerificationTable}",
    ),
    Condition: {
      "ForAllValues:StringLike": { "dynamodb:LeadingKeys": ["delivery:*"] },
      Null: { "dynamodb:LeadingKeys": "false" },
    },
  });
}
console.log(
  JSON.stringify({
    AWSTemplateFormatVersion: "2010-09-09",
    ...(rental
      ? {
          Description:
            "Authenticated equipment marketplace, bookings and consent-based delivery updates for Abiliti360.",
          Metadata: {
            AWSToolsMetrics: { AWSAgentToolkit: "aws-cloudformation@3" },
            "com.aws.cloudformation.Context": { ref: ["PROJECT_STATUS.md"] },
          },
        }
      : {}),
    Parameters: {
      ...(rental
        ? {
            VerificationTable: {
              Type: "String",
              AllowedPattern: "[A-Za-z0-9_.-]+",
            },
            OrganizationTable: {
              Type: "String",
              AllowedPattern: "[A-Za-z0-9_.-]+",
            },
          }
        : {}),
      ...(gemini
        ? {
            GeminiParameter: {
              Type: "String",
              Default: "/abiliti360/gemini/secure-key",
              AllowedValues: [
                "/abiliti360/gemini/secure-key",
                "/abiliti360/gemini/api-key",
              ],
            },
          }
        : {}),
      ...(assistant && !gemini
        ? {
            ModelRegion: {
              Type: "String",
              AllowedValues: ["us-west-2", "us-east-2", "us-east-1"],
            },
          }
        : {}),
      PoolId: { Type: "String", AllowedPattern: "[a-z0-9-]+_[A-Za-z0-9]+" },
      ClientId: { Type: "String", AllowedPattern: "[a-z0-9]+" },
    },
    Resources,
    Outputs: {
      [assistant
        ? "AssistantEndpoint"
        : care
          ? "CaregiverEndpoint"
          : organizations
            ? "OrganizationEndpoint"
            : discovery
              ? "DiscoveryEndpoint"
              : network
                ? "NetworkEndpoint"
                : "RentalEndpoint"]: {
        Value: sub(
          "https://${Api}.execute-api.${AWS::Region}.amazonaws.com/" + path,
        ),
      },
    },
  }),
);
