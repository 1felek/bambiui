"use client";
import { Meter } from "@base-ui/react/meter";

function Bar({ label = "Storage used", ...props }: Meter.Root.Props & { label?: string }) {
  return (
    <Meter.Root className="bui-meter" {...props}>
      <Meter.Label className="bui-meter-label">{label}</Meter.Label>
      <Meter.Value className="bui-meter-value" />
      <Meter.Track className="bui-meter-track">
        <Meter.Indicator className="bui-meter-indicator" />
      </Meter.Track>
    </Meter.Root>
  );
}

export const Default = () => <Bar value={46} />;

export const AlmostFull = () => <Bar value={94} />;

export const CustomRange = () => <Bar value={6} min={0} max={8} format={{ maximumFractionDigits: 0 }} label="Seats" />;
