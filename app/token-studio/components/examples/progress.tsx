"use client";
import { Progress, ProgressLabel, ProgressTrack, ProgressValue, type ProgressProps } from "../progress";

function Bar({ label = "Uploading", ...props }: ProgressProps & { label?: string }) {
  return (
    <Progress {...props}>
      <ProgressLabel>{label}</ProgressLabel>
      <ProgressValue />
      <ProgressTrack />
    </Progress>
  );
}

export const Default = () => <Bar value={72} />;

export const Indeterminate = () => <Bar value={null} label="Preparing" />;

export const Complete = () => <Bar value={100} label="Done" />;

export const CustomRange = () => <Bar value={6} min={0} max={8} format={{ maximumFractionDigits: 0 }} label="Files" />;
