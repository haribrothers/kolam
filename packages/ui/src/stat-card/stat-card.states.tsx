import { StatCard } from ".";

const money = (value: number) => `$${Math.round(value).toLocaleString("en-US")}`;

export function StatCardStates() {
  return (
    <div className="grid w-full max-w-3xl gap-4 sm:grid-cols-2">
      <StatCard
        label="Revenue · rise, good"
        value={52480}
        format={money}
        delta={11.2}
        deltaText="11.2%"
        deltaLabel="vs last year"
      />
      <StatCard
        label="Revenue · fall, bad"
        value={41200}
        format={money}
        delta={-4.5}
        deltaText="4.5%"
        deltaLabel="vs last year"
      />
      <StatCard
        label="Churn · rise is bad"
        value={2.1}
        format={(value) => `${value.toFixed(1)}%`}
        delta={0.3}
        deltaText="+0.3 pts"
        goodDirection="down"
        deltaStyle="text"
        size="md"
      />
      <StatCard
        label="Conversion · no change"
        value={4.6}
        format={(value) => `${value.toFixed(1)}%`}
        delta={0}
        size="md"
      />
      <StatCard
        label="Active users · glow"
        value={8412}
        deltaLabel="+312 this week"
        variant="glow"
      />
      <div data-layout-style="inset" className="rounded-xl bg-inset-ground p-3">
        <StatCard label="Orders · inset layout" value={1920} delta={8.4} deltaText="+8.4%" />
      </div>
    </div>
  );
}
