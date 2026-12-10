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
  assert.deepEqual(await (await teamSettings(teammate)).json(),{members:[owner,third].sort(),sharing:false});
  assert.deepEqual(await (await find(teammate,[owner,third])).json(),{busy:[],unavailable:[owner,third]});
  assert.equal((await find(teammate,["stranger@example.test"])).status,400);
  assert.equal((await find("outside@example.test",[owner])).status,403);
  assert.equal((await teamSettings(owner,true)).status,200);
  assert.equal((await teamSettings(third,true)).status,200);
  assert.deepEqual(await (await find(teammate,[owner,third])).json(),{busy:[{start:event.start,end:event.end}],unavailable:[]});
  assert.equal((await teamSettings(owner,false)).status,200);
  assert.deepEqual(await (await find(teammate,[owner,third])).json(),{busy:[],unavailable:[owner]});
  assert.equal((await request(owner,"DELETE","/"+id)).status,200);
});
