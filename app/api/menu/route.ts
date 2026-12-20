import {getDb} from "@/db";
import {contributions as table} from "@/db/schema";
import {and,eq} from "drizzle-orm";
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
  base.extend({action:z.literal("add"),id:key,first:clean(40),last:clean(50),dish:clean(80)})
]);
async function digest(key:string){
  const bytes=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(key));
  return Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,"0")).join("");
}
export async function POST(req:Request){
  const fail=(status:number)=>Response.json({error:status},{headers,status});
  if(Number(req.headers.get("content-length"))>4096)return fail(413);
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
  if(item.action==="add"){
    if(![item.first,item.last].every(v=>/\p{L}/u.test(v)))return fail(400);
    const count=await db.$count(table,here);
    if(count>=250)return fail(409);
    await db.insert(table).values({id:item.id,room,owner,guest:item.first+" "+item.last,dish:item.dish,added:Date.now()}).onConflictDoNothing();
  }
  const rows=await db.select().from(table).where(here).orderBy(table.added);
  return Response.json(rows.map(r=>({id:r.id,guest:r.guest,dish:r.dish,mine:r.owner===owner})),{headers});
}
