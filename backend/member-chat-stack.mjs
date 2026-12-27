import {readFileSync} from "node:fs";
const schema = `
schema { query: Query mutation: Mutation subscription: Subscription }
type Profile { enabled: Boolean! }
type Message { id: ID! mine: Boolean! text: String! time: AWSTimestamp! }
type Thread { thread: ID! state: String! incoming: Boolean! title: String! expires: AWSTimestamp! version: ID! messages: [Message!] }
type Change { thread: ID! version: ID! }
type SafetyReport { id: ID! reason: String! time: AWSTimestamp! }
type Query { chatProfile: Profile! chatList: [Thread!]! chatRead(thread: ID!): Thread! chatReports: [SafetyReport!]! }
type Mutation {
 chatOptIn(enabled: Boolean!, adult: Boolean): Profile!
 chatRequest(post: ID!, kind: String!): Thread!
 chatRespond(thread: ID!, accept: Boolean!): Change!
 chatSend(thread: ID!, text: String!, nonce: String!): Change!
 chatBlock(thread: ID!): Change!
 chatReport(thread: ID!, reason: String!): Change!
 chatErase: Profile!
}
type Subscription { onChatChange(thread: ID!): Change @aws_subscribe(mutations:["chatRespond","chatSend","chatBlock","chatReport"]) }
`;
const ref=x=>({Ref:x}), attr=(x,y)=>({"Fn::GetAtt":[x,y]});
const sub=s=>({"Fn::Sub":s});
const role=(service,statements)=>({Type:"AWS::IAM::Role",Properties:{AssumeRolePolicyDocument:{Version:"2012-10-17",Statement:[{Effect:"Allow",Principal:{Service:service},Action:"sts:AssumeRole"}]},Policies:[{PolicyName:"MemberChat",PolicyDocument:{Version:"2012-10-17",Statement:statements}}]}});
const resources={
 Table:{Type:"AWS::DynamoDB::Table",DeletionPolicy:"Retain",UpdateReplacePolicy:"Retain",Properties:{BillingMode:"PAY_PER_REQUEST",AttributeDefinitions:[{AttributeName:"pk",AttributeType:"S"},{AttributeName:"sk",AttributeType:"S"}],KeySchema:[{AttributeName:"pk",KeyType:"HASH"},{AttributeName:"sk",KeyType:"RANGE"}],TimeToLiveSpecification:{AttributeName:"expires",Enabled:true},SSESpecification:{SSEEnabled:true}}},
 FunctionRole:role("lambda.amazonaws.com",[{Effect:"Allow",Action:["dynamodb:GetItem","dynamodb:Query","dynamodb:PutItem","dynamodb:DeleteItem","dynamodb:ConditionCheckItem"],Resource:attr("Table","Arn")},{Effect:"Allow",Action:"dynamodb:GetItem",Resource:sub("arn:${AWS::Partition}:dynamodb:${AWS::Region}:${AWS::AccountId}:table/${CommunityTableName}")}]),
 Function:{Type:"AWS::Lambda::Function",Properties:{Runtime:"nodejs22.x",Handler:"index.handler",MemorySize:256,Timeout:12,ReservedConcurrentExecutions:5,Role:attr("FunctionRole","Arn"),Environment:{Variables:{TABLE:ref("Table"),COMMUNITY:ref("CommunityTableName")}},Code:{ZipFile:readFileSync(new URL("./member-chat.cjs",import.meta.url),"utf8")}}},
 Api:{Type:"AWS::AppSync::GraphQLApi",Properties:{Name:"Abiliti360 member chat",AuthenticationType:"AMAZON_COGNITO_USER_POOLS",UserPoolConfig:{AwsRegion:ref("AWS::Region"),DefaultAction:"ALLOW",UserPoolId:ref("UserPoolId"),AppIdClientRegex:sub("^${ClientId}$")}}},
 Schema:{Type:"AWS::AppSync::GraphQLSchema",Properties:{ApiId:attr("Api","ApiId"),Definition:schema}},
 DataRole:role("appsync.amazonaws.com",[{Effect:"Allow",Action:"lambda:InvokeFunction",Resource:attr("Function","Arn")}]),
 Source:{Type:"AWS::AppSync::DataSource",Properties:{ApiId:attr("Api","ApiId"),Name:"MemberChatLambda",Type:"AWS_LAMBDA",ServiceRoleArn:attr("DataRole","Arn"),LambdaConfig:{LambdaFunctionArn:attr("Function","Arn")}}},
};
// Small AWS accounts may have a concurrency quota of ten, all of which must remain unreserved.
// Use shared concurrency only after reviewing the account-wide limit. An imported retained table
// must be owned by the target stack before this template is applied as an UPDATE.
const args=process.argv.slice(2);
let shared=false, retained;
for(const arg of args){
 if(arg==="--shared-concurrency"){
  if(shared)throw Error("Duplicate --shared-concurrency flag");
  shared=true;
 }else if(arg.startsWith("--retained-table=")){
  if(retained!==undefined)throw Error("Duplicate --retained-table flag");
  retained=arg.slice("--retained-table=".length);
  if(!/^[A-Za-z0-9_.-]{3,255}$/.test(retained))throw Error("Invalid retained table name");
 }else throw Error("Invalid flag: expected --shared-concurrency or --retained-table=NAME");
}
if(shared)delete resources.Function.Properties.ReservedConcurrentExecutions;
if(retained!==undefined)resources.Table.Properties.TableName=retained;
for(const [type,fields] of Object.entries({Query:["chatProfile","chatList","chatRead","chatReports"],Mutation:["chatOptIn","chatRequest","chatRespond","chatSend","chatBlock","chatReport","chatErase"],Subscription:["onChatChange"]})){
 for(const field of fields) resources["Resolver"+field]={Type:"AWS::AppSync::Resolver",DependsOn:["Schema","Source"],Properties:{ApiId:attr("Api","ApiId"),TypeName:type,FieldName:field,DataSourceName:attr("Source","Name"),RequestMappingTemplate:'{"version":"2018-05-29","operation":"Invoke","payload":{"identity":$util.toJson($ctx.identity),"arguments":$util.toJson($ctx.arguments),"info":{"fieldName":$util.toJson($ctx.info.fieldName)}}}',ResponseMappingTemplate:'#if($ctx.error) $util.error("Request unavailable","CHAT") #end $util.toJson($ctx.result)'}};
}
for(const [name,resource] of Object.entries(resources)){
 const why=name==="Table"?"Store consent and expiring private conversations":name==="Function"?"Authorize and enforce member messaging":"Support the Cognito-authenticated messaging API";
 resource.Metadata={"com.aws.cloudformation.Context":{why,must:"No public access, no confidential values or message bodies in metadata; preserve participant authorization and least privilege"}};
}
console.log(JSON.stringify({Metadata:{AWSToolsMetrics:{AWSAgentToolkit:"aws-cloudformation@3"}},AWSTemplateFormatVersion:"2010-09-09",Description:"Candidate: consent-based private member chat and AppSync WebSocket updates",Parameters:{UserPoolId:{Type:"String",AllowedPattern:"[a-z0-9-]+_[A-Za-z0-9]+"},ClientId:{Type:"String",AllowedPattern:"[a-z0-9]+"},CommunityTableName:{Type:"String",AllowedPattern:"[A-Za-z0-9_.-]+"}},Resources:resources,Outputs:{GraphQL:{Value:attr("Api","GraphQLUrl")},Realtime:{Value:attr("Api","RealtimeUrl")}}},null,2));

