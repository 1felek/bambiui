"use client";
import { Progress } from "@base-ui/react/progress";

function Bar({ label = "Uploading", ...props }: Progress.Root.Props & { label?: string }) {
  return (
    <Progress.Root className="bui-progress" {...props}>
      <Progress.Label className="bui-progress-label">{label}</Progress.Label>
      <Progress.Value className="bui-progress-value" />
      <Progress.Track className="bui-progress-track">
        <Progress.Indicator className="bui-progress-indicator" />
      </Progress.Track>
    </Progress.Root>
  );
}

export const Default = () => <Bar value={72} />;

export const Indeterminate = () => <Bar value={null} label="Preparing" />;

export const Complete = () => <Bar value={100} label="Done" />;

export const CustomRange = () => <Bar value={6} min={0} max={8} format={{ maximumFractionDigits: 0 }} label="Files" />;
