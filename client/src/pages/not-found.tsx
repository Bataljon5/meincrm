import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AlertCircle } from "lucide-react";
import { Link } from "wouter";

export default function NotFound() {
  return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <Card className="w-full max-w-md">
        <CardContent className="p-8 text-center">
          <AlertCircle className="h-10 w-10 mx-auto mb-4 text-muted-foreground opacity-50" />
          <h1 className="font-display text-xl font-bold mb-2" data-testid="not-found-title">
            Seite nicht gefunden
          </h1>
          <p className="text-sm text-muted-foreground mb-4">
            Die angeforderte Seite existiert leider nicht.
          </p>
          <Link href="/">
            <Button variant="outline" data-testid="goto-home">
              Zur Übersicht
            </Button>
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
