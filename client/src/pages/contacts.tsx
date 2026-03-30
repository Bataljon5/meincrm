import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Link } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Plus, Search, Users } from "lucide-react";
import { format, parseISO, isPast, isToday } from "date-fns";
import { de } from "date-fns/locale";
import type { Contact } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";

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

function AddContactDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const { toast } = useToast();
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    company: "",
    email: "",
    phone: "",
    category: "kunde",
    priority: "mittel",
    region: "",
    dealStatus: "",
    dealValue: "",
    notes: "",
    reminderDays: 14,
    lastContactDate: format(new Date(), "yyyy-MM-dd"),
  });

  const createMutation = useMutation({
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
      await apiRequest("POST", "/api/contacts", payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/contacts"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
      queryClient.invalidateQueries({ queryKey: ["/api/overdue"] });
      toast({ title: "Kontakt erstellt", description: "Der neue Kontakt wurde erfolgreich angelegt." });
      onOpenChange(false);
      setFormData({
        firstName: "", lastName: "", company: "", email: "", phone: "",
        category: "kunde", priority: "mittel", region: "", dealStatus: "",
        dealValue: "", notes: "", reminderDays: 14,
        lastContactDate: format(new Date(), "yyyy-MM-dd"),
      });
    },
    onError: () => {
      toast({ title: "Fehler", description: "Kontakt konnte nicht erstellt werden.", variant: "destructive" });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.firstName || !formData.lastName) return;
    createMutation.mutate(formData);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-display">Kontakt hinzufügen</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="firstName">Vorname *</Label>
              <Input
                id="firstName"
                value={formData.firstName}
                onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                placeholder="Max"
                required
                data-testid="input-first-name"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="lastName">Nachname *</Label>
              <Input
                id="lastName"
                value={formData.lastName}
                onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                placeholder="Mustermann"
                required
                data-testid="input-last-name"
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="company">Firma</Label>
            <Input
              id="company"
              value={formData.company}
              onChange={(e) => setFormData({ ...formData, company: e.target.value })}
              placeholder="Energie GmbH"
              data-testid="input-company"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="email">E-Mail</Label>
              <Input
                id="email"
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder="max@beispiel.de"
                data-testid="input-email"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="phone">Telefon</Label>
              <Input
                id="phone"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                placeholder="+49 170 1234567"
                data-testid="input-phone"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Kategorie *</Label>
              <Select value={formData.category} onValueChange={(v) => setFormData({ ...formData, category: v })}>
                <SelectTrigger data-testid="select-category">
                  <SelectValue />
                </SelectTrigger>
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
                <SelectTrigger data-testid="select-priority">
                  <SelectValue />
                </SelectTrigger>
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
                <SelectTrigger data-testid="select-deal-status">
                  <SelectValue placeholder="Kein Deal" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="offen">Offen</SelectItem>
                  <SelectItem value="in_verhandlung">In Verhandlung</SelectItem>
                  <SelectItem value="gewonnen">Gewonnen</SelectItem>
                  <SelectItem value="verloren">Verloren</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="dealValue">Deal-Wert</Label>
              <Input
                id="dealValue"
                value={formData.dealValue}
                onChange={(e) => setFormData({ ...formData, dealValue: e.target.value })}
                placeholder="50.000 €"
                data-testid="input-deal-value"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="region">Region</Label>
              <Input
                id="region"
                value={formData.region}
                onChange={(e) => setFormData({ ...formData, region: e.target.value })}
                placeholder="NRW"
                data-testid="input-region"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="reminderDays">Follow-Up Intervall (Tage)</Label>
              <Input
                id="reminderDays"
                type="number"
                min={1}
                value={formData.reminderDays}
                onChange={(e) => setFormData({ ...formData, reminderDays: parseInt(e.target.value) || 14 })}
                data-testid="input-reminder-days"
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="lastContactDate">Letzter Kontakt</Label>
            <Input
              id="lastContactDate"
              type="date"
              value={formData.lastContactDate}
              onChange={(e) => setFormData({ ...formData, lastContactDate: e.target.value })}
              data-testid="input-last-contact-date"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="notes">Notizen</Label>
            <Textarea
              id="notes"
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              placeholder="Anmerkungen zum Kontakt..."
              rows={3}
              data-testid="input-notes"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} data-testid="cancel-add-contact">
              Abbrechen
            </Button>
            <Button type="submit" disabled={createMutation.isPending} data-testid="submit-add-contact">
              {createMutation.isPending ? "Speichern..." : "Kontakt anlegen"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function Contacts() {
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("alle");
  const [priorityFilter, setPriorityFilter] = useState("alle");
  const [dialogOpen, setDialogOpen] = useState(false);

  const { data: contacts, isLoading } = useQuery<Contact[]>({
    queryKey: ["/api/contacts"],
  });

  const filtered = (contacts ?? []).filter((c) => {
    if (categoryFilter !== "alle" && c.category !== categoryFilter) return false;
    if (priorityFilter !== "alle" && c.priority !== priorityFilter) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const match =
        c.firstName.toLowerCase().includes(q) ||
        c.lastName.toLowerCase().includes(q) ||
        (c.company?.toLowerCase().includes(q) ?? false);
      if (!match) return false;
    }
    return true;
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-xl font-bold" data-testid="page-title">Kontakte</h1>
        <Button onClick={() => setDialogOpen(true)} data-testid="add-contact-button">
          <Plus className="h-4 w-4 mr-1.5" />
          Kontakt hinzufügen
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Name oder Firma suchen..."
            className="pl-8"
            data-testid="search-input"
          />
        </div>
        <Select value={categoryFilter} onValueChange={setCategoryFilter}>
          <SelectTrigger className="w-[170px]" data-testid="filter-category">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="alle">Alle Kategorien</SelectItem>
            <SelectItem value="kunde">Kunden</SelectItem>
            <SelectItem value="partner">Partner</SelectItem>
            <SelectItem value="investor">Investoren</SelectItem>
            <SelectItem value="persoenlich">Persönlich</SelectItem>
          </SelectContent>
        </Select>
        <Select value={priorityFilter} onValueChange={setPriorityFilter}>
          <SelectTrigger className="w-[170px]" data-testid="filter-priority">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="alle">Alle Prioritäten</SelectItem>
            <SelectItem value="hoch">Hoch</SelectItem>
            <SelectItem value="mittel">Mittel</SelectItem>
            <SelectItem value="niedrig">Niedrig</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Contacts Table */}
      {isLoading ? (
        <Card>
          <CardContent className="p-4">
            <div className="space-y-3">
              {[1, 2, 3, 4, 5].map((i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          </CardContent>
        </Card>
      ) : filtered.length === 0 ? (
        <Card>
          <CardContent className="p-8">
            <div className="text-center text-muted-foreground" data-testid="empty-contacts">
              <Users className="h-10 w-10 mx-auto mb-3 opacity-40" />
              <p className="text-sm font-medium">
                {contacts && contacts.length > 0
                  ? "Keine Kontakte gefunden — passen Sie die Filter an."
                  : "Noch keine Kontakte vorhanden."}
              </p>
              {(!contacts || contacts.length === 0) && (
                <Button variant="outline" size="sm" className="mt-3" onClick={() => setDialogOpen(true)} data-testid="add-first-contact">
                  Ersten Kontakt anlegen
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Firma</TableHead>
                  <TableHead>Kategorie</TableHead>
                  <TableHead>Priorität</TableHead>
                  <TableHead>Letzter Kontakt</TableHead>
                  <TableHead>Nächstes Follow-Up</TableHead>
                  <TableHead>Deal-Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((contact) => {
                  const isOverdue =
                    contact.nextFollowUp &&
                    (isPast(parseISO(contact.nextFollowUp)) || isToday(parseISO(contact.nextFollowUp)));
                  return (
                    <TableRow
                      key={contact.id}
                      className="cursor-pointer hover-elevate"
                      data-testid={`contact-row-${contact.id}`}
                    >
                      <TableCell>
                        <Link
                          href={`/contacts/${contact.id}`}
                          className="font-medium hover:underline"
                          data-testid={`contact-link-${contact.id}`}
                        >
                          {contact.firstName} {contact.lastName}
                        </Link>
                      </TableCell>
                      <TableCell className="text-muted-foreground">{contact.company ?? "—"}</TableCell>
                      <TableCell>
                        <Badge className={categoryColors[contact.category] ?? ""} variant="outline">
                          {categoryLabels[contact.category] ?? contact.category}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1.5">
                          <span className={`h-2 w-2 rounded-full ${priorityDots[contact.priority] ?? ""}`} />
                          <span className="text-sm">{priorityLabels[contact.priority] ?? contact.priority}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {contact.lastContactDate
                          ? format(parseISO(contact.lastContactDate), "dd. MMM yyyy", { locale: de })
                          : "—"}
                      </TableCell>
                      <TableCell>
                        {contact.nextFollowUp ? (
                          <span className={isOverdue ? "text-destructive font-medium text-sm" : "text-sm text-muted-foreground"}>
                            {format(parseISO(contact.nextFollowUp), "dd. MMM yyyy", { locale: de })}
                          </span>
                        ) : (
                          <span className="text-sm text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {contact.dealStatus ? (
                          <Badge className={dealStatusBadges[contact.dealStatus] ?? ""} variant="outline">
                            {dealStatusLabels[contact.dealStatus] ?? contact.dealStatus}
                          </Badge>
                        ) : (
                          <span className="text-sm text-muted-foreground">—</span>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </Card>
      )}

      <AddContactDialog open={dialogOpen} onOpenChange={setDialogOpen} />
    </div>
  );
}
