import { useSetting } from "@/lib/hub";
import projectLogo from "@/assets/transformotive_logo.png.asset.json";

/** Projektlogo nach CD-Handbuch: farbig auf hellem Grund, weiß auf dunklem Grund. */
export function Logo({ className = "h-10" }: { className?: string }) {
  const { data } = useSetting<{ logo_url?: string | null }>("branding");
  if (data?.logo_url) return <img src={data.logo_url} alt="Logo" className={`${className} w-auto object-contain`} />;
  return (
    <img
      src={projectLogo.url}
      alt="Netzwerk TRANSFORMOTIVE – Nördliches Baden-Württemberg"
      className={`${className} w-auto max-w-full object-contain dark:brightness-0 dark:invert`}
    />
  );
}
