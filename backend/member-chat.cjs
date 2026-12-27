// AppSync Lambda data source. Conversation contents are only queried by a participant,
// never included in WebSocket subscription payloads, metrics, or logs.
const crypto = require("node:crypto");
const hash = value => crypto.createHash("sha256").update(value).digest("hex");
const idValid = v => typeof v === "string" && /^[a-f0-9]{64}$/.test(v);
const postValid = v => typeof v === "string" && /^\d{4}-\d\d-\d\dT[0-9:.]+Z_[a-f0-9-]{36}$/i.test(v);
const key = (pk,sk) => ({pk,sk});
const profileKey = u => key("U#"+u,"PROFILE");
const inboxKey = (u,id) => key("U#"+u,"T#"+id);
const threadKey = id => key("T#"+id,"META");
const blockKey = (u,v) => key("U#"+u,"BLOCK#"+v);
const active = (row,now) => row && row.expires > now;
const fail = () => { throw new Error("Request unavailable"); };
const ttl = 30*86400;
const status = (row, user) => ({thread:row.pk.slice(2),state:row.state, incoming:row.requester!==user, title:"Private conversation",expires:row.expires,version:row.version});
const revision = () => crypto.randomUUID();
async function action(name,args,user,{get,list,write,resolvePost,now,staff=false}) {
  if (!idValid(user)) fail();
  const own = await get(profileKey(user));
  if(name==="chatReports"){
    if(!staff) fail();
    return (await list("REPORT","",50)).filter(r=>active(r,now)).map(r=>({id:hash(r.sk),reason:r.reason,time:r.time}));
  }
  if(name==="chatProfile") return {enabled:own?.enabled===true};
  if(name==="chatOptIn") {
    if(typeof args.enabled!=="boolean" || (args.enabled && args.adult!==true)) fail();
    await write([{old:own,row:{...profileKey(user),enabled:args.enabled,version:revision(),lastRequest:own?.lastRequest||0}}]);
    return {enabled:args.enabled};
  }
  if(name==="chatList") {
    const index=await list("U#"+user,"T#",50);
    const rows=await Promise.all(index.filter(r=>active(r,now)).map(r=>get(threadKey(r.sk.slice(2)))));
    return rows.filter(r=>active(r,now)&&r.members.includes(user)).map(r=>status(r,user));
  }
  if(name==="chatRequest") {
    if(!own?.enabled||!postValid(args.post)||!["Post","Comment"].includes(args.kind)) fail();
    const author=await resolvePost(args.post,args.kind);
    if(!idValid(author)||author===user) fail();
    const target=await get(profileKey(author));
    if(!target?.enabled || await get(blockKey(user,author)) || await get(blockKey(author,user))) fail();
    const members=[user,author].sort(), thread=hash(members.join(":"));
    const old=await get(threadKey(thread));
    if(active(old,now)) return status(old,user);
    if(now-(own.lastRequest||0)<60) fail();
    const links=await list("U#"+user,"T#",50);
    const otherLinks=await list("U#"+author,"T#",50);
    if(links.length>=50||otherLinks.length>=50) fail();
    const row={...threadKey(thread),members,requester:user,state:"Pending",expires:now+ttl,version:revision(),messages:[]};
    const indexes=await Promise.all(members.map(u=>get(inboxKey(u,thread))));
    await write([{old,row},{old:own,row:{...own,lastRequest:now,version:revision()}},...members.map((u,i)=>({old:indexes[i],row:{...inboxKey(u,thread),expires:row.expires,version:revision()}}))], [
      {row:target},{absent:blockKey(user,author)},{absent:blockKey(author,user)}
    ]);
    return status(row,user);
  }
  if(name==="chatErase") {
    // Close and erase all linked threads before account deletion; if any write conflicts, retry.
    const indexes=await list("U#"+user,"T#",100);
    if(indexes.length>=100) fail();
    if(own?.enabled) await write([{old:own,row:{...own,enabled:false,version:revision()}}]);
    for(const idx of indexes){
      const row=await get(threadKey(idx.sk.slice(2)));
      if(row?.members?.includes(user)){
        const other=row.members.find(u=>u!==user);
        const otherIdx=await get(inboxKey(other,idx.sk.slice(2)));
        await write([{old:row,remove:true},{old:idx,remove:true},...(otherIdx?[{old:otherIdx,remove:true}]:[])]);
      } else await write([{old:idx,remove:true}]);
    }
    const latest=await get(profileKey(user));
    if(latest) await write([{old:latest,remove:true}]);
    // Block records are non-public, contain only pseudonymous keys and age out.
    return {enabled:false};
  }
  if(!idValid(args.thread)) fail();
  const row=await get(threadKey(args.thread));
  if(!active(row,now)||!row.members.includes(user)) fail();
  const other=row.members.find(u=>u!==user);
  if(name==="onChatChange") { if(row.state!=="Accepted"&&row.state!=="Pending") fail(); return null; }
  if(name==="chatRead") return {...status(row,user),messages:row.messages.map(m=>({id:m.id,mine:m.sender===user,text:m.text,time:m.time}))};
  const next={...row,version:revision()};
  if(name==="chatRespond"){
    if(row.state!=="Pending"||row.requester===user||typeof args.accept!=="boolean"||!own?.enabled) fail();
    const peer=await get(profileKey(other));
    if(!peer?.enabled) fail();
    next.state=args.accept?"Accepted":"Declined";
    await write([{old:row,row:next}],[{row:own},{row:peer},{absent:blockKey(user,other)},{absent:blockKey(other,user)}]);
  } else if(name==="chatSend"){
    const text=typeof args.text==="string"?args.text.trim():"";
    if(row.state!=="Accepted"||!own?.enabled||!text||text.length>500||!/^[-a-f0-9]{36}$/i.test(args.nonce||"")) fail();
    // No attachments, links, phone numbers, identifiers or control characters.
    if(/(?:https?:|www\.|@|\d{7,}|[\x00-\x08\x0b\x0c\x0e-\x1f])/i.test(text)) fail();
    const peer=await get(profileKey(other));
    if(!peer?.enabled||await get(blockKey(user,other))||await get(blockKey(other,user))) fail();
    if(row.messages.some(m=>m.id===args.nonce&&m.sender===user)) return {thread:args.thread,version:row.version};
    const last=row.messages.filter(m=>m.sender===user).at(-1);
    if(last && now-last.time<2) fail();
    next.messages=[...row.messages,{id:args.nonce,sender:user,text,time:now}].slice(-50);
    await write([{old:row,row:next}],[{row:own},{row:peer},{absent:blockKey(user,other)},{absent:blockKey(other,user)}]);
  } else if(name==="chatBlock"||name==="chatReport"){
    const prior=await get(blockKey(user,other));
    next.state="Blocked";
    next.messages=[]; // participants lose conversation content when blocked
    const rows=[{old:row,row:next},{old:prior,row:{...blockKey(user,other),expires:now+365*86400,version:revision()}}];
    if(name==="chatReport"){
      if(!["Harassment","Pressure for payment","Unsafe contact","Other concern"].includes(args.reason)) fail();
      // No message text, email or disability details in moderation record.
      const reportKey=key("REPORT",args.thread+"#"+user);
      const old=await get(reportKey);
      rows.push({old,row:{...reportKey,reason:args.reason,time:now,expires:now+30*86400,version:revision()}});
    }
    await write(rows);
  } else fail();
  return {thread:args.thread,version:next.version};
}
exports.action=action;
exports.hash=hash;
exports.handler=async event=>{
  const {sub,claims}=event.identity||{};
  if(typeof sub!=="string"||String(claims?.email_verified)!=="true") fail();
  const d=require("@aws-sdk/client-dynamodb"), {marshall,unmarshall}=require("@aws-sdk/util-dynamodb");
  const db=new d.DynamoDBClient({}), table=process.env.TABLE;
  const get=async k=>{const x=await db.send(new d.GetItemCommand({TableName:table,Key:marshall(k),ConsistentRead:true}));return x.Item&&unmarshall(x.Item);};
  const list=async(pk,prefix,limit)=>{
    const result=await db.send(new d.QueryCommand({TableName:table,KeyConditionExpression:prefix?"pk = :p AND begins_with(sk,:s)":"pk = :p",ExpressionAttributeValues:marshall(prefix?{":p":pk,":s":prefix}:{":p":pk}),Limit:limit,ConsistentRead:true}));
    return (result.Items||[]).map(row=>unmarshall(row));
  };
  const versionGuard=old=>old?{ConditionExpression:"#v = :v",ExpressionAttributeNames:{"#v":"version"},ExpressionAttributeValues:marshall({":v":old.version})}:{ConditionExpression:"attribute_not_exists(pk)"};
  const write=async(changes,checks=[])=>{
    const tx=changes.map(c=>c.remove?{Delete:{TableName:table,Key:marshall(key(c.old.pk,c.old.sk)),...versionGuard(c.old)}}:{Put:{TableName:table,Item:marshall(c.row),...versionGuard(c.old)}});
    for(const check of checks) tx.push({ConditionCheck:{TableName:table,Key:marshall(check.absent||key(check.row.pk,check.row.sk)),...versionGuard(check.row)}});
    await db.send(new d.TransactWriteItemsCommand({TransactItems:tx}));
  };
  const resolvePost=async(id,kind)=>{
    const response=await db.send(new d.GetItemCommand({TableName:process.env.COMMUNITY,Key:marshall({id,kind}),ConsistentRead:true,ProjectionExpression:"#o,#s",ExpressionAttributeNames:{"#o":"owner","#s":"state"}}));
    const row=response.Item&&unmarshall(response.Item);
    if(row?.state!=="published"||!row.owner?.endsWith("#"+kind)) return;
    return hash(row.owner.split("#")[0]);
  };
  const name=event.info?.fieldName;
  const groups=claims["cognito:groups"];
  const staff=Array.isArray(groups) && groups.some(g=>g==="Moderator"||g==="Administrator");
  try{return await action(name,event.arguments||{},hash(sub),{get,list,write,resolvePost,now:Math.floor(Date.now()/1000),staff});}catch{fail();}
};
