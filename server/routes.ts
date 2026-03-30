import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertContactSchema, insertInteractionSchema } from "@shared/schema";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // GET all contacts
  app.get("/api/contacts", (_req, res) => {
    const allContacts = storage.getAllContacts();
    res.json(allContacts);
  });

  // GET single contact with interactions
  app.get("/api/contacts/:id", (req, res) => {
    const id = parseInt(req.params.id, 10);
    const contact = storage.getContact(id);
    if (!contact) {
      return res.status(404).json({ message: "Kontakt nicht gefunden" });
    }
    const contactInteractions = storage.getContactInteractions(id);
    res.json({ ...contact, interactions: contactInteractions });
  });

  // POST create contact
  app.post("/api/contacts", (req, res) => {
    const parsed = insertContactSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: "Ungültige Daten", errors: parsed.error.flatten() });
    }
    const contact = storage.createContact(parsed.data);
    res.status(201).json(contact);
  });

  // PATCH update contact
  app.patch("/api/contacts/:id", (req, res) => {
    const id = parseInt(req.params.id, 10);
    const contact = storage.updateContact(id, req.body);
    if (!contact) {
      return res.status(404).json({ message: "Kontakt nicht gefunden" });
    }
    res.json(contact);
  });

  // DELETE contact
  app.delete("/api/contacts/:id", (req, res) => {
    const id = parseInt(req.params.id, 10);
    const contact = storage.getContact(id);
    if (!contact) {
      return res.status(404).json({ message: "Kontakt nicht gefunden" });
    }
    storage.deleteContact(id);
    res.json({ message: "Kontakt gelöscht" });
  });

  // POST add interaction
  app.post("/api/contacts/:id/interactions", (req, res) => {
    const contactId = parseInt(req.params.id, 10);
    const contact = storage.getContact(contactId);
    if (!contact) {
      return res.status(404).json({ message: "Kontakt nicht gefunden" });
    }
    const parsed = insertInteractionSchema.safeParse({ ...req.body, contactId });
    if (!parsed.success) {
      return res.status(400).json({ message: "Ungültige Daten", errors: parsed.error.flatten() });
    }
    const interaction = storage.addInteraction(parsed.data);
    res.status(201).json(interaction);
  });

  // GET dashboard stats
  app.get("/api/stats", (_req, res) => {
    const stats = storage.getStats();
    res.json(stats);
  });

  // GET overdue contacts
  app.get("/api/overdue", (_req, res) => {
    const overdue = storage.getOverdueContacts();
    res.json(overdue);
  });

  // GET recent interactions
  app.get("/api/recent-interactions", (_req, res) => {
    const recent = storage.getRecentInteractions(10);
    res.json(recent);
  });

  // POST mark contacted
  app.post("/api/contacts/:id/mark-contacted", (req, res) => {
    const id = parseInt(req.params.id, 10);
    const contact = storage.markContacted(id);
    if (!contact) {
      return res.status(404).json({ message: "Kontakt nicht gefunden" });
    }
    res.json(contact);
  });

  return httpServer;
}
