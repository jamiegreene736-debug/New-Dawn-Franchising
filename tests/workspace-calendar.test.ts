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
  app.use(workspaceCalendarRouter());
  const server=app.listen(0,"127.0.0.1");
  await new Promise<void>(done=>server.once("listening",done));t.after(()=>new Promise<void>(done=>server.close(()=>done())));
  const base="http://127.0.0.1:"+(server.address() as AddressInfo).port+"/workspace";
  const id=randomUUID();
  const data={requestId:id,title:"Private hold",start:event.start,end:event.end,location:"",attendees:[]};
  const request=(staff:string,method:string,path="",payload?:unknown)=>fetch(base+path,{method,headers:{staff,"content-type":"application/json"},body:payload ? JSON.stringify(payload):undefined});
  assert.equal((await request("chris","POST","",data)).status,201);
  assert.equal((await request("chris","POST","",data)).status,201);
  const query="?"+new URLSearchParams({start:event.start,end:event.end});
  assert.equal((await (await request("chris","GET",query)).json()).events.length,1);
  assert.equal((await (await request("dylan","GET",query)).json()).events.length,0);
  assert.equal((await request("dylan","DELETE","/"+id)).status,404);
  assert.equal((await request("chris","DELETE","/"+id)).status,200);
});
