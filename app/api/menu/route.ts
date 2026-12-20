import {getDb} from "@/db";
import {contributions as table} from "@/db/schema";
import {dishKey} from "../../dishes";
import {and,eq,sql} from "drizzle-orm";
import {z} from "zod";

const headers={
  "Access-Control-Allow-Origin":"https://userdetect.github.io",
  "Cache-Control":"no-store, private",
  "X-Robots-Tag":"noindex",
};
const clean=(max:number)=>z.string().trim().min(1).max(max).regex(/^[^\p{Cc}\p{Cf}<>]+$/u).transform(v=>v.replace(/\s+/gu," "));
const key=z.string().regex(/^[a-f0-9]{32}$/);
const base=z.object({owner:key});
const schema=z.discriminatedUnion("action",[
  base.extend({action:z.literal("list")}),
  base.extend({action:z.literal("remove"),id:key}),
  base.extend({action:z.literal("add"),id:key,first:clean(40),last:clean(50),dish:clean(80)}),
  base.extend({
    action:z.literal("addMany"),first:clean(40),last:clean(50),
    items:z.array(z.object({id:key,dish:clean(80)})).min(1).max(250)
  })
]);
async function digest(key:string){
  const bytes=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(key));
  return Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,"0")).join("");
}
export async function POST(req:Request){
  const fail=(status:number)=>Response.json({error:status},{headers,status});
  if(Number(req.headers.get("content-length"))>98304)return fail(413);
  const data=schema.safeParse(await req.json().catch(()=>null));
  if(!data.success)return fail(400);
  const item=data.data;
  const room="new-year";
  const owner=await digest(item.owner);
  const db=getDb();
  const here=eq(table.room,room);
  if(item.action==="remove"){
    await db.delete(table).where(and(here,eq(table.owner,owner),eq(table.id,item.id)));
  }
  if(item.action==="add"||item.action==="addMany"){
    if(![item.first,item.last].every(v=>/\p{L}/u.test(v)))return fail(400);
    const items=item.action==="add"?[{id:item.id,dish:item.dish}]:item.items;
    const ids=new Set(items.map(i=>i.id));
    if(ids.size!==items.length||new Set(items.map(i=>dishKey(i.dish))).size!==items.length)return fail(400);

    const guest=item.first+" "+item.last;
    const payload=JSON.stringify(items);
    // One SQLite statement protects both the capacity check and the entire set of dishes.
    // Replaying the same IDs never re-inserts just part of the submission.
    const result=await db.run(sql`
      WITH incoming AS (
        SELECT json_extract(value,'$.id') AS id, json_extract(value,'$.dish') AS dish
        FROM json_each(${payload})
      )
      INSERT INTO contributions (id,room,owner,guest,dish,added)
      SELECT id,${room},${owner},${guest},dish,${Date.now()} FROM incoming
      WHERE (SELECT COUNT(*) FROM contributions WHERE room=${room}) <= ${250-items.length}
        AND NOT EXISTS (SELECT 1 FROM contributions JOIN incoming USING (id))
    `);
    if(!result.meta.changes){
      const existing=await db.select().from(table).where(and(here,eq(table.owner,owner)));
      const matches=items.every(i=>existing.some(r=>r.id===i.id&&r.dish===i.dish&&r.guest===guest));
      if(!matches)return fail(409);
    }
  }
  const rows=await db.select().from(table).where(here).orderBy(table.added,sql`rowid`);
  return Response.json(rows.map(r=>({id:r.id,guest:r.guest,dish:r.dish,mine:r.owner===owner})),{headers});
}
