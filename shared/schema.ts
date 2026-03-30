import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const contacts = sqliteTable("contacts", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  firstName: text("first_name").notNull(),
  lastName: text("last_name").notNull(),
  company: text("company"),
  email: text("email"),
  phone: text("phone"),
  category: text("category").notNull(), // "kunde" | "partner" | "investor" | "persoenlich"
  priority: text("priority").notNull().default("mittel"), // "hoch" | "mittel" | "niedrig"
  region: text("region"),
  dealStatus: text("deal_status"), // "offen" | "in_verhandlung" | "gewonnen" | "verloren" | null
  dealValue: text("deal_value"),
  notes: text("notes"),
  reminderDays: integer("reminder_days").default(14),
  lastContactDate: text("last_contact_date"), // ISO date string
  nextFollowUp: text("next_follow_up"), // ISO date string, auto-computed
  createdAt: text("created_at").notNull(),
});

export const interactions = sqliteTable("interactions", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  contactId: integer("contact_id").notNull(),
  type: text("type").notNull(), // "anruf" | "email" | "treffen" | "notiz"
  summary: text("summary").notNull(),
  date: text("date").notNull(), // ISO date string
});

export const insertContactSchema = createInsertSchema(contacts).omit({ id: true, createdAt: true, nextFollowUp: true });
export const insertInteractionSchema = createInsertSchema(interactions).omit({ id: true });

export type InsertContact = z.infer<typeof insertContactSchema>;
export type Contact = typeof contacts.$inferSelect;
export type InsertInteraction = z.infer<typeof insertInteractionSchema>;
export type Interaction = typeof interactions.$inferSelect;
