"use client";
import { Field } from "../components/bui/field";
import { Slider, SliderControl, SliderHeader, SliderLabel, SliderThumb, SliderValue } from "../components/bui/slider";
import { Case, Given, note, pressed, root, useHeld } from "../kit";

const Volume = () => <SliderControl><SliderThumb aria-label="Volume" /></SliderControl>;

export default function Page() {
  const [level, change] = useHeld(64);
  return (
    <>
      <Case name="Own">
        <Slider ref={root} className="own" onPointerDown={pressed} defaultValue={64} onValueChange={(level) => note("own", level)} onValueCommitted={(level) => note("committed", level)}>
          <SliderHeader><SliderLabel>Light</SliderLabel><SliderValue>{(_, [level]) => `${level} lux`}</SliderValue></SliderHeader>
          <SliderControl><SliderThumb /></SliderControl>
        </Slider>
      </Case>
      <Given><Slider defaultValue={65}><Volume /></Slider></Given>
      <Case name="Held"><Slider value={level} onValueChange={change}><Volume /></Slider></Case>
      <Case name="Default"><Slider defaultValue={64}><Volume /></Slider></Case>
      <Case name="Range">
        <Slider defaultValue={[20, 70]} onValueChange={([low = 0, high = 0]) => note("range", high - low)}><SliderControl><SliderThumb index={0} aria-label="Lowest price" /><SliderThumb index={1} aria-label="Highest price" /></SliderControl></Slider>
      </Case>
      <Case name="Vertical"><Slider defaultValue={60} orientation="vertical"><Volume /></Slider></Case>
      <Case name="Plain"><Slider defaultValue={64}><Volume /></Slider></Case>
      <Case name="InField"><Field><Slider defaultValue={64}><Volume /></Slider></Field></Case>
      <Case name="Disabled"><Slider disabled defaultValue={64} onValueChange={(level) => note("Disabled", level)}><Volume /></Slider></Case>
      <Case name="Invalid"><Field invalid><Slider defaultValue={64}><Volume /></Slider></Field></Case>
    </>
  );
}
