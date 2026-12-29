"use client";
import { ButtonGroup, ButtonGroupButton, ButtonGroupDivider, ButtonGroupText } from "../components/bui/button-group";
import { Menu, MenuItem, MenuPopup, MenuTrigger } from "../components/bui/menu";
import { Case, note, pressed, root } from "../kit";

export default function Page() {
  return (
    <>
      <Case name="Own"><ButtonGroup ref={root} className="own" onPointerDown={pressed} size="small" aria-label="Copies"><ButtonGroupButton iconOnly aria-label="Fewer" onClick={() => note("own", -1)}>−</ButtonGroupButton><ButtonGroupText>2 copies</ButtonGroupText></ButtonGroup></Case>
      <Case name="Default"><ButtonGroup aria-label="Mail"><ButtonGroupButton variant="soft">Reply</ButtonGroupButton><ButtonGroupButton variant="soft">Forward</ButtonGroupButton></ButtonGroup></Case>
      <Case name="SplitButton">
        <ButtonGroup aria-label="Saving">
          <ButtonGroupButton>Save</ButtonGroupButton><ButtonGroupDivider />
          <Menu><MenuTrigger render={<ButtonGroupButton iconOnly />} aria-label="Other ways">▾</MenuTrigger><MenuPopup><MenuItem>As a copy</MenuItem></MenuPopup></Menu>
        </ButtonGroup>
      </Case>
    </>
  );
}
