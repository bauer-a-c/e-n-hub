import projectLogo from "@/assets/transformotive_logo.png.asset.json";
import fundingMark from "@/assets/bmwe_foerdermarke.png.asset.json";

/** Projektkennung (CD-Handbuch S. 3/10): Projektlogo und Fördermarke unten, Fördermarke immer auf Weiß. */
export function ProjectMark() {
  return (
    <footer className="no-print mt-12 border-t px-8 py-6">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div className="space-y-2">
          <img src={projectLogo.url} alt="Netzwerk TRANSFORMOTIVE – Nördliches Baden-Württemberg" className="h-9 w-auto dark:brightness-0 dark:invert" />
          <p className="font-display text-sm font-bold text-primary">Wandel, der bewegt.</p>
        </div>
        <div className="rounded-sm bg-white p-2">
          <img src={fundingMark.url} alt="Gefördert durch: Bundesministerium für Wirtschaft und Energie aufgrund eines Beschlusses des Deutschen Bundestages" className="h-24 w-auto" />
        </div>
      </div>
    </footer>
  );
}
