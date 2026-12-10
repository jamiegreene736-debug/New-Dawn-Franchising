import assert from "node:assert/strict";
import { test } from "node:test";
import { randomUUID } from "node:crypto";
import type { AddressInfo } from "node:net";
import express from "express";
import pg from "pg";
import { availableTimes, type MeetingRequest } from "../shared/workspace-calendar";

const day=new Date("2028-04-05T00:00:00");
const event={id:"event",title:"Booked",busy:true,allDay:false,location:"",start:new Date("2028-04-05T10:00:00").toISOString(),end:new Date("2028-04-05T11:00:00").toISOString()};

test("shared availability excludes conflicts and all-day holds but allows back-to-back meetings",()=>{
  const slots=availableTimes(day,[event],30,day).map(d=>d.getHours()+":"+d.getMinutes());
  assert.ok(slots.includes("9:30"));
  assert.ok(!slots.includes("10:30"));
  assert.ok(slots.includes("11:0"));
  assert.equal(availableTimes(day,[{...event,allDay:true,start:"2028-04-05",end:"2028-04-06"}],60,day).length,0);
  assert.equal(availableTimes(day,[{...event,busy:false}],30,day).length,16);
});

test("provider adapters expand recurring instances, follow page cursors and reuse invitation IDs", async t=>{
  const {readAgenda,createMeeting}=await import("../server/workspace-calendar");
  const logs:{url:string;body:any}[]=[];
  t.mock.method(globalThis,"fetch",async(url:string,init:RequestInit)=>{
    logs.push({url,body:init.body ? JSON.parse(String(init.body)):null});
    const microsoft=url.startsWith("https://graph.microsoft.com");
    const result=init.method==="POST" ? {id:"new"} :
      microsoft ? {value:[{id:"ms1",subject:"Staff call",start:{dateTime:"2028-04-05T10:00:00"},end:{dateTime:"2028-04-05T11:00:00"},isAllDay:false,showAs:"busy"}]} :
      new URL(url).searchParams.has("pageToken") ? {items:[]} :
      {items:[{id:"g1",summary:"Office closed",start:{date:"2028-04-05"},end:{date:"2028-04-06"}}],nextPageToken:"more"};
    return Response.json(result);
  });
  const request:MeetingRequest={title:"Team call",requestId:randomUUID(),start:event.start,end:event.end,attendees:["staff@example.test"],location:""};
  const access={accessToken:"fixture",email:"owner@example.test",provider:"google" as const};
  assert.equal((await readAgenda(access,event.start,event.end))[0].allDay,true);
  assert.ok(logs[0].url.includes("singleEvents=true") && logs[1].url.includes("pageToken=more"));
  await createMeeting(access,request);
  assert.equal(logs.at(-1)?.body.id,request.requestId.replaceAll("-",""));
  const ms={...access,provider:"microsoft" as const};
  assert.equal((await readAgenda(ms,event.start,event.end))[0].start,"2028-04-05T10:00:00Z");
  await createMeeting(ms,request);
  assert.equal(logs.at(-1)?.body.transactionId,request.requestId);
  assert.equal(logs.at(-1)?.body.attendees[0].emailAddress.address,"staff@example.test");
});

