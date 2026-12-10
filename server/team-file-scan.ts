import { canonicalPng } from "./team-file-png";
import net from "node:net";
import { extname } from "node:path";
import { ChatError } from "./team-room-access";
import { maxTeamFileBytes } from "../shared/team-chat-tools";

const types:Record<string,string> = {".txt":"text/plain", ".png":"image/png", ".jpg":"image/jpeg", ".jpeg":"image/jpeg", ".pdf":"application/pdf"};
function scanWithClamd(data:Buffer, host:string):Promise<void> {
  return new Promise((resolve,reject) => {
    const socket = net.connect({host,port:Number(process.env.TEAM_CHAT_CLAMD_PORT || 3310)});
    let response = "";
    const timeout = setTimeout(() => finish(new ChatError(503,"File scanning timed out. Try again later.")),8000);
    function finish(err?:Error) {
      clearTimeout(timeout);
      socket.destroy();
      if(err) reject(err); else resolve();
    }
    socket.once("connect",() => {
      const length = Buffer.alloc(4); length.writeUInt32BE(data.length);
      socket.write("zINSTREAM\0");
      socket.write(length); socket.write(data); socket.write(Buffer.alloc(4));
    });
    socket.on("data",chunk => {
      response += chunk.toString("utf8");
      if (response === "stream: OK\0") finish();
      else if (response.includes(" FOUND\0")) finish(new ChatError(422,"The file did not pass the malware scan"));
      else if (response.includes("\0") || response.length>4096) finish(new ChatError(503,"File scanning is unavailable"));
    });
    socket.once("error",() => finish(new ChatError(503,"File scanning is unavailable")));
    socket.once("close",() => finish(new ChatError(503,"File scanning is unavailable")));
  });
}

export async function prepareTeamFile(fileName:string, bytes:Buffer) {
  const name = fileName.trim();
  if (!name || name.length>150 || /[\p{Cf}\x00-\x1f\x7f/\\]/u.test(name)) throw new ChatError(400,"Choose a valid file name");
  if (!bytes.length || bytes.length>maxTeamFileBytes) throw new ChatError(413,"Choose a nonempty file up to 2 MB");
  const extension = extname(name).toLowerCase(), type = types[extension];
  if (!type) throw new ChatError(415,"Choose a TXT, PNG, JPEG or PDF file");
  const scanner = process.env.TEAM_CHAT_CLAMD_HOST?.trim();
  let data = bytes;
  if (type === "text/plain") {
    let text:string;
    try {text = new TextDecoder("utf-8",{fatal:true}).decode(bytes);} catch {throw new ChatError(415,"Choose UTF-8 plain text");}
    if (!text || /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(text) || text.includes("EICAR-STANDARD-ANTIVIRUS-TEST-FILE")) throw new ChatError(422,"The file did not pass text validation");
    data = Buffer.from(text,"utf8");
  } else {
    const valid = type==="image/png" ? bytes.subarray(0,8).equals(Buffer.from("89504e470d0a1a0a","hex"))
      : type==="image/jpeg" ? bytes[0]===255 && bytes[1]===216 && bytes[2]===255 : bytes.subarray(0,5).toString()==="%PDF-";
    if (!valid) throw new ChatError(415,"The contents do not match the file type");
    if (!scanner && type === "image/png") data = await canonicalPng(bytes);
    else if (!scanner) throw new ChatError(503,"PDF and JPEG require file scanning. Choose TXT or an RGB PNG.");
  }
  if (scanner) await scanWithClamd(bytes,scanner);
  return {name,type,data};
}
