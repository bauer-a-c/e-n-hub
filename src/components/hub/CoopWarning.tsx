import { TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

export function CoopWarning({ companies, companyView = false }: {
  companies: readonly { id: string; name: string }[];
  companyView?: boolean;
}) {
  if (!companies.length) return null;
  return <Popover>
    <PopoverTrigger asChild>
      <Button type="button" variant="ghost" size="icon" className="ml-1 h-7 w-7 shrink-0 align-middle text-destructive hover:text-destructive"
        aria-label="Kooperationsvereinbarung nachreichen" title="Kooperationsvereinbarung fehlt – bitte nachreichen">
        <TriangleAlert className="h-4 w-4" />
      </Button>
    </PopoverTrigger>
    <PopoverContent align="start" className="max-w-[calc(100vw-2rem)] text-sm">
      <p className="mb-2 font-semibold text-destructive">Kooperationsvereinbarung fehlt</p>
      <p>{companyView
        ? "Dieses Unternehmen hat ohne Kooperationsvereinbarung an einem Workshop teilgenommen. Diese ist nachzureichen."
        : "Die folgenden Unternehmen haben ohne Kooperationsvereinbarung an diesem Workshop teilgenommen. Die Vereinbarungen sind nachzureichen."}</p>
      {!companyView && <ul className="mt-2 list-disc space-y-1 pl-4">{companies.map((company) => <li key={company.id} className="break-words">{company.name}</li>)}</ul>}
    </PopoverContent>
  </Popover>;
}