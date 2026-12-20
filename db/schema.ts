import {sqliteTable,text,integer,index} from "drizzle-orm/sqlite-core";

export const contributions = sqliteTable("contributions",{
  id:text("id").primaryKey(),
  room:text("room").notNull(),
  owner:text("owner").notNull(),
  guest:text("guest").notNull(),
  dish:text("dish").notNull(),
  added:integer("added").notNull(),
},t=>[index("room_time").on(t.room,t.added)]);