test("Google and Microsoft team availability omit event details and treat inaccessible or incomplete schedules as unknown", async t => {
  const {providerAvailability}=await import("../server/workspace-calendar");
  const users=["owner@example.test","guest@example.test","unshared@example.test","absent@example.test"];
  const start="2028-04-05T14:00:00.000Z", end="2028-04-05T15:00:00.000Z";
  let deny=false;
  t.mock.method(globalThis,"fetch",async (url:string, init:RequestInit)=>{
    if(deny) return new Response(null,{status:403});
    const body=JSON.parse(String(init.body));
    assert.equal(init.method,"POST");
    if(url.endsWith("/freeBusy")){
      assert.deepEqual(body.items,users.map(id=>({id})));
      return Response.json({calendars:{
        [users[0]]:{busy:[{start:"2028-04-05T13:45:00Z",end:"2028-04-05T14:10:00Z"}]},
        [users[1]]:{busy:[{start:"2028-04-05T14:05:00Z",end:"2028-04-05T14:20:00Z"}]},
        [users[2]]:{errors:[{reason:"notFound"}]},
      }});
    }
    assert.ok(url.endsWith("/me/calendar/getSchedule"));
    assert.deepEqual(body.schedules,users);
    assert.equal(body.availabilityViewInterval,5);
    assert.equal(body.startTime.timeZone,"UTC");
    return Response.json({value:[
      {scheduleId:users[0].toUpperCase(),availabilityView:"220000000000",scheduleItems:[{subject:"Private subject",location:"Secret address"}]},
      {scheduleId:users[1],availabilityView:"011200000000"},
      {scheduleId:users[2],error:{responseCode:"ErrorMailRecipientNotFound"}},
      {scheduleId:users[3],availabilityView:"0"},
    ]});
  });
  for(const provider of ["google","microsoft"] as const){
    const access={email:users[0],provider,accessToken:"fixture"};
    assert.deepEqual(await providerAvailability(access,users,start,end),{
      busy:[{start,end:"2028-04-05T14:20:00.000Z"}],unavailable:users.slice(2),
    });
    await assert.rejects(providerAvailability({...access,transport:"imap"},users,start,end),/Connect Google or Microsoft/);
  }
  deny=true;
  await assert.rejects(providerAvailability({email:users[0],provider:"google",accessToken:"fixture"},users,start,end),/Reconnect/);
});

test("workspace calendar persists and isolates each staff member's events", {skip:!process.env.DESK_TEST_DATABASE_URL}, async t=>{
  const url=new URL(process.env.DESK_TEST_DATABASE_URL!);
  assert.ok(["localhost","127.0.0.1"].includes(url.hostname));
  const schema="calendar_test_"+randomUUID().replaceAll("-","");
  const setup=new pg.Client({connectionString:url.href});await setup.connect();
  await setup.query("CREATE SCHEMA "+schema);
  t.after(async()=>{try{await setup.query("DROP SCHEMA "+schema+" CASCADE");}finally{await setup.end();}});
  // Use a dedicated connection and inject it only for the calendar's SQL calls.
  const conn=new pg.Client({connectionString:url.href});await conn.connect();await conn.query("SET search_path TO "+schema);
  t.after(()=>conn.end());
  const {workspaceCalendarRouter,workspaceCalendarSchema}=await import("../server/workspace-calendar");
  const {pool}=await import("../server/db");
  t.mock.method(pool,"query",conn.query.bind(conn));
  await conn.query(workspaceCalendarSchema);
  const app=express();
  app.use(express.json(),(req,_res,next)=>{Object.assign(req,{session:{adminId:req.header("staff")}});next();});
  const owner="chris@example.test", teammate="dylan@example.test", third="third@example.test";
  app.use(workspaceCalendarRouter([owner,teammate,third]));
  const server=app.listen(0,"127.0.0.1");
  await new Promise<void>(done=>server.once("listening",done));t.after(()=>new Promise<void>(done=>server.close(()=>done())));
  const base="http://127.0.0.1:"+(server.address() as AddressInfo).port+"/workspace";
  const id=randomUUID();
  const data={requestId:id,title:"Private hold",start:event.start,end:event.end,location:"",attendees:[]};
  const request=(staff:string,method:string,path="",payload?:unknown)=>fetch(base+path,{method,headers:{staff,"content-type":"application/json"},body:payload ? JSON.stringify(payload):undefined});
  assert.equal((await request(owner,"POST","",data)).status,201);
  assert.equal((await request(owner,"POST","",data)).status,201);
  const query="?"+new URLSearchParams({start:event.start,end:event.end});
  assert.equal((await (await request(owner,"GET",query)).json()).events.length,1);
  assert.equal((await (await request(teammate,"GET",query)).json()).events.length,0);
  assert.equal((await request(teammate,"DELETE","/"+id)).status,404);
  const settings=base.replace(/workspace$/,"team/settings");
  const teamSettings=(staff:string,share?:boolean)=>fetch(settings,{method:share===undefined?"GET":"POST",headers:{staff,"content-type":"application/json"},
    body:share===undefined ? undefined : JSON.stringify({sharing:share})});
  const find=(staff:string,members:string[])=>request(staff,"POST","/availability",{members,start:event.start,end:event.end});
  assert.deepEqual(await (await find(owner,[])).json(),{busy:[{start:event.start,end:event.end}],unavailable:[]});
  assert.deepEqual(await (await find(teammate,[])).json(),{busy:[],unavailable:[]});
  assert.deepEqual(await (await teamSettings(teammate)).json(),{members:[owner,third].sort(),sharing:false});
  assert.deepEqual(await (await find(teammate,[owner,third])).json(),{busy:[],unavailable:[owner,third]});
  assert.equal((await find(teammate,["stranger@example.test"])).status,400);
  assert.equal((await find("outside@example.test",[owner])).status,403);
  assert.equal((await teamSettings(owner,true)).status,200);
  assert.equal((await teamSettings(third,true)).status,200);
  assert.deepEqual(await (await find(teammate,[owner,third])).json(),{busy:[{start:event.start,end:event.end}],unavailable:[]});
  assert.equal((await teamSettings(owner,false)).status,200);
  assert.deepEqual(await (await find(teammate,[owner,third])).json(),{busy:[],unavailable:[owner]});
  const initial = (await (await request(owner,"GET",query)).json()).events[0];
  const updatePath = "/events/" + id;
  const update = { version: initial.change.version, notifyGuests:false, title:"Moved hold" };
  assert.equal((await request(teammate,"PATCH",updatePath,update)).status,404);
  assert.equal((await request(owner,"PATCH",updatePath,update)).status,200);
  const updated = (await (await request(owner,"GET",query)).json()).events[0];
  assert.equal(updated.title,"Moved hold");
  assert.notEqual(updated.change.version,initial.change.version);
  assert.equal((await request(owner,"DELETE",updatePath,{version:update.version,notifyGuests:false})).status,409);
  assert.equal((await request(teammate,"DELETE",updatePath,{version:updated.change.version,notifyGuests:false})).status,404);
  assert.equal((await request(owner,"DELETE",updatePath,{version:updated.change.version,notifyGuests:false})).status,200);
  assert.equal((await request(owner,"DELETE","/"+id)).status,404);
});

