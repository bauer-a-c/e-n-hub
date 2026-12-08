import { HelpCircle, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { MANUAL, MANUAL_SUBTITLE, MANUAL_TITLE } from "@/lib/manual";
import { downloadManualPdf } from "@/lib/manualPdf";

export function ManualDialog() {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Handbuch"><HelpCircle className="h-5 w-5" /></Button>
      </DialogTrigger>
      <DialogContent className="max-h-[85vh] max-w-3xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{MANUAL_TITLE}</DialogTitle>
          <div className="flex items-center justify-between gap-4">
            <p className="text-sm text-muted-foreground">{MANUAL_SUBTITLE}</p>
            <Button size="sm" variant="outline" onClick={() => void downloadManualPdf()}><Download className="mr-2 h-4 w-4" />Als PDF herunterladen</Button>
          </div>
        </DialogHeader>
        <div className="space-y-6">
          {MANUAL.map((s) => (
            <section key={s.title}>
              <h2 className="mb-1 text-base font-semibold text-primary">{s.title}</h2>
              {s.intro && <p className="mb-2 text-sm italic text-muted-foreground">{s.intro}</p>}
              <dl className="grid grid-cols-[minmax(0,10rem)_minmax(0,1fr)] gap-x-4 gap-y-1.5 text-sm">
                {s.items.map(([k, v]) => [<dt key={`${k}-t`} className="font-medium">{k}</dt>, <dd key={`${k}-d`} className="text-muted-foreground">{v}</dd>])}
              </dl>
              {s.guides && s.guides.length > 0 && (
                <details className="mt-3 rounded-md border bg-muted/40 p-3">
                  <summary className="cursor-pointer text-sm font-semibold">👉 Schritt-für-Schritt-Klickanleitung</summary>
                  <div className="mt-3 space-y-3">
                    {s.guides.map((g) => (
                      <div key={g.title}>
                        <h3 className="text-sm font-semibold text-primary">{g.title}</h3>
                        <ol className="ml-5 list-decimal space-y-0.5 text-sm text-muted-foreground">
                          {g.steps.map((st) => <li key={st}>{st}</li>)}
                        </ol>
                      </div>
                    ))}
                  </div>
                </details>
              )}
            </section>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
