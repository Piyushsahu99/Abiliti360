import { fetchAuthSession } from "aws-amplify/auth";
import { enabled } from "../auth/client";

// Public API address, pinned to the production user pool. Previews have no account config.
const url =
  import.meta.env.VITE_COMMUNITY_API ||
  (import.meta.env.VITE_COGNITO_POOL_ID === "us-east-1_GwVTRpTcl"
    ? "https://dy65y6wisbglxi36vuosybcr6m.appsync-api.us-east-1.amazonaws.com/graphql"
    : "");
export const connected =
  enabled &&
  /^https:\/\/[a-z0-9]+\.appsync-api\.us-east-1\.amazonaws\.com\/graphql$/.test(
    url,
  );
export type Kind = "Post" | "Comment" | "ModerationReport";
export type View = "shared" | "mine" | "queue";
export type Entry = {
  id: string;
  kind: Kind;
  created: string;
  state: string;
  data: Record<string, string>;
};
type Raw = Omit<Entry, "data"> & { data: string };
const fields = "id kind created state data";
async function request<T>(query: string, variables: object): Promise<T> {
  const token = (await fetchAuthSession()).tokens?.idToken;
  if (!connected || !token) throw Error("Session required");
  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: token.toString(),
    },
    body: JSON.stringify({ query, variables }),
    redirect: "error",
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw Error("Community unavailable");
  const json = await response.json();
  if (json.errors?.length || !json.data?.result)
    throw Error("Community request failed");
  return json.data.result;
}
export async function list(
  view: View,
  kind: Kind,
  nextToken: string | null = null,
) {
  const page = await request<{ items: Raw[]; nextToken: string | null }>(
    `query List($kind:Kind!,$cursor:String){result:${view}(kind:$kind,limit:50,nextToken:$cursor){items{${fields}} nextToken}}`,
    { kind, cursor: nextToken },
  );
  return {
    items: page.items.map((row) => ({
      ...row,
      data: JSON.parse(row.data) as Entry["data"],
    })),
    nextToken: page.nextToken,
  };
}
export function create(kind: Kind, data: Entry["data"]) {
  return request<{ id: string }>(
    `mutation Submit($data:${kind}Input!){result:create${kind}(data:$data){id}}`,
    { data },
  );
}
export function review({ id, kind }: Entry, approve: boolean) {
  return request(
    `mutation Review($id:ID!,$kind:Kind!,$approve:Boolean!){result:decide(id:$id,kind:$kind,approve:$approve){id}}`,
    { id, kind, approve },
  );
}
export function remove({ id, kind }: Entry) {
  return request(
    `mutation Remove($id:ID!,$kind:Kind!){result:removeMine(id:$id,kind:$kind){id}}`,
    { id, kind },
  );
}
