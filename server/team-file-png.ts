import { deflate, inflate } from "node:zlib";
import { promisify } from "node:util";
import { ChatError } from "./team-room-access";
import { maxTeamFileBytes } from "../shared/team-chat-tools";

const signature = Buffer.from("89504e470d0a1a0a","hex");
const crcTable = Array.from({length:256}, (_, index) => {
  let value=index;
  for(let bit=0;bit<8;bit++) value=(value>>>1)^((value&1) ? 0xedb88320 : 0);
  return value;
});
function crc(data:Buffer) {
  let result=0xffffffff;
  for(const byte of data) result=(result>>>8)^crcTable[(result^byte)&255];
  return (result^0xffffffff)>>>0;
}
function chunk(kind:string,bytes:Buffer) {
  const data=Buffer.concat([Buffer.from(kind,"ascii"),bytes]);
  const out=Buffer.alloc(8+data.length);
  out.writeUInt32BE(bytes.length); data.copy(out,4); out.writeUInt32BE(crc(data),out.length-4);
  return out;
}
// Accept only bounded, non-interlaced 8-bit RGB(A). Rebuild from the pixel scanlines,
// dropping comments, profiles and all other ancillary payloads.
export async function canonicalPng(bytes:Buffer):Promise<Buffer> {
  const invalid=() => new ChatError(415,"Choose an 8-bit RGB or RGBA PNG up to two megapixels");
  let header:Buffer|undefined, stride=0, height=0, end=false, count=0;
  const image:Buffer[]=[];
  if(!bytes.subarray(0,8).equals(signature))throw invalid();
  for(let p=8;p<bytes.length;) {
    if(++count>2048 || p+12>bytes.length)throw invalid();
    const n=bytes.readUInt32BE(p);
    if(n>bytes.length-p-12)throw invalid();
    const kind=bytes.toString("ascii",p+4,p+8), part=bytes.subarray(p+8,p+8+n);
    if(crc(bytes.subarray(p+4,p+8+n))!==bytes.readUInt32BE(p+8+n))throw invalid();
    p+=12+n;
    if(!header) {
      if(kind!=="IHDR" || n!==13)throw invalid();
      const width=part.readUInt32BE(0);height=part.readUInt32BE(4);
      if(!height || !width || width*height>2_000_000 || part[8]!==8 || ![2,6].includes(part[9]) || part[10] || part[11] || part[12])throw invalid();
      header=part;stride=1+width*(part[9]===2 ? 3 : 4);
    } else if(kind==="IDAT")image.push(part);
    else if(kind==="IEND") {if(n || p!==bytes.length)throw invalid();end=true;}
    else if(!/^[a-z][a-zA-Z]{3}$/.test(kind))throw invalid();
  }
  if(!header || !end || !image.length)throw invalid();
  let rows:Buffer;
  try {rows=await promisify(inflate)(Buffer.concat(image),{maxOutputLength:stride*height});}
  catch {throw invalid();}
  if(rows.length!==stride*height)throw invalid();
  for(let y=0;y<height;y++)if(rows[y*stride]>4)throw invalid();
  const output=Buffer.concat([signature,chunk("IHDR",header),chunk("IDAT",await promisify(deflate)(rows)),chunk("IEND",Buffer.alloc(0))]);
  if(output.length>maxTeamFileBytes)throw new ChatError(413,"Choose a smaller PNG");
  return output;
}
