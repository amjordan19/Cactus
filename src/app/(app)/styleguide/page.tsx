import { Plus } from "lucide-react";
import { LogoMark, LogoTile, Wordmark } from "@/components/brand/logo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { Stat } from "@/components/ui/stat";

export const metadata = { title: "Style guide" };

const swatches = [
  ["Navy", "bg-navy", "--brand-navy"],
  ["Background", "bg-background", "--background"],
  ["Surface", "bg-surface", "--surface"],
  ["Raised", "bg-surface-raised", "--surface-raised"],
  ["Border", "bg-border", "--border"],
  ["Gain", "bg-gain", "--gain"],
  ["Loss", "bg-loss", "--loss"],
  ["Warning", "bg-warning", "--warning"],
  ["Info", "bg-info", "--info"],
] as const;

/** Internal reference for the design system. Not linked from the nav. */
export default function StyleguidePage() {
  return (
    <div className="space-y-10">
      <PageHeader title="Style guide" description="Cactus design tokens and components." />

      <section className="space-y-4">
        <CardTitle>Brand</CardTitle>
        <Card className="flex flex-wrap items-center gap-8">
          <LogoMark className="h-16" />
          <LogoTile className="size-16 rounded-2xl" />
          <Wordmark />
        </Card>
      </section>

      <section className="space-y-4">
        <CardTitle>Color</CardTitle>
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-5 lg:grid-cols-9">
          {swatches.map(([name, cls, token]) => (
            <div key={name}>
              <div className={`h-14 rounded-xl ring-1 ring-border ${cls}`} />
              <p className="mt-2 text-xs font-medium">{name}</p>
              <p className="text-[11px] text-subtle">{token}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <CardTitle>Buttons and badges</CardTitle>
        <Card className="flex flex-wrap items-center gap-3">
          <Button><Plus className="size-4" />Primary</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="danger">Danger</Button>
          <Badge>Neutral</Badge>
          <Badge tone="gain">+2.4%</Badge>
          <Badge tone="loss">-1.1%</Badge>
          <Badge tone="warning" dot>Paper trading</Badge>
          <Badge tone="info">Voting</Badge>
        </Card>
      </section>

      <section className="space-y-4">
        <CardTitle>Stats</CardTitle>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
          <Stat className="col-span-2 sm:col-span-1" label="Total value" value="$12,480.22" change="+$312.10 (2.56%)" trend="up" />
          <Stat label="Today" value="-$41.07" change="-0.33%" trend="down" />
          <Stat label="Cash" value="$2,105.00" />
        </div>
      </section>
    </div>
  );
}
