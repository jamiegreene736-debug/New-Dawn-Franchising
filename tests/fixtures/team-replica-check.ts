import assert from "node:assert/strict";
import { fork, type ChildProcess } from "node:child_process";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { fileURLToPath } from "node:url";

export async function checkRestartReplay(database: string, schema: string, room: string) {
  const workers = new Set<ChildProcess>();
  const start = async () => {
    const child=fork(fileURLToPath(new URL("./team-replica.ts",import.meta.url)),[],{
      execArgv:["--import","tsx"],env:{...process.env,DATABASE_URL:database,TEAM_CHAT_WORKER_SCHEMA:schema},
      stdio:["ignore","inherit","inherit","ipc"],
    });
    workers.add(child);
    const ready=await Promise.race([
      once(child,"message",{signal:AbortSignal.timeout(20000)}).then(([message])=>message),
      once(child,"exit").then(([code])=>{throw Error("Replica exited before listening: "+code);}),
    ]);
    return {child,base:"http://127.0.0.1:"+ready.port};
  };
  const stop=async (child:ChildProcess) => {
    workers.delete(child);
    if (child.exitCode!==null || child.signalCode!==null) return;
    const closed=once(child,"exit"); child.kill("SIGKILL"); await closed;
  };
  try {
    const [writer,receiver]=await Promise.all([start(),start()]);
    assert.notEqual(writer.child.pid,receiver.child.pid);
    const login=await fetch(writer.base+"/login",{method:"POST"});
    const cookie=login.headers.get("set-cookie")!.split(";")[0];
    const post=async (body:string) => {
      const result=await fetch(writer.base+"/chat/rooms/"+room+"/messages",{
        method:"POST",headers:{cookie,"content-type":"application/json"},
        body:JSON.stringify({body,clientId:randomUUID()}),
      });
      assert.equal(result.status,201);
    };
    const stream=async (base:string,cursor?:string) => {
      const response=await fetch(base+"/chat/events",{headers:{cookie,...(cursor?{"Last-Event-ID":cursor}:{})},
        signal:AbortSignal.timeout(15000)});
      assert.equal(response.status,200);
      const reader=response.body!.pipeThrough(new TextDecoderStream()).getReader();
      let buffer="";
      return {
        async next(event:string) {
          while (true) {
            const separator=buffer.indexOf("\n\n");
            if (separator<0) {
              const chunk=await reader.read(); assert.ok(!chunk.done);
              buffer+=chunk.value; continue;
            }
            const frame=buffer.slice(0,separator); buffer=buffer.slice(separator+2);
            if (!frame.includes("event: "+event)) continue;
            assert.doesNotMatch(frame,/Replica fixture/);
            return frame.match(/^id: (\d+)$/m)![1];
          }
        },
      };
    };
    const before=await stream(receiver.base);
    await before.next("ready");
    await post("Replica fixture, live");
    const cursor=await before.next("changed");
    await stop(receiver.child);
    await post("Replica fixture, during restart");
    const restarted=await start();
    const after=await stream(restarted.base,cursor);
    const next=await after.next("changed");
    assert.ok(BigInt(next)>BigInt(cursor));
  } finally { await Promise.all(Array.from(workers,stop)); }
}