test("booking slots follow the host’s IANA time zone across daylight saving and omit busy intervals", async()=>{
  const {bookingSlots}=await import("../shared/workspace-calendar");
  const hours={timezone:"America/New_York",weekdays:[1,5],startMinute:540,endMinute:600,minutes:30};
  const slots=bookingSlots(hours,new Date("2028-03-10T00:00Z"),new Date("2028-03-14T00:00Z"),[
    {start:"2028-03-13T13:00Z",end:"2028-03-13T13:30Z"},
  ]);
  assert.deepEqual(slots,["2028-03-10T14:00:00.000Z","2028-03-10T14:30:00.000Z","2028-03-13T13:30:00.000Z"]);
});

test("conferencing uses provider-generated join URLs and a stable request ID",async t=>{
  const {createMeeting}=await import("../server/workspace-calendar");
  const request={requestId:randomUUID(),title:"Fixture",start:event.start,end:event.end,attendees:[],location:""};
  const logs:{url:string;body:any}[]=[];
  t.mock.method(globalThis,"fetch",async(url:string,init:RequestInit)=>{
    logs.push({url,body:JSON.parse(String(init.body))});
    return Response.json(url.includes("googleapis")?{hangoutLink:"https://meet.google.com/fixture"}:{onlineMeeting:{joinUrl:"https://teams.microsoft.com/fixture"}});
  });
  const google={provider:"google" as const,email:"example@example.test",accessToken:"fixture"};
  assert.equal((await createMeeting(google,{...request,conference:"meet"})).joinUrl,"https://meet.google.com/fixture");
  assert.equal(new URL(logs[0].url).searchParams.get("conferenceDataVersion"),"1");
  assert.deepEqual(logs[0].body.conferenceData.createRequest,{requestId:request.requestId,conferenceSolutionKey:{type:"hangoutsMeet"}});
  assert.equal((await createMeeting({...google,provider:"microsoft"},{...request,conference:"teams"})).joinUrl,"https://teams.microsoft.com/fixture");
  assert.equal(logs[1].body.isOnlineMeeting,true);
  assert.equal(logs[1].body.onlineMeetingProvider,"teamsForBusiness");
  await assert.rejects(createMeeting(google,{...request,conference:"teams"}),/supported/);
  assert.equal(logs.length,2);
});

