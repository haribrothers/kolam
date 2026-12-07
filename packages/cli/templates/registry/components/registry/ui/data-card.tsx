import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useCountUp } from "@/hooks/use-count-up";

/** A card with a number and a trend. */
export function DataCard({ label, value, trend, loading = false }: DataCardProps) {
  const shown = useCountUp(loading ? 0 : value);
  const rising = (trend ?? 0) >= 0;
  const change = trend === undefined ? undefined : `${rising ? "+" : ""}${trend}%`;

  return (
    // Compose Kolam pieces and style with tokens, so the card follows every theme.
    // Install card and badge with kolam add; kolam-registry.json lists them in uses.
    <Card>
      <CardHeader>
        <CardDescription>{label}</CardDescription>
        <CardTitle className="text-2xl tabular-nums">
          {loading ? (
            <span className="text-muted-foreground">Loading</span>
          ) : (
            shown.toLocaleString()
          )}
        </CardTitle>
      </CardHeader>
      {change && !loading ? (
        <CardContent>
          <Badge variant={rising ? "success" : "danger"}>{change}</Badge>
        </CardContent>
      ) : null}
    </Card>
  );
}

export interface DataCardProps {
  /** What the number counts, such as "Active members". */
  label: string;
  /** The number to show. It counts up when it changes. */
  value: number;
  /** Change since the last period, in percent. */
  trend?: number;
  /** Shows a placeholder while the number loads. */
  loading?: boolean;
}
