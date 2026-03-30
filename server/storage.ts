import {
  type Contact,
  type InsertContact,
  type Interaction,
  type InsertInteraction,
  contacts,
  interactions,
} from "@shared/schema";
import { drizzle } from "drizzle-orm/better-sqlite3";
import Database from "better-sqlite3";
import { eq, desc, lte, sql } from "drizzle-orm";
import { addDays, format } from "date-fns";

const sqlite = new Database("data.db");
sqlite.pragma("journal_mode = WAL");

export const db = drizzle(sqlite);

// Create tables if they don't exist
sqlite.exec(`
  CREATE TABLE IF NOT EXISTS contacts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    company TEXT,
    email TEXT,
    phone TEXT,
    category TEXT NOT NULL,
    priority TEXT NOT NULL DEFAULT 'mittel',
    region TEXT,
    deal_status TEXT,
    deal_value TEXT,
    notes TEXT,
    reminder_days INTEGER DEFAULT 14,
    last_contact_date TEXT,
    next_follow_up TEXT,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS interactions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    contact_id INTEGER NOT NULL,
    type TEXT NOT NULL,
    summary TEXT NOT NULL,
    date TEXT NOT NULL
  );
`);

function computeNextFollowUp(lastContactDate: string | null | undefined, reminderDays: number | null | undefined): string | null {
  if (!lastContactDate) return null;
  const days = reminderDays ?? 14;
  return format(addDays(new Date(lastContactDate), days), "yyyy-MM-dd");
}

export interface IStorage {
  getAllContacts(): Contact[];
  getContact(id: number): Contact | undefined;
  createContact(data: InsertContact): Contact;
  updateContact(id: number, data: Partial<InsertContact>): Contact | undefined;
  deleteContact(id: number): void;
  getContactInteractions(contactId: number): Interaction[];
  addInteraction(data: InsertInteraction): Interaction;
  getRecentInteractions(limit: number): (Interaction & { firstName?: string; lastName?: string; company?: string })[];
  getStats(): { totalContacts: number; overdueFollowUps: number; openDeals: number; wonDeals: number };
  markContacted(id: number): Contact | undefined;
  getOverdueContacts(): Contact[];
}

export class DatabaseStorage implements IStorage {
  getAllContacts(): Contact[] {
    return db.select().from(contacts).orderBy(desc(contacts.createdAt)).all();
  }

  getContact(id: number): Contact | undefined {
    return db.select().from(contacts).where(eq(contacts.id, id)).get();
  }

  createContact(data: InsertContact): Contact {
    const now = new Date().toISOString();
    const nextFollowUp = computeNextFollowUp(data.lastContactDate, data.reminderDays);
    return db
      .insert(contacts)
      .values({
        ...data,
        createdAt: now,
        nextFollowUp,
      })
      .returning()
      .get();
  }

  updateContact(id: number, data: Partial<InsertContact>): Contact | undefined {
    const existing = this.getContact(id);
    if (!existing) return undefined;

    const lastContactDate = data.lastContactDate ?? existing.lastContactDate;
    const reminderDays = data.reminderDays ?? existing.reminderDays;
    const nextFollowUp = computeNextFollowUp(lastContactDate, reminderDays);

    return db
      .update(contacts)
      .set({ ...data, nextFollowUp })
      .where(eq(contacts.id, id))
      .returning()
      .get();
  }

  deleteContact(id: number): void {
    db.delete(interactions).where(eq(interactions.contactId, id)).run();
    db.delete(contacts).where(eq(contacts.id, id)).run();
  }

  getContactInteractions(contactId: number): Interaction[] {
    return db
      .select()
      .from(interactions)
      .where(eq(interactions.contactId, contactId))
      .orderBy(desc(interactions.date))
      .all();
  }

  addInteraction(data: InsertInteraction): Interaction {
    return db.insert(interactions).values(data).returning().get();
  }

  getRecentInteractions(limit: number): (Interaction & { firstName?: string; lastName?: string; company?: string })[] {
    const rows = db
      .select({
        id: interactions.id,
        contactId: interactions.contactId,
        type: interactions.type,
        summary: interactions.summary,
        date: interactions.date,
        firstName: contacts.firstName,
        lastName: contacts.lastName,
        company: contacts.company,
      })
      .from(interactions)
      .leftJoin(contacts, eq(interactions.contactId, contacts.id))
      .orderBy(desc(interactions.date))
      .limit(limit)
      .all();
    return rows as any;
  }

  getStats(): { totalContacts: number; overdueFollowUps: number; openDeals: number; wonDeals: number } {
    const today = format(new Date(), "yyyy-MM-dd");
    const totalContacts = db.select({ count: sql<number>`count(*)` }).from(contacts).get()?.count ?? 0;
    const overdueFollowUps = db
      .select({ count: sql<number>`count(*)` })
      .from(contacts)
      .where(lte(contacts.nextFollowUp, today))
      .get()?.count ?? 0;
    const openDeals = db
      .select({ count: sql<number>`count(*)` })
      .from(contacts)
      .where(sql`${contacts.dealStatus} IN ('offen', 'in_verhandlung')`)
      .get()?.count ?? 0;
    const wonDeals = db
      .select({ count: sql<number>`count(*)` })
      .from(contacts)
      .where(eq(contacts.dealStatus, "gewonnen"))
      .get()?.count ?? 0;

    return { totalContacts, overdueFollowUps, openDeals, wonDeals };
  }

  markContacted(id: number): Contact | undefined {
    const existing = this.getContact(id);
    if (!existing) return undefined;

    const today = format(new Date(), "yyyy-MM-dd");
    const nextFollowUp = computeNextFollowUp(today, existing.reminderDays);

    return db
      .update(contacts)
      .set({ lastContactDate: today, nextFollowUp })
      .where(eq(contacts.id, id))
      .returning()
      .get();
  }

  getOverdueContacts(): Contact[] {
    const today = format(new Date(), "yyyy-MM-dd");
    return db
      .select()
      .from(contacts)
      .where(lte(contacts.nextFollowUp, today))
      .orderBy(contacts.nextFollowUp)
      .all();
  }
}

export const storage = new DatabaseStorage();
