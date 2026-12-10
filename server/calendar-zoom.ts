import { createHash } from "node:crypto";
import type { MeetingRequest } from "../shared/workspace-calendar";
import { pool } from "./db";
import { MailError } from "./staff-mailboxes/access";

export const zoomSchema = `CREATE TABLE IF NOT EXISTS staff_zoom_meetings (
  host text NOT NULL, request_id uuid NOT NULL, fingerprint text NOT NULL, join_url text, PRIMARY KEY(host,request_id)
)`;

export function zoomEnabled(email:string) {
  const hosts=(process.env.STAFF_ZOOM_HOST_EMAILS || "").split(",").map(x=>x.trim().toLowerCase());
  return Boolean(process.env.STAFF_ZOOM_CLIENT_ID && process.env.STAFF_ZOOM_CLIENT_SECRET &&
    process.env.STAFF_ZOOM_ACCOUNT_ID && hosts.includes(email.toLowerCase()));
}

export async function zoomMeeting(host:string,input:MeetingRequest) {
  if(!zoomEnabled(host))throw new MailError(409,"Zoom is unavailable for this calendar.");
  const fingerprint=createHash("sha256").update(JSON.stringify([input.title,input.start,input.end])).digest("hex");
  const existing=async()=>{
    const row=(await pool.query("SELECT fingerprint,join_url FROM staff_zoom_meetings WHERE host=$1 AND request_id=$2",[host,input.requestId])).rows[0];
    if(!row || row.fingerprint!==fingerprint)throw new MailError(409,"This meeting request has changed. Reopen the event form.");
    if(!row.join_url)throw new MailError(409,"Zoom creation is pending. Check the host’s Zoom meetings before starting another request.");
    return row.join_url as string;
  };
  if((await pool.query("SELECT 1 FROM staff_zoom_meetings WHERE host=$1 AND request_id=$2",[host,input.requestId])).rowCount)return existing();
  const token=await fetch("https://zoom.us/oauth/token",{
    method:"POST",redirect:"error",signal:AbortSignal.timeout(12000),headers:{
      Authorization:"Basic "+Buffer.from(process.env.STAFF_ZOOM_CLIENT_ID+":"+process.env.STAFF_ZOOM_CLIENT_SECRET).toString("base64"),
    },body:new URLSearchParams({grant_type:"account_credentials",account_id:process.env.STAFF_ZOOM_ACCOUNT_ID!}),
  });
  if(!token.ok)throw new MailError(503,"Zoom authorization failed. Check the account’s Server-to-Server OAuth app.");
  const {access_token}=await token.json();
  if(typeof access_token!=="string" || !access_token)throw new MailError(503,"Zoom authorization failed.");
  const claim=await pool.query("INSERT INTO staff_zoom_meetings(host,request_id,fingerprint) VALUES($1,$2,$3) ON CONFLICT DO NOTHING",[host,input.requestId,fingerprint]);
  if(!claim.rowCount)return existing();
  const response=await fetch("https://api.zoom.us/v2/users/"+encodeURIComponent(host)+"/meetings",{
    method:"POST",redirect:"error",signal:AbortSignal.timeout(15000),headers:{Authorization:"Bearer "+access_token,"Content-Type":"application/json"},
    body:JSON.stringify({type:2,topic:input.title,start_time:input.start,duration:Math.ceil((Date.parse(input.end)-Date.parse(input.start))/60000),timezone:"UTC"}),
  });
  if(!response.ok){
    if(response.status>=400 && response.status<500 && response.status!==408){
      await pool.query("DELETE FROM staff_zoom_meetings WHERE host=$1 AND request_id=$2 AND join_url IS NULL",[host,input.requestId]);
    }
    throw new MailError(502,"Zoom could not create the meeting. Check host permissions and Zoom meetings before retrying.");
  }
  const {join_url}=await response.json();
  if(typeof join_url!=="string" || !join_url.startsWith("https://"))throw new MailError(502,"Zoom did not return a meeting join link.");
  await pool.query("UPDATE staff_zoom_meetings SET join_url=$3 WHERE host=$1 AND request_id=$2",[host,input.requestId,join_url]);
  return join_url;
}
