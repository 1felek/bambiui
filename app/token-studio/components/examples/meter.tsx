"use client";
import { Meter, MeterLabel, MeterTrack, MeterValue, type MeterProps } from "../meter";

function Bar({ label = "Storage used", ...props }: MeterProps & { label?: string }) {
  return (
    <Meter {...props}>
      <MeterLabel>{label}</MeterLabel>
      <MeterValue />
      <MeterTrack />
    </Meter>
  );
}

export const Default = () => <Bar value={46} />;

export const AlmostFull = () => <Bar value={94} />;

export const CustomRange = () => <Bar value={6} min={0} max={8} format={{ maximumFractionDigits: 0 }} label="Seats" />;
