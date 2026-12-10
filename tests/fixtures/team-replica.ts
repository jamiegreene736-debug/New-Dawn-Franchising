// Started only by the isolated PostgreSQL integration test.
import { once } from "node:events";
import type { AddressInfo } from "node:net";
import express from "express";
import session from "express-session";
import pgStore from "connect-pg-simple";
import { createTeamChatRouter } from "../../server/team-chat";
import { pool } from "../../server/db";

const schema = process.env.TEAM_CHAT_WORKER_SCHEMA ?? "";
if (!process.send || !/^team_chat_test_[a-f\d]{32}$/.test(schema) ||
    !["localhost","127.0.0.1"].includes(new URL(process.env.DATABASE_URL!).hostname)) throw Error("Requires local chat test database");
const app=express();
app.use(express.json());
app.use(session({
  secret:"local-replica-test-session",saveUninitialized:false,resave:false,
  store:new (pgStore(session))({pool,schemaName:schema,tableName:"replica_sessions",pruneSessionInterval:false}),
}));
app.post("/login",(_req,res)=>{ res.req.session.adminId="chris@example.test"; res.json({ok:true}); });
app.use("/chat",createTeamChatRouter("owner@example.test",["chris@example.test","dylan@example.test"]));
const server=app.listen(0,"127.0.0.1");
await once(server,"listening");
process.send({port:(server.address() as AddressInfo).port});