test("public booking pages hide private details, serialize reservations, replay confirmations and revoke links", {skip:!process.env.DESK_TEST_DATABASE_URL},async t=>{
  const url=new URL(process.env.DESK_TEST_DATABASE_URL!);
  assert.ok(["127.0.0.1","localhost"].includes(url.hostname));
  const schema="booking_test_"+randomUUID().replaceAll("-","");
  const setup=new pg.Client({connectionString:url.href});await setup.connect();
  await setup.query("CREATE SCHEMA "+schema);
  const scoped=new pg.Pool({connectionString:url.href,options:"-c search_path="+schema});
  t.after(async()=>{await scoped.end();await setup.query("DROP SCHEMA "+schema+" CASCADE");await setup.end();});
  const {pool}=await import("../server/db");
  const {workspaceCalendarSchema,workspaceCalendarRouter}=await import("../server/workspace-calendar");
  const {publicBookingRouter}=await import("../server/calendar-bookings");
  t.mock.method(pool,"query",scoped.query.bind(scoped));
  t.mock.method(pool,"connect",scoped.connect.bind(scoped));
  await scoped.query(workspaceCalendarSchema);
  const owner="fixture@example.test",app=express();
  app.use(express.json(),express.urlencoded({extended:false}));
  app.use("/settings",(req,_res,next)=>{Object.assign(req,{session:{adminId:owner}});next();},workspaceCalendarRouter([owner]));
  let eligible=true, checkProvider=false;
  const providerId=randomUUID();
  app.use("/book",publicBookingRouter(async(requestOwner,id)=>{
    assert.ok(checkProvider);assert.equal(requestOwner,owner);assert.equal(id,providerId);
    // The provider was disconnected after free/busy returned and before the booking is committed.
    await scoped.query("DELETE FROM staff_mailboxes WHERE owner_id=$1 AND id=$2",[owner,id]);
    return [];
  },()=>eligible));
  const server=app.listen(0,"127.0.0.1");
  await new Promise<void>(done=>server.once("listening",done));
  t.after(()=>new Promise<void>(done=>server.close(()=>done())));
  const base="http://127.0.0.1:"+(server.address() as AddressInfo).port;
  const json=(path:string,data:unknown)=>fetch(base+path,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(data)});
  const settings="/settings/booking/settings";
  const {link}=await (await json(settings,{account:"workspace",timezone:"UTC",startMinute:0,endMinute:1440,minutes:30,weekdays:[0,1,2,3,4,5,6]})).json();
  const path="/book/"+link.token;
  const list=async()=>await (await fetch(base+path)).text();
  const first=await list();
  const [occupied,target,again,afterDisconnect,overflow]=[...first.matchAll(/<option value="([^"]+)"/g)].map(match=>match[1]);
  await scoped.query("INSERT INTO staff_calendar_events(owner_id,id,title,location,starts_at,ends_at) VALUES($1,$2,'Confidential subject','Hidden room',$3,$4)",[owner,randomUUID(),occupied,new Date(Date.parse(occupied)+1800000)]);
  const listing=await list();
  assert.ok(!listing.includes(occupied) && !listing.includes("Confidential subject") && !listing.includes("Hidden room") && !listing.includes(owner));
  const data={requestId:randomUUID(),start:target,name:"Guest",email:"guest@example.test"};
  assert.equal((await json(path,{...data,start:occupied})).status,409);
  const other={...data,name:"Another",requestId:randomUUID()};
  const responses=await Promise.all([json(path,data),json(path,other)]);
  assert.deepEqual(responses.map(r=>r.status).sort(),[200,409]);
  const index=responses.findIndex(r=>r.ok);
  const confirmed=await responses[index].text(),winner=index===0?data:other;
  const cancel=confirmed.match(/href="(\/book\/cancel\/[^"]+)"/)![1];
  assert.equal(await (await json(path,winner)).text(),confirmed);
  assert.equal((await json(path,{...winner,name:"Changed"})).status,409);
  assert.ok(!(await list()).includes(target));
  eligible=false;
  assert.equal((await fetch(base+path)).status,404);
  assert.equal((await json(path,winner)).status,404);
  eligible=true;
  const rotated=await json(settings+"/rotate",{});
  assert.equal(rotated.status,200);
  const rotatedPath="/book/"+(await rotated.json()).link.token;
  assert.equal((await fetch(base+path)).status,404);
  assert.equal((await fetch(base+cancel)).status,200);
  assert.equal((await scoped.query("SELECT 1 FROM staff_calendar_events WHERE public_booking")).rowCount,1);
  assert.equal((await fetch(base+cancel,{method:"POST"})).status,200);
  assert.equal((await scoped.query("SELECT 1 FROM staff_calendar_events WHERE public_booking")).rowCount,0);
  const same={...data,start:again,requestId:randomUUID()};
  const identical=await Promise.all([json(rotatedPath,same),json(rotatedPath,same)]);
  assert.deepEqual(identical.map(r=>r.status),[200,200]);
  assert.equal(await identical[0].text(),await identical[1].text());
  assert.equal((await scoped.query("SELECT 1 FROM staff_calendar_events WHERE public_booking")).rowCount,1);
  for(let i=0;i<4;i++)await scoped.query(`INSERT INTO staff_booking_receipts
    (owner_id,request_id,event_id,cancel_token,guest_name,guest_email,starts_at) VALUES($1,$2,$3,$4,'Limit','limit@example.test',now())`,[owner,randomUUID(),randomUUID(),randomUUID()]);
  assert.equal((await json(rotatedPath,{...same,requestId:randomUUID(),email:"limit@example.test",start:overflow})).status,429);
  await scoped.query("CREATE TABLE staff_mailboxes(owner_id text,id uuid PRIMARY KEY)");
  await scoped.query("INSERT INTO staff_mailboxes VALUES($1,$2)",[owner,providerId]);
  await scoped.query("UPDATE staff_booking_links SET account=$1 WHERE owner_id=$2",[providerId,owner]);
  checkProvider=true;
  assert.equal((await json(rotatedPath,{...data,requestId:randomUUID(),start:afterDisconnect})).status,409);
  assert.equal((await scoped.query("SELECT 1 FROM staff_calendar_events WHERE public_booking")).rowCount,1);
});

