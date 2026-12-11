import type { ReactNode } from "react";
import { Chart, DonutChart, Sparkline } from ".";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-card border border-border p-4">
      <p className="caption text-muted-foreground">{label}</p>
      {children}
    </section>
  );
}

const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"];
const data = months.map((month, i) => ({
  month,
  web: [18, 22, 21, 27, 30, 34][i] as number,
  app: [12, 13, 16, 15, 19, 22][i] as number,
  store: [6, 8, 7, 9, 11, 10][i] as number,
}));
const series = [
  { key: "web", label: "Web" },
  { key: "app", label: "App" },
  { key: "store", label: "Store" },
];

export function ChartStates() {
  return (
    <div className="grid w-full max-w-3xl gap-4 sm:grid-cols-2">
      <Panel label="Area, one series, last point marked">
        <Chart
          data={data}
          index="month"
          series={series.slice(0, 1)}
          title="Web orders"
          description="Web orders by month"
          highlightLast
          className="h-40"
        />
      </Panel>
      <Panel label="Line, three series in slot order">
        <Chart
          type="line"
          data={data}
          index="month"
          series={series}
          title="Orders by channel"
          description="Orders by channel and month"
          className="h-40"
        />
      </Panel>
      <Panel label="Line, App hidden: the others keep their colours">
        <Chart
          type="line"
          data={data}
          index="month"
          series={series}
          hidden={["app"]}
          title="Orders by channel"
          description="Web and store orders by month"
          className="h-40"
        />
      </Panel>
      <Panel label="Line, five series: a legend with each latest value">
        <Chart
          type="line"
          data={data.map((datum, i) => ({
            ...datum,
            partners: [4, 5, 5, 6, 6, 7][i] as number,
            events: [2, 2, 3, 2, 4, 3][i] as number,
          }))}
          index="month"
          series={[
            ...series,
            { key: "partners", label: "Partners" },
            { key: "events", label: "Events" },
          ]}
          title="Orders by channel"
          description="Orders by channel and month, five channels"
          className="h-48"
        />
      </Panel>
      <Panel label="Bar, last two bars solid">
        <Chart
          type="bar"
          data={data}
          index="month"
          series={series.slice(0, 1)}
          title="Web orders"
          description="Web orders by month"
          solidFrom={4}
          yAxis={false}
          className="h-40"
        />
      </Panel>
      <Panel label="Donut with a legend">
        <DonutChart
          title="Plan mix"
          description="Customers by plan"
          total="1,284"
          totalLabel="customers"
          data={[
            { name: "Free", value: 668 },
            { name: "Pro", value: 398 },
            { name: "Team", value: 154 },
            { name: "Business", value: 64 },
          ]}
        />
      </Panel>
      <Panel label="Donut, seven categories: the sixth on fold into Other">
        <DonutChart
          title="Sources"
          description="Visits by source"
          data={[
            { name: "Search", value: 40 },
            { name: "Direct", value: 20 },
            { name: "Email", value: 12 },
            { name: "Social", value: 10 },
            { name: "Ads", value: 8 },
            { name: "Partners", value: 6 },
            { name: "Print", value: 4 },
          ]}
        />
      </Panel>
      <Panel label="Sparklines">
        <div className="grid grid-cols-3 gap-3">
          <Sparkline data={[3, 4, 3, 5, 6, 8]} color={2} label="Sign-ups trending up" />
          <Sparkline data={[5, 6, 5, 7, 7, 9]} color={3} label="Conversion trending up" />
          <Sparkline data={[4, 3, 5, 4, 6, 7]} color={5} label="Churn trending up" />
        </div>
      </Panel>
      <Panel label="Table view">
        <Chart
          data={data}
          index="month"
          series={series.slice(0, 2)}
          title="Orders by channel"
          description="Orders by channel and month"
          view="table"
        />
      </Panel>
    </div>
  );
}
