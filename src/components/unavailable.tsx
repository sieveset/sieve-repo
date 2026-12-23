import { Construction } from 'lucide-react';

/** Stands in for a legacy page or section whose backend is gone until its feature issue rebuilds it. */
export function Unavailable({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center gap-3 rounded-lg border bg-muted/40 px-6 py-12 text-center">
      <Construction className="h-8 w-8 text-muted-foreground" aria-hidden />
      <h1 className="text-xl font-semibold">{title}</h1>
      <p className="text-sm text-muted-foreground">{children}</p>
    </div>
  );
}
