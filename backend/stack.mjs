import { readFileSync } from "node:fs";
import { models as registry, schema } from "./models.mjs";
const models = process.argv.includes("--community")
  ? { Post: registry.Post, Comment: registry.Comment, ModerationReport: registry.ModerationReport }
  : registry;
const ref = (Ref) => ({ Ref }),
  get = (r, k) => ({ "Fn::GetAtt": [r, k] });
const resource = (Type, Properties) => ({ Type, Properties });
const index = (field, KeyType) => ({ AttributeName: field, KeyType });
const table = resource("AWS::DynamoDB::Table", {
  BillingMode: "PAY_PER_REQUEST",
  AttributeDefinitions: ["id", "kind", "owner", "bucket"].map(
    (AttributeName) => ({ AttributeName, AttributeType: "S" }),
  ),
  KeySchema: [index("id", "HASH"), index("kind", "RANGE")],
  GlobalSecondaryIndexes: ["owner", "bucket"].map((field, i) => ({
    IndexName: i ? "ByState" : "ByOwner",
    KeySchema: [index(field, "HASH"), index("id", "RANGE")],
    Projection: { ProjectionType: "ALL" },
  })),
});
const Resources = {
  Records: {
    ...table,
    DeletionPolicy: "Retain",
    UpdateReplacePolicy: "Retain",
  },
  Api: resource("AWS::AppSync::GraphQLApi", {
    Name: models.Profile ? "Abiliti360Data" : "Abiliti360Community",
    AuthenticationType: "AMAZON_COGNITO_USER_POOLS",
    UserPoolConfig: {
      AwsRegion: ref("AWS::Region"),
      DefaultAction: "ALLOW",
      UserPoolId: ref("PoolId"),
      AppIdClientRegex: { "Fn::Sub": "^${ClientId}$" },
    },
  }),
  Schema: resource("AWS::AppSync::GraphQLSchema", {
    ApiId: get("Api", "ApiId"),
    Definition: schema(models),
  }),
  Role: resource("AWS::IAM::Role", {
    AssumeRolePolicyDocument: {
      Version: "2012-10-17",
      Statement: [
        {
          Effect: "Allow",
          Principal: { Service: "appsync.amazonaws.com" },
          Action: "sts:AssumeRole",
        },
      ],
    },
    Policies: [
      {
        PolicyName: "EntryAccess",
        PolicyDocument: {
          Version: "2012-10-17",
          Statement: [
            {
              Effect: "Allow",
              Action: [
                "dynamodb:PutItem",
                "dynamodb:UpdateItem",
                "dynamodb:DeleteItem",
                "dynamodb:GetItem",
              ],
              Resource: get("Records", "Arn"),
            },
            {
              Effect: "Allow",
              Action: "dynamodb:Query",
              Resource: { "Fn::Sub": "${Records.Arn}/index/*" },
            },
          ],
        },
      },
    ],
  }),
  Source: resource("AWS::AppSync::DataSource", {
    ApiId: get("Api", "ApiId"),
    Name: "Records",
    Type: "AMAZON_DYNAMODB",
    ServiceRoleArn: get("Role", "Arn"),
    DynamoDBConfig: {
      AwsRegion: ref("AWS::Region"),
      TableName: ref("Records"),
    },
  }),
};
const Code =
  'import {util} from "@aws-appsync/utils";\nconst models=' +
  JSON.stringify(models) +
  ";\n" +
  readFileSync(new URL("./resolver.js", import.meta.url), "utf8");
const Query = ["mine", "shared", "queue"];
const Mutation = [
  "removeMine",
  "decide",
  ...Object.keys(models)
    .filter((k) => models[k][0] !== "system")
    .map((k) => "create" + k),
];
for (const [TypeName, names] of Object.entries({ Query, Mutation })) {
  for (const FieldName of names) {
    Resources["Resolve" + FieldName] = {
      ...resource("AWS::AppSync::Resolver", {
        ApiId: get("Api", "ApiId"),
        TypeName,
        FieldName,
        DataSourceName: get("Source", "Name"),
        Runtime: { Name: "APPSYNC_JS", RuntimeVersion: "1.0.0" },
        Code: { "Fn::FindInMap": ["SourceCode", "Unit", "Body"] },
      }),
      DependsOn: "Schema",
    };
  }
}
export const stack = {
  Mappings: { SourceCode: { Unit: { Body: Code } } },
  AWSTemplateFormatVersion: "2010-09-09",
  Parameters: {
    PoolId: { Type: "String", AllowedPattern: "[a-z0-9-]+_[A-Za-z0-9]+" },
    ClientId: { Type: "String", AllowedPattern: "[a-z0-9]+" },
  },
  Resources,
  Outputs: { GraphQLUrl: { Value: get("Api", "GraphQLUrl") } },
};
if (import.meta.main) console.log(JSON.stringify(stack));
