import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useRoute, useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ArrowLeft,
  Phone,
  Mail,
  CalendarDays,
  StickyNote,
  MapPin,
  Building2,
  Trash2,
  CheckCircle,
  Plus,
  Edit2,
} from "lucide-react";
import { format, parseISO, differenceInDays, isPast, isToday } from "date-fns";
import { de } from "date-fns/locale";
import type { Contact, Interaction } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";
import { Link } from "wouter";

const categoryColors: Record<string, string> = {
  kunde: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300",
  partner: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",
  investor: "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300",
  persoenlich: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300",
};

const categoryLabels: Record<string, string> = {
  kunde: "Kunde",
  partner: "Partner",
  investor: "Investor",
  persoenlich: "Persönlich",
};

const priorityDots: Record<string, string> = {
  hoch: "bg-red-500",
  mittel: "bg-amber-500",
  niedrig: "bg-green-500",
};

const priorityLabels: Record<string, string> = {
  hoch: "Hoch",
  mittel: "Mittel",
  niedrig: "Niedrig",
};

const dealStatusBadges: Record<string, string> = {
  offen: "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300",
  in_verhandlung: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300",
  gewonnen: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300",
  verloren: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300",
};

const dealStatusLabels: Record<string, string> = {
  offen: "Offen",
  in_verhandlung: "In Verhandlung",
  gewonnen: "Gewonnen",
  verloren: "Verloren",
};

const interactionIcons: Record<string, typeof Phone> = {
  anruf: Phone,
  email: Mail,
  treffen: CalendarDays,
  notiz: StickyNote,
};

const interactionLabels: Record<string, string> = {
  anruf: "Anruf",
  email: "E-Mail",
  treffen: "Treffen",
  notiz: "Notiz",
};

