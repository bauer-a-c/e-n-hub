import type { ReactNode } from "react";
export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b pb-4">
      <div><h1 className="text-3xl">{title}</h1>{subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}</div>
      <div className="no-print flex flex-wrap gap-2">{actions}</div>
    </div>
  );
}
export function Empty({ children }: { children: ReactNode }) {
  return <div className="rounded-sm border border-dashed p-10 text-center text-sm text-muted-foreground">{children}</div>;
}
