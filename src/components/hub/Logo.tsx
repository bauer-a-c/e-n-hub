import { useSetting } from "@/lib/hub";

export function Logo({ className = "h-10" }: { className?: string }) {
  const { data } = useSetting<{ logo_url?: string | null }>("branding");
  if (data?.logo_url) return <img src={data.logo_url} alt="Logo" className={`${className} w-auto object-contain`} />;
  return (
    <div className={`${className} flex items-center gap-2`} aria-label="Logo-Platzhalter">
      <div className="flex aspect-square h-full items-center justify-center rounded-sm border-2 border-dashed border-primary/60 text-[10px] font-semibold text-primary">LOGO</div>
      <div className="leading-tight">
        <div className="font-display text-lg text-primary">Trafo-Hub</div>
        <div className="text-[11px] uppercase tracking-wider text-muted-foreground">Transformotive</div>
      </div>
    </div>
  );
}