test("event proposals read the sender and explicit time while ignoring quoted or past dates",async()=>{
  const {eventDraftFromMail}=await import("../shared/workspace-calendar");
  const m={subject:"Re: Site tour",from:"Dylan <guest@example.test>",replyTo:"",to:"host@example.test",
    body:"The original slot was 2027-04-11T13:00:00Z. How about 2028-04-12T11:30:00-04:00?\n> 2028-05-01T12:00:00Z"};
  assert.deepEqual(eventDraftFromMail(m,"host@example.test",Date.parse("2028-01-01")),{
    title:"Site tour",start:"2028-04-12T15:30:00.000Z",attendees:["guest@example.test"],
  });
});

test("Zoom produces one participant link per request and never returns the host start link",async t=>{
  const {zoomMeeting,zoomEnabled}=await import("../server/calendar-zoom");
  const {pool}=await import("../server/db");
  const host="fixture@example.test";
  const env={STAFF_ZOOM_CLIENT_ID:"fixture",STAFF_ZOOM_CLIENT_SECRET:"fixture",STAFF_ZOOM_ACCOUNT_ID:"fixture",STAFF_ZOOM_HOST_EMAILS:host};
  for(const [key,value] of Object.entries(env)){
    const previous=process.env[key];process.env[key]=value;
    t.after(()=>{if(previous===undefined)delete process.env[key];else process.env[key]=previous;});
  }
  assert.equal(zoomEnabled("unlisted@example.test"),false);
  const request={requestId:randomUUID(),title:"Room test",start:event.start,end:event.end,attendees:[],location:""};
  let row:{fingerprint:string;join_url?:string}|undefined;
  t.mock.method(pool,"query",async(sql:string,args:string[])=>{
    if(sql.startsWith("INSERT")){row={fingerprint:args[2]};return {rowCount:1};}
    if(sql.startsWith("UPDATE")){row!.join_url=args[2];return {rowCount:1};}
    return {rows:row?[row]:[],rowCount:row?1:0};
  });
  let creates=0;
  t.mock.method(globalThis,"fetch",async(url:string,init:RequestInit)=>{
    if(url==="https://zoom.us/oauth/token"){
      assert.equal((init.body as URLSearchParams).get("grant_type"),"account_credentials");
      return Response.json({access_token:"fixture-token"});
    }
    assert.equal(url,"https://api.zoom.us/v2/users/fixture%40example.test/meetings");
    assert.equal(JSON.parse(init.body as string).duration,60);
    creates++;
    return Response.json({start_url:"https://zoom.us/private-host-link",join_url:"https://zoom.us/j/fixture"});
  });
  for(let i=0;i<2;i++)assert.equal(await zoomMeeting(host,request),"https://zoom.us/j/fixture");
  assert.equal(creates,1);
  await assert.rejects(zoomMeeting(host,{...request,title:"Different"}),/changed/);
  await assert.rejects(zoomMeeting("other@example.test",request),/unavailable/);
});

test("calendar edits and cancellations require the organizer, reviewed guests, and current provider version", async t => {
  const { changeProviderEvent } = await import("../server/workspace-calendar-changes");
  const version = '"fixture-tag"';
  const writes: {method:string;url:string;headers:Headers;body?:unknown}[] = [];
  let record: Record<string, unknown> = {};
  let writeStatus = 204;
  t.mock.method(globalThis, "fetch", async (url: string, init:RequestInit) => {
    const headers = new Headers(init.headers);
    assert.equal(headers.get("Authorization"),"Bearer fixture");
    if (!init.method || init.method === "GET") return Response.json(record);
    writes.push({method:init.method,url,headers,body:init.body ? JSON.parse(String(init.body)) : undefined});
    return new Response(null,{status:writeStatus});
  });
  for (const provider of ["google","microsoft"] as const) {
    writes.length = 0; writeStatus = 204;
    const access = {provider, email:"owner@example.test", accessToken:"fixture"};
    const google = provider === "google";
    const base = google
      ? {etag:version,organizer:{self:true},recurringEventId:"series",attendees:[{self:false}],start:{dateTime:event.start}}
      : {"@odata.etag":version,isOrganizer:true,type:"occurrence",attendees:[{type:"required"}],isAllDay:false};
    const edit = {version,notifyGuests:true,title:"Reviewed change"};
    record = base;
    await assert.rejects(changeProviderEvent(access,"event-abc","PATCH",{...edit,version:"stale"}),/changed/);
    await assert.rejects(changeProviderEvent(access,"event-abc","DELETE",{version,notifyGuests:false}),/notifications/);
    record = {...base,...(google ? {organizer:{self:false}} : {isOrganizer:false})};
    await assert.rejects(changeProviderEvent(access,"event-abc","PATCH",edit),/original calendar/);
    record = {...base,...(google ? {recurrence:["RRULE:FREQ=DAILY"]} : {type:"seriesMaster"})};
    await assert.rejects(changeProviderEvent(access,"event-abc","DELETE",edit),/original calendar/);
    record = {...base,...(google ? {start:{date:"2028-04-05"}} : {isAllDay:true})};
    await assert.rejects(changeProviderEvent(access,"event-abc","PATCH",{...edit,start:event.start,end:event.end}),/all-day/);
    assert.equal(writes.length,0);
    record = base;
    await changeProviderEvent(access,"event-abc","PATCH",edit);
    assert.deepEqual(writes[0].body,{[google ? "summary" : "subject"]:"Reviewed change"});
    assert.equal(writes[0].headers.get("If-Match"),version);
    assert.equal(new URL(writes[0].url).pathname.endsWith("/events/event-abc"),true);
    if (google) assert.equal(new URL(writes[0].url).searchParams.get("sendUpdates"),"all");
    writeStatus = 412;
    await assert.rejects(changeProviderEvent(access,"event-abc","DELETE",{version,notifyGuests:true}),/changed/);
    writeStatus = 204;
    await changeProviderEvent(access,"event-abc","DELETE",{version,notifyGuests:true});
    assert.equal(writes.at(-1)?.method,"DELETE");
    assert.equal(writes.at(-1)?.headers.get("If-Match"),version);
  }
});
