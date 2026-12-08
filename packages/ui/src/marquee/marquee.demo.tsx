import { Marquee } from ".";

const customers = ["Acme", "Globex", "Initech", "Umbrella", "Hooli", "Vandelay"];

export function MarqueeDemo() {
  return (
    <div className="flex max-w-3xl flex-col gap-3">
      <p className="text-center text-muted-foreground text-sm">Trusted by teams at</p>
      <Marquee label="Customers">
        {customers.map((name) => (
          <span key={name} className="font-semibold text-foreground text-xl">
            {name}
          </span>
        ))}
      </Marquee>
    </div>
  );
}
