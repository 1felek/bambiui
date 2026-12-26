"use client";
import { Field } from "@base-ui/react/field";
import { Slider } from "@base-ui/react/slider";

function Track({ thumbs = ["Volume"] }: { thumbs?: string[] }) {
  return (
    <Slider.Control className="bui-slider-control">
      <Slider.Track className="bui-slider-track">
        <Slider.Indicator className="bui-slider-indicator" />
        {thumbs.map((label, index) => (
          <Slider.Thumb key={label} index={index} className="bui-slider-thumb" aria-label={label} />
        ))}
      </Slider.Track>
    </Slider.Control>
  );
}

export const Default = () => (
  <Slider.Root className="bui-slider" defaultValue={64}>
    <Track />
  </Slider.Root>
);

export const WithLabelAndValue = () => (
  <Slider.Root className="bui-slider" defaultValue={40}>
    <div className="bui-slider-header">
      <Slider.Label>Volume</Slider.Label>
      <Slider.Value />
    </div>
    <Track />
  </Slider.Root>
);

export const Range = () => (
  <Slider.Root className="bui-slider" defaultValue={[25, 70]}>
    <Track thumbs={["Lowest price", "Highest price"]} />
  </Slider.Root>
);

export const Steps = () => (
  <Slider.Root className="bui-slider" defaultValue={50} step={25}>
    <Track />
  </Slider.Root>
);

export const ThumbInsideEdges = () => (
  <Slider.Root className="bui-slider" defaultValue={100} thumbAlignment="edge">
    <Track />
  </Slider.Root>
);

export const Vertical = () => (
  <Slider.Root className="bui-slider" defaultValue={60} orientation="vertical">
    <Track />
  </Slider.Root>
);

export const Disabled = () => (
  <Slider.Root className="bui-slider" defaultValue={30} disabled>
    <Track />
  </Slider.Root>
);

export const Invalid = () => (
  <Field.Root invalid>
    <Slider.Root className="bui-slider" defaultValue={90}>
      <Track />
    </Slider.Root>
  </Field.Root>
);
