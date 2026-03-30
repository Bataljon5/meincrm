import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Users, AlertCircle, Handshake, Trophy, Phone, Mail, CalendarDays, StickyNote, CheckCircle } from "lucide-react";
import { format, differenceInDays, parseISO } from "date-fns";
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

export default function Dashboard() {
  const { toast } = useToast();

  const { data: stats, isLoading: statsLoading } = useQuery<{
    totalContacts: number;
    overdueFollowUps: number;
    openDeals: number;
    wonDeals: number;
  }>({
    queryKey: ["/api/stats"],
  });

  const { data: overdueContacts, isLoading: overdueLoading } = useQuery<Contact[]>({
    queryKey: ["/api/overdue"],
  });

  const { data: recentInteractions, isLoading: recentLoading } = useQuery<
    (Interaction & { firstName?: string; lastName?: string; company?: string })[]
  >({
    queryKey: ["/api/recent-interactions"],
  });

  const markContactedMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("POST", `/api/contacts/${id}/mark-contacted`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/overdue"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
      queryClient.invalidateQueries({ queryKey: ["/api/contacts"] });
      toast({ title: "Kontakt aktualisiert", description: "Nächstes Follow-Up wurde berechnet." });
    },
  });

  const today = new Date();

  return (
    <div className="space-y-6">
      <h1 className="font-display text-xl font-bold" data-testid="page-title">Übersicht</h1>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card data-testid="kpi-total">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-primary/10 p-2">
                <Users className="h-4 w-4 text-primary" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Gesamtkontakte</p>
                {statsLoading ? (
                  <Skeleton className="h-6 w-12 mt-1" />
                ) : (
                  <p className="text-lg font-semibold">{stats?.totalContacts ?? 0}</p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card data-testid="kpi-overdue">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-destructive/10 p-2">
                <AlertCircle className="h-4 w-4 text-destructive" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Fällige Nachfassaktionen</p>
                {statsLoading ? (
                  <Skeleton className="h-6 w-12 mt-1" />
                ) : (
                  <p className="text-lg font-semibold">{stats?.overdueFollowUps ?? 0}</p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card data-testid="kpi-open-deals">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-blue-500/10 p-2">
                <Handshake className="h-4 w-4 text-blue-500" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Offene Deals</p>
                {statsLoading ? (
                  <Skeleton className="h-6 w-12 mt-1" />
                ) : (
                  <p className="text-lg font-semibold">{stats?.openDeals ?? 0}</p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card data-testid="kpi-won-deals">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-green-500/10 p-2">
                <Trophy className="h-4 w-4 text-green-500" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Gewonnene Deals</p>
                {statsLoading ? (
                  <Skeleton className="h-6 w-12 mt-1" />
                ) : (
                  <p className="text-lg font-semibold">{stats?.wonDeals ?? 0}</p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Overdue Follow-Ups */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-semibold font-display">Fällige Nachfassaktionen</CardTitle>
        </CardHeader>
        <CardContent>
          {overdueLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : !overdueContacts || overdueContacts.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground" data-testid="empty-overdue">
              <CheckCircle className="h-8 w-8 mx-auto mb-2 opacity-50" />
              <p className="text-sm">Keine fälligen Nachfassaktionen — alles im Griff!</p>
            </div>
          ) : (
            <div className="space-y-2">
              {overdueContacts.map((contact) => {
                const daysOverdue = contact.nextFollowUp
                  ? differenceInDays(today, parseISO(contact.nextFollowUp))
                  : 0;
                return (
                  <div
                    key={contact.id}
                    className="flex items-center justify-between rounded-lg border p-3"
                    data-testid={`overdue-contact-${contact.id}`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="min-w-0">
                        <Link
                          href={`/contacts/${contact.id}`}
                          className="text-sm font-medium hover:underline"
                        >
                          {contact.firstName} {contact.lastName}
                        </Link>
                        {contact.company && (
                          <p className="text-xs text-muted-foreground truncate">{contact.company}</p>
                        )}
                      </div>
                      <Badge className={categoryColors[contact.category] ?? ""} variant="outline">
                        {categoryLabels[contact.category] ?? contact.category}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-xs font-medium text-destructive">
                        {daysOverdue === 0
                          ? "Heute fällig"
                          : `${daysOverdue} Tag${daysOverdue !== 1 ? "e" : ""} überfällig`}
                      </span>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => markContactedMutation.mutate(contact.id)}
                        disabled={markContactedMutation.isPending}
                        data-testid={`mark-contacted-${contact.id}`}
                      >
                        Kontaktiert
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Recent Activities */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-semibold font-display">Letzte Aktivitäten</CardTitle>
        </CardHeader>
        <CardContent>
          {recentLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))}
            </div>
          ) : !recentInteractions || recentInteractions.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground" data-testid="empty-activities">
              <StickyNote className="h-8 w-8 mx-auto mb-2 opacity-50" />
              <p className="text-sm">Noch keine Aktivitäten vorhanden.</p>
              <Link href="/contacts">
                <Button variant="outline" size="sm" className="mt-3" data-testid="goto-contacts-from-empty">
                  Ersten Kontakt anlegen
                </Button>
              </Link>
            </div>
          ) : (
            <div className="space-y-2">
              {recentInteractions.map((interaction) => {
                const Icon = interactionIcons[interaction.type] ?? StickyNote;
                return (
                  <div
                    key={interaction.id}
                    className="flex items-center gap-3 rounded-lg border p-3"
                    data-testid={`activity-${interaction.id}`}
                  >
                    <div className="rounded-md bg-muted p-1.5">
                      <Icon className="h-3.5 w-3.5 text-muted-foreground" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm">
                        <span className="font-medium">
                          {interaction.firstName} {interaction.lastName}
                        </span>
                        {" — "}
                        <span className="text-muted-foreground">{interactionLabels[interaction.type] ?? interaction.type}</span>
                      </p>
                      <p className="text-xs text-muted-foreground truncate">{interaction.summary}</p>
                    </div>
                    <span className="text-xs text-muted-foreground shrink-0">
                      {format(parseISO(interaction.date), "dd. MMM yyyy", { locale: de })}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
