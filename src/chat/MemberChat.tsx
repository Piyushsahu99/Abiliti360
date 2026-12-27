import {useEffect,useRef,useState} from "react";
import {Link,useSearchParams} from "react-router-dom";
import {useMemberSession} from "../account/useMemberProfile";
import {chat,memberChatReady,watchThread,type Thread} from "./api";
import {MessageSquare,ShieldCheck,RefreshCw,Send} from "lucide-react";
export default function MemberChat(){
 const {member,retry}=useMemberSession(memberChatReady);
 if(!memberChatReady)return <section className="exBox"><h2>Member conversations</h2><p>Private messaging is not enabled in this deployment. Use moderated community discussions instead.</p><Link to="/community">Open community</Link></section>;
 if(member==="loading")return <p role="status">Opening member conversations…</p>;
 if(member==="unavailable")return <p role="alert">Could not read your account. <button onClick={retry}>Retry</button></p>;
 if(member==="guest")return <section className="exBox"><h2>Member conversations</h2><p>Sign in with a verified email. Messaging requires mutual consent and is for adults.</p><Link to="/account">Sign in</Link></section>;
 return <Inbox key={member.identity} owner={member.identity} staff={member.groups.some(g=>g==="Moderator"||g==="Administrator")}/>;
}
function Inbox({owner,staff}:{owner:string;staff:boolean}){
 const [params]=useSearchParams();
 const post=params.get("member")||"",kind=params.get("kind")||"Post";
 const [enabled,setEnabled]=useState(false),[adult,setAdult]=useState(false),[rows,setRows]=useState<Thread[]>([]),[selected,setSelected]=useState(""),[thread,setThread]=useState<Thread>(),[busy,setBusy]=useState(false),[ready,setReady]=useState(false),[error,setError]=useState(""),[note,setNote]=useState(""),[text,setText]=useState(""),[reason,setReason]=useState("Harassment"),[reconnect,setReconnect]=useState(0),[network,setNetwork]=useState<"connecting"|"live"|"offline">("offline"),[reports,setReports]=useState<{id:string;reason:string;time:number}[]>([]),[reportOpen,setReportOpen]=useState(false);
 const mounted=useRef(true), current=useRef(""), readVersion=useRef(0), pendingNonce=useRef("");
 async function refresh(){
  const [profile,list]=await Promise.all([chat.profile(owner),chat.list(owner)]);
  if(mounted.current){setEnabled(profile.enabled);setRows(list);setReady(true);}
 }
 async function read(id:string){
  const seq=++readVersion.current;
  try{const data=await chat.read(owner,id);if(mounted.current&&current.current===id&&readVersion.current===seq)setThread(data);}
  catch{if(mounted.current&&current.current===id&&readVersion.current===seq){setThread(undefined);setError("Conversation unavailable. Refresh or choose another conversation.");}}
 }
 useEffect(()=>{mounted.current=true;void refresh().catch(()=>setError("Could not load conversations. Try refresh."));return()=>{mounted.current=false;};},[]);
 useEffect(()=>{current.current=selected;setThread(undefined);setText("");pendingNonce.current="";setReportOpen(false);if(!selected)return;void read(selected);},[selected]);
 useEffect(()=>{if(!selected||!thread||!["Pending","Accepted"].includes(thread.state))return;return watchThread(owner,selected,()=>{void read(selected);void refresh().catch(()=>{});},setNetwork);},[selected,thread?.state,reconnect]);
 async function run(fn:()=>Promise<unknown>,message:string){setBusy(true);setError("");setNote("");try{await fn();await refresh();if(current.current)await read(current.current);setNote(message);return true;}catch{setError("Action unavailable. Check your connection or the member’s permissions and try again.");return false;}finally{setBusy(false);}}
 return <section className="memberChat exBox" aria-label="Private member conversations">
  <h2><MessageSquare size={23} aria-hidden="true"/> Member conversations</h2>
  <p>For signed-in adults. A message request does not include a message body. The recipient must accept before you can chat. Do not share IDs, home addresses, payments or urgent help requests.</p>
  <div role="status">{note}</div>{error&&<p role="alert">{error}</p>}
  <button type="button" disabled={busy} onClick={()=>void run(async()=>{if(selected)await read(selected);},"Conversations refreshed.")}><RefreshCw size={17} aria-hidden="true"/> Refresh conversations</button>
  {ready && <section className="exBox"><h3><ShieldCheck size={20} aria-hidden="true"/> Message permissions</h3>
   {enabled?<><p>Message requests are enabled. Turning them off pauses new and existing message sending.</p><button disabled={busy} onClick={()=>void run(()=>chat.opt(owner,false,false),"Message requests disabled.")}>Disable message requests</button></>:<><label><input type="checkbox" checked={adult} onChange={e=>setAdult(e.target.checked)}/> I am 18 or older and I choose to receive requests from community members.</label><button className="primary" disabled={busy||!adult} onClick={()=>void run(()=>chat.opt(owner,true,adult),"Message requests enabled.")}>Enable message requests</button></>}
   {enabled&&post&&<button className="secondary" disabled={busy} onClick={()=>void run(async()=>{const target=await chat.invite(owner,post,kind);setSelected(target.thread);},"Request created or existing conversation opened.")}>Request private conversation</button>}
  </section>}
  {ready&&<div className="memberChatGrid"><nav aria-label="Conversations" className="exBox"><h3>Inbox</h3>{!rows.length&&<p>No conversations. Open a published community post to request one.</p>}{rows.map(row=><button key={row.thread} aria-pressed={selected===row.thread} onClick={()=>setSelected(row.thread)}>Conversation {row.thread.slice(-6)} · {row.state}</button>)}</nav>
  <section className="exBox"><h3>{thread?"Conversation "+thread.thread.slice(-6):"Choose a conversation"}</h3>
   {thread&&<><p>{thread.state} · expires {new Date(thread.expires*1000).toLocaleDateString("en-IN")}</p>
    {["Pending","Accepted"].includes(thread.state)&&<p role="status">{network==="live"?"Live connection":network==="connecting"?"Connecting to live updates…":"Live updates disconnected — refresh to check messages."}</p>}
    {["Pending","Accepted"].includes(thread.state)&&network==="offline"&&<button onClick={()=>setReconnect(x=>x+1)}>Reconnect live updates</button>}
    {thread.state==="Pending"&&(thread.incoming?<div className="exRow"><button className="primary" disabled={busy||!enabled} onClick={()=>void run(()=>chat.respond(owner,thread.thread,true),"Request accepted.")}>Accept request</button><button disabled={busy} onClick={()=>void run(()=>chat.respond(owner,thread.thread,false),"Request declined.")}>Decline request</button></div>:<p>Waiting for the other person to accept.</p>)}
    {thread.state==="Accepted"&&<><div className="memberMessages" role="log" aria-label="Conversation messages" aria-live="polite">{(thread.messages||[]).map(m=><div key={m.id} className={m.mine?"messageMine":"messageOther"}><strong>{m.mine?"You":"Member"}</strong><p>{m.text}</p><small>{new Date(m.time*1000).toLocaleString("en-IN")}</small></div>)}</div><form onSubmit={e=>{e.preventDefault();if(text.trim()){const nonce=pendingNonce.current||crypto.randomUUID();pendingNonce.current=nonce;void run(()=>chat.send(owner,thread.thread,text,nonce),"Message sent.").then(ok=>{if(ok){setText("");pendingNonce.current="";}});}}}><label>Message<textarea maxLength={500} required value={text} onChange={e=>{pendingNonce.current="";setText(e.target.value);}}/></label><button className="primary" disabled={busy||!enabled||!text.trim()}><Send size={17} aria-hidden="true"/> Send message</button></form></>}
    {["Pending","Accepted"].includes(thread.state)&&<div className="exBox"><button disabled={busy} onClick={()=>setReportOpen(x=>!x)}>{reportOpen?"Cancel safety action":"Block or report member"}</button>{reportOpen&&<><p>Blocking or reporting ends the conversation and removes its message history.</p><button disabled={busy} onClick={()=>void run(()=>chat.block(owner,thread.thread),"Member blocked.")}>Confirm block</button><label>Safety reason<select value={reason} onChange={e=>setReason(e.target.value)}>{["Harassment","Pressure for payment","Unsafe contact","Other concern"].map(r=><option key={r}>{r}</option>)}</select></label><button disabled={busy} onClick={()=>void run(()=>chat.report(owner,thread.thread,reason),"Safety report sent and member blocked.")}>Report and block</button></>}</div>}
   </>}
  </section></div>}
  {staff&&<section className="exBox"><h3>Moderation reports</h3><button disabled={busy} onClick={()=>void run(async()=>setReports(await chat.reports(owner)),"Reports refreshed.")}>Load chat reports</button>{reports.map(r=><p key={r.id}>{r.reason} · {new Date(r.time*1000).toLocaleDateString("en-IN")}</p>)}</section>}
 </section>;
}
