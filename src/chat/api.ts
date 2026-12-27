import { fetchAuthSession } from "aws-amplify/auth";
const endpoint = String(import.meta.env.VITE_MEMBER_CHAT_API || "");
export const memberChatReady = /^https:\/\/[a-z0-9]+\.appsync-api\.us-east-1\.amazonaws\.com\/graphql$/.test(endpoint);
type Message={id:string;mine:boolean;text:string;time:number};
export type Thread={thread:string;state:string;incoming:boolean;title:string;expires:number;version:string;messages?:Message[]};
const fields="thread state incoming title expires version";
async function token(expected?:string) {
  const id=(await fetchAuthSession()).tokens?.idToken;
  if(!memberChatReady||!id||(expected&&id.payload.email!==expected)) throw Error("Sign in required");
  return id.toString();
}
async function request<T>(query:string,variables:object={},owner?:string):Promise<T> {
  const response=await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json",Authorization:await token(owner)},body:JSON.stringify({query,variables}),cache:"no-store",redirect:"error",signal:AbortSignal.timeout(15000)});
  if(!response.ok) throw Error("Conversation unavailable");
  const result=await response.json();
  if(result.errors?.length || result.data?.result===undefined) throw Error("Conversation unavailable");
  return result.data.result as T;
}
export const chat={
 profile:(owner:string)=>request<{enabled:boolean}>("query{result:chatProfile{enabled}}",{},owner),
 list:(owner:string)=>request<Thread[]>("query{result:chatList{"+fields+"}}",{},owner),
 read:(owner:string,thread:string)=>request<Thread>("query Read($thread:ID!){result:chatRead(thread:$thread){"+fields+" messages{id mine text time}}}",{thread},owner),
 opt:(owner:string,enabled:boolean,adult:boolean)=>request("mutation Opt($enabled:Boolean!,$adult:Boolean){result:chatOptIn(enabled:$enabled,adult:$adult){enabled}}",{enabled,adult},owner),
 invite:(owner:string,post:string,kind:string)=>request<Thread>("mutation Invite($post:ID!,$kind:String!){result:chatRequest(post:$post,kind:$kind){"+fields+"}}",{post,kind},owner),
 respond:(owner:string,thread:string,accept:boolean)=>request("mutation Respond($thread:ID!,$accept:Boolean!){result:chatRespond(thread:$thread,accept:$accept){thread version}}",{thread,accept},owner),
 send:(owner:string,thread:string,text:string,nonce:string)=>request("mutation Send($thread:ID!,$text:String!,$nonce:String!){result:chatSend(thread:$thread,text:$text,nonce:$nonce){thread version}}",{thread,text,nonce},owner),
 block:(owner:string,thread:string)=>request("mutation Block($thread:ID!){result:chatBlock(thread:$thread){thread version}}",{thread},owner),
 report:(owner:string,thread:string,reason:string)=>request("mutation Report($thread:ID!,$reason:String!){result:chatReport(thread:$thread,reason:$reason){thread version}}",{thread,reason},owner),
 erase:(owner?:string)=>request("mutation{result:chatErase{enabled}}",{},owner),
 reports:(owner:string)=>request<{id:string;reason:string;time:number}[]>("query{result:chatReports{id reason time}}",{},owner),
};
// A WebSocket receives only thread revision invalidations. Private message bodies
// always use a separately authenticated read. Tokens stay in the subprotocol/header
// rather than URL query parameters.
export function watchThread(owner:string,thread:string,onChange:()=>void,onStatus:(s:"connecting"|"live"|"offline")=>void) {
  let stopped=false, ws:WebSocket|undefined, timer=0, lifetime=0;
  const id=crypto.randomUUID();
  const close=()=>{clearTimeout(timer);clearTimeout(lifetime);if(ws&&ws.readyState<2)ws.close();};
  const offline=()=>{if(!stopped){onStatus("offline");close();}};
  onStatus("connecting");
  void (async()=>{
    try{
      const authorization={host:new URL(endpoint).host,Authorization:await token(owner)};
      if(stopped)return;
      const headers=btoa(JSON.stringify(authorization)).replace(/=/g,"").replace(/\+/g,"-").replace(/\//g,"_");
      const socketUrl=endpoint.replace("https://","wss://").replace(".appsync-api.",".appsync-realtime-api.");
      ws=new WebSocket(socketUrl,["graphql-ws","header-"+headers]);
      timer=window.setTimeout(offline,12000);
      // Force a bounded socket lifetime; refreshed HTTP requests still work.
      lifetime=window.setTimeout(offline,45*60*1000);
      ws.onopen=()=>ws?.send(JSON.stringify({type:"connection_init"}));
      ws.onmessage=e=>{
        if(stopped)return;
        try{
          const msg=JSON.parse(e.data);
          if(msg.type==="connection_ack"){
            clearTimeout(timer);
            timer=window.setTimeout(offline,12000);
            ws?.send(JSON.stringify({id,type:"start",payload:{data:JSON.stringify({query:"subscription Watch($thread:ID!){onChatChange(thread:$thread){thread version}}",variables:{thread}}),extensions:{authorization}}}));
          }else if(msg.type==="start_ack"&&msg.id===id){
            clearTimeout(timer);timer=window.setTimeout(offline,120000);onStatus("live");onChange();
          }else if(msg.type==="ka"){
            clearTimeout(timer);timer=window.setTimeout(offline,120000);
          }else if(msg.type==="data"&&msg.id===id&&msg.payload?.data?.onChatChange?.thread===thread) onChange();
          else if(["error","connection_error","complete"].includes(msg.type)) offline();
        }catch{offline();}
      };
      ws.onerror=offline;ws.onclose=()=>{if(!stopped)onStatus("offline");};
    }catch{offline();}
  })();
  return ()=>{stopped=true;if(ws?.readyState===1)ws.send(JSON.stringify({id,type:"stop"}));close();};
}
