"use client";
import { Field } from "@base-ui/react/field";
import { Slider, SliderControl, SliderHeader, SliderLabel, SliderThumb, SliderValue } from "../slider";

function Track({ thumbs = ["Volume"] }: { thumbs?: string[] }) {
  return (
    <SliderControl>
      {thumbs.map((label, index) => <SliderThumb key={label} index={index} aria-label={label} />)}
    </SliderControl>
  );
}

export const Default = () => (
  <Slider defaultValue={64}>
    <Track />
  </Slider>
);

export const WithLabelAndValue = () => (
  <Slider defaultValue={40}>
    <SliderHeader>
      <SliderLabel>Volume</SliderLabel>
      <SliderValue />
    </SliderHeader>
    <Track />
  </Slider>
);

export const Range = () => (
  <Slider defaultValue={[25, 70]}>
    <Track thumbs={["Lowest price", "Highest price"]} />
  </Slider>
);

export const Steps = () => (
  <Slider defaultValue={50} step={25}>
    <Track />
  </Slider>
);

export const ThumbInsideEdges = () => (
  <Slider defaultValue={100} thumbAlignment="edge">
    <Track />
  </Slider>
);

export const Vertical = () => (
  <Slider defaultValue={60} orientation="vertical">
    <Track />
  </Slider>
);

export const Disabled = () => (
  <Slider defaultValue={30} disabled>
    <Track />
  </Slider>
);

export const Invalid = () => (
  <Field.Root invalid>
    <Slider defaultValue={90}>
      <Track />
    </Slider>
  </Field.Root>
);