function AddInteractionDialog({
  contactId,
  open,
  onOpenChange,
}: {
  contactId: number;
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  const { toast } = useToast();
  const [type, setType] = useState("anruf");
  const [summary, setSummary] = useState("");
  const [date, setDate] = useState(format(new Date(), "yyyy-MM-dd"));

  const addMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", `/api/contacts/${contactId}/interactions`, {
        contactId,
        type,
        summary,
        date,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/contacts", String(contactId)] });
      queryClient.invalidateQueries({ queryKey: ["/api/recent-interactions"] });
      toast({ title: "Interaktion hinzugefügt" });
      onOpenChange(false);
      setSummary("");
      setType("anruf");
      setDate(format(new Date(), "yyyy-MM-dd"));
    },
    onError: () => {
      toast({ title: "Fehler", description: "Interaktion konnte nicht gespeichert werden.", variant: "destructive" });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!summary.trim()) return;
    addMutation.mutate();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display">Interaktion hinzufügen</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Typ</Label>
            <Select value={type} onValueChange={setType}>
              <SelectTrigger data-testid="select-interaction-type">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="anruf">Anruf</SelectItem>
                <SelectItem value="email">E-Mail</SelectItem>
                <SelectItem value="treffen">Treffen</SelectItem>
                <SelectItem value="notiz">Notiz</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="interactionDate">Datum</Label>
            <Input
              id="interactionDate"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              data-testid="input-interaction-date"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="interactionSummary">Zusammenfassung *</Label>
            <Textarea
              id="interactionSummary"
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Was wurde besprochen?"
              rows={3}
              required
              data-testid="input-interaction-summary"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} data-testid="cancel-interaction">
              Abbrechen
            </Button>
            <Button type="submit" disabled={addMutation.isPending} data-testid="submit-interaction">
              {addMutation.isPending ? "Speichern..." : "Hinzufügen"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function EditContactDialog({
  contact,
  open,
  onOpenChange,
}: {
  contact: Contact;
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  const { toast } = useToast();
  const [formData, setFormData] = useState({
    firstName: contact.firstName,
    lastName: contact.lastName,
    company: contact.company ?? "",
    email: contact.email ?? "",
    phone: contact.phone ?? "",
    category: contact.category,
    priority: contact.priority,
    region: contact.region ?? "",
    dealStatus: contact.dealStatus ?? "",
    dealValue: contact.dealValue ?? "",
    notes: contact.notes ?? "",
    reminderDays: contact.reminderDays ?? 14,
    lastContactDate: contact.lastContactDate ?? "",
  });

  const updateMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      const payload = {
        ...data,
        dealStatus: data.dealStatus || null,
        dealValue: data.dealValue || null,
        company: data.company || null,
        email: data.email || null,
        phone: data.phone || null,
        region: data.region || null,
        notes: data.notes || null,
        lastContactDate: data.lastContactDate || null,
      };
      await apiRequest("PATCH", `/api/contacts/${contact.id}`, payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/contacts", String(contact.id)] });
      queryClient.invalidateQueries({ queryKey: ["/api/contacts"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
      queryClient.invalidateQueries({ queryKey: ["/api/overdue"] });
      toast({ title: "Kontakt aktualisiert" });
      onOpenChange(false);
    },
    onError: () => {
      toast({ title: "Fehler", description: "Kontakt konnte nicht aktualisiert werden.", variant: "destructive" });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateMutation.mutate(formData);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-display">Kontakt bearbeiten</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Vorname *</Label>
              <Input value={formData.firstName} onChange={(e) => setFormData({ ...formData, firstName: e.target.value })} required data-testid="edit-first-name" />
            </div>
            <div className="space-y-1.5">
              <Label>Nachname *</Label>
              <Input value={formData.lastName} onChange={(e) => setFormData({ ...formData, lastName: e.target.value })} required data-testid="edit-last-name" />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Firma</Label>
            <Input value={formData.company} onChange={(e) => setFormData({ ...formData, company: e.target.value })} data-testid="edit-company" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>E-Mail</Label>
              <Input type="email" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} data-testid="edit-email" />
            </div>
            <div className="space-y-1.5">
              <Label>Telefon</Label>
              <Input value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} data-testid="edit-phone" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Kategorie</Label>
              <Select value={formData.category} onValueChange={(v) => setFormData({ ...formData, category: v })}>
                <SelectTrigger data-testid="edit-category"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="kunde">Kunde</SelectItem>
                  <SelectItem value="partner">Partner</SelectItem>
                  <SelectItem value="investor">Investor</SelectItem>
                  <SelectItem value="persoenlich">Persönlich</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Priorität</Label>
              <Select value={formData.priority} onValueChange={(v) => setFormData({ ...formData, priority: v })}>
                <SelectTrigger data-testid="edit-priority"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="hoch">Hoch</SelectItem>
                  <SelectItem value="mittel">Mittel</SelectItem>
                  <SelectItem value="niedrig">Niedrig</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Deal-Status</Label>
              <Select value={formData.dealStatus} onValueChange={(v) => setFormData({ ...formData, dealStatus: v })}>
                <SelectTrigger data-testid="edit-deal-status"><SelectValue placeholder="Kein Deal" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="offen">Offen</SelectItem>
                  <SelectItem value="in_verhandlung">In Verhandlung</SelectItem>
                  <SelectItem value="gewonnen">Gewonnen</SelectItem>
                  <SelectItem value="verloren">Verloren</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Deal-Wert</Label>
              <Input value={formData.dealValue} onChange={(e) => setFormData({ ...formData, dealValue: e.target.value })} data-testid="edit-deal-value" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Region</Label>
              <Input value={formData.region} onChange={(e) => setFormData({ ...formData, region: e.target.value })} data-testid="edit-region" />
            </div>
            <div className="space-y-1.5">
              <Label>Follow-Up Intervall (Tage)</Label>
              <Input type="number" min={1} value={formData.reminderDays} onChange={(e) => setFormData({ ...formData, reminderDays: parseInt(e.target.value) || 14 })} data-testid="edit-reminder-days" />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Letzter Kontakt</Label>
            <Input type="date" value={formData.lastContactDate} onChange={(e) => setFormData({ ...formData, lastContactDate: e.target.value })} data-testid="edit-last-contact-date" />
          </div>
          <div className="space-y-1.5">
            <Label>Notizen</Label>
            <Textarea value={formData.notes} onChange={(e) => setFormData({ ...formData, notes: e.target.value })} rows={3} data-testid="edit-notes" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Abbrechen</Button>
            <Button type="submit" disabled={updateMutation.isPending} data-testid="submit-edit-contact">
              {updateMutation.isPending ? "Speichern..." : "Speichern"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function ContactDetail() {
  const [, params] = useRoute("/contacts/:id");
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [interactionDialogOpen, setInteractionDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);

  const contactId = params?.id ? parseInt(params.id, 10) : 0;

  const { data, isLoading } = useQuery<Contact & { interactions: Interaction[] }>({
    queryKey: ["/api/contacts", String(contactId)],
    enabled: contactId > 0,
  });

  const markContactedMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", `/api/contacts/${contactId}/mark-contacted`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/contacts", String(contactId)] });
      queryClient.invalidateQueries({ queryKey: ["/api/contacts"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
      queryClient.invalidateQueries({ queryKey: ["/api/overdue"] });
      toast({ title: "Als kontaktiert markiert", description: "Nächstes Follow-Up wurde berechnet." });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("DELETE", `/api/contacts/${contactId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/contacts"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
      queryClient.invalidateQueries({ queryKey: ["/api/overdue"] });
      toast({ title: "Kontakt gelöscht" });
      setLocation("/contacts");
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        <p>Kontakt nicht gefunden.</p>
        <Link href="/contacts">
          <Button variant="outline" size="sm" className="mt-3">Zurück zur Übersicht</Button>
        </Link>
      </div>
    );
  }

  const contact = data;
  const contactInteractions = data.interactions ?? [];
  const isOverdue =
    contact.nextFollowUp &&
    (isPast(parseISO(contact.nextFollowUp)) || isToday(parseISO(contact.nextFollowUp)));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Link href="/contacts">
          <Button variant="ghost" size="icon" data-testid="back-button">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div className="flex-1">
          <h1 className="font-display text-xl font-bold" data-testid="contact-name">
            {contact.firstName} {contact.lastName}
          </h1>
          {contact.company && (
            <p className="text-sm text-muted-foreground flex items-center gap-1">
              <Building2 className="h-3.5 w-3.5" />
              {contact.company}
            </p>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setEditDialogOpen(true)} data-testid="edit-contact-button">
            <Edit2 className="h-3.5 w-3.5 mr-1" />
            Bearbeiten
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => markContactedMutation.mutate()}
            disabled={markContactedMutation.isPending}
            data-testid="mark-contacted-button"
          >
            <CheckCircle className="h-3.5 w-3.5 mr-1" />
            Als kontaktiert markieren
          </Button>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive" data-testid="delete-contact-button">
                <Trash2 className="h-4 w-4" />
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Kontakt löschen?</AlertDialogTitle>
                <AlertDialogDescription>
                  Dieser Kontakt und alle zugehörigen Interaktionen werden unwiderruflich gelöscht.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Abbrechen</AlertDialogCancel>
                <AlertDialogAction
                  onClick={() => deleteMutation.mutate()}
                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  data-testid="confirm-delete"
                >
                  Endgültig löschen
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>

      {/* Contact Info */}
      <div className="grid md:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold font-display">Kontaktdaten</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center gap-2">
              <Badge className={categoryColors[contact.category] ?? ""} variant="outline">
                {categoryLabels[contact.category] ?? contact.category}
              </Badge>
              <div className="flex items-center gap-1.5">
                <span className={`h-2 w-2 rounded-full ${priorityDots[contact.priority] ?? ""}`} />
                <span className="text-sm">{priorityLabels[contact.priority] ?? contact.priority}</span>
              </div>
            </div>
            {contact.email && (
              <div className="flex items-center gap-2 text-sm">
                <Mail className="h-3.5 w-3.5 text-muted-foreground" />
                <a href={`mailto:${contact.email}`} className="hover:underline">{contact.email}</a>
              </div>
            )}
            {contact.phone && (
              <div className="flex items-center gap-2 text-sm">
                <Phone className="h-3.5 w-3.5 text-muted-foreground" />
                <a href={`tel:${contact.phone}`} className="hover:underline">{contact.phone}</a>
              </div>
            )}
            {contact.region && (
              <div className="flex items-center gap-2 text-sm">
                <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
                <span>{contact.region}</span>
              </div>
            )}
            {contact.notes && (
              <>
                <Separator />
                <p className="text-sm text-muted-foreground">{contact.notes}</p>
              </>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold font-display">Deal & Follow-Up</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {contact.dealStatus && (
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Deal-Status</span>
                <Badge className={dealStatusBadges[contact.dealStatus] ?? ""} variant="outline">
                  {dealStatusLabels[contact.dealStatus] ?? contact.dealStatus}
                </Badge>
              </div>
            )}
            {contact.dealValue && (
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Deal-Wert</span>
                <span className="text-sm font-medium">{contact.dealValue}</span>
              </div>
            )}
            <Separator />
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Letzter Kontakt</span>
              <span className="text-sm">
                {contact.lastContactDate
                  ? format(parseISO(contact.lastContactDate), "dd. MMM yyyy", { locale: de })
                  : "—"}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Nächstes Follow-Up</span>
              {contact.nextFollowUp ? (
                <span className={`text-sm font-medium ${isOverdue ? "text-destructive" : ""}`}>
                  {format(parseISO(contact.nextFollowUp), "dd. MMM yyyy", { locale: de })}
                  {isOverdue && (
                    <span className="ml-1 text-xs">
                      ({differenceInDays(new Date(), parseISO(contact.nextFollowUp))} Tage überfällig)
                    </span>
                  )}
                </span>
              ) : (
                <span className="text-sm text-muted-foreground">—</span>
              )}
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Follow-Up Intervall</span>
              <span className="text-sm">{contact.reminderDays ?? 14} Tage</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Interactions */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base font-semibold font-display">Interaktionen</CardTitle>
            <Button size="sm" onClick={() => setInteractionDialogOpen(true)} data-testid="add-interaction-button">
              <Plus className="h-3.5 w-3.5 mr-1" />
              Interaktion hinzufügen
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {contactInteractions.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground" data-testid="empty-interactions">
              <StickyNote className="h-8 w-8 mx-auto mb-2 opacity-50" />
              <p className="text-sm">Noch keine Interaktionen erfasst.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {contactInteractions.map((interaction) => {
                const Icon = interactionIcons[interaction.type] ?? StickyNote;
                return (
                  <div
                    key={interaction.id}
                    className="flex gap-3 items-start"
                    data-testid={`interaction-${interaction.id}`}
                  >
                    <div className="rounded-md bg-muted p-2 mt-0.5">
                      <Icon className="h-3.5 w-3.5 text-muted-foreground" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium">
                          {interactionLabels[interaction.type] ?? interaction.type}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {format(parseISO(interaction.date), "dd. MMM yyyy", { locale: de })}
                        </span>
                      </div>
                      <p className="text-sm text-muted-foreground mt-0.5">{interaction.summary}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <AddInteractionDialog
        contactId={contactId}
        open={interactionDialogOpen}
        onOpenChange={setInteractionDialogOpen}
      />

      {editDialogOpen && (
        <EditContactDialog
          contact={contact}
          open={editDialogOpen}
          onOpenChange={setEditDialogOpen}
        />
      )}
    </div>
  );
}
