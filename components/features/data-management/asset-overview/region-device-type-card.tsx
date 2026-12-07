import { Database } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export function RegionDeviceTypeCard({
  label,
  count,
  onOpen,
}: {
  label: string;
  deviceTypeKey: string;
  count?: number;
  onOpen: () => void;
}) {
  const disabled = count === 0;

  return (
    <button
      type="button"
      className="group/btn block w-full rounded-2xl text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-55"
      onClick={onOpen}
      disabled={disabled}
    >
      <Card className="rounded-2xl border border-border/60 bg-card shadow-2xs transition-[color,background-color,border-color,box-shadow] duration-200 motion-reduce:transform-none hover:border-primary/45 hover:bg-muted/15 active:scale-[0.98]">
        <CardContent className="flex items-center gap-2.5 p-2.5">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-border/60 bg-muted/30 text-muted-foreground">
            <Database className="size-3.5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-foreground">{label}</p>
            {count === undefined ? (
              <Skeleton className="mt-1 h-4 w-12" />
            ) : (
              <p className={`font-mono text-sm font-bold tabular-nums leading-none ${count === 0 ? "text-muted-foreground/60" : "text-foreground"}`}>
                {count.toLocaleString("id-ID")}
              </p>
            )}
          </div>
        </CardContent>
      </Card>
    </button>
  );
}
