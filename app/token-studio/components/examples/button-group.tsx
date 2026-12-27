"use client";
import { Button } from "@base-ui/react/button";
import { Input } from "@base-ui/react/input";
import { Menu } from "@base-ui/react/menu";

const Icon = ({ path }: { path: string }) => (
  <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
    <path d={path} />
  </svg>
);
const plus = "M8 3.5v9M3.5 8h9";
const minus = "M3.5 8h9";
const down = "m4 6 4 4 4-4";

// For actions. When one of the buttons stays pressed, use a toggle group.
export const Default = () => (
  <div className="bui-button-group" role="group" aria-label="Message">
    <Button className="bui-button" data-variant="outline">Reply</Button>
    <Button className="bui-button" data-variant="outline">Forward</Button>
    <Button className="bui-button" data-variant="outline">Archive</Button>
  </div>
);

export const Solid = () => (
  <div className="bui-button-group" role="group" aria-label="Publish">
    <Button className="bui-button">Publish</Button>
    <span className="bui-button-group-divider" aria-hidden="true" />
    <Button className="bui-button">Schedule</Button>
  </div>
);

export const Small = () => (
  <div className="bui-button-group" role="group" aria-label="Message" data-size="small">
    <Button className="bui-button" data-variant="outline">Reply</Button>
    <Button className="bui-button" data-variant="outline">Forward</Button>
  </div>
);

export const Large = () => (
  <div className="bui-button-group" role="group" aria-label="Message" data-size="large">
    <Button className="bui-button" data-variant="outline">Reply</Button>
    <Button className="bui-button" data-variant="outline">Forward</Button>
  </div>
);

export const Icons = () => (
  <div className="bui-button-group" role="group" aria-label="Zoom">
    <Button className="bui-button" data-variant="outline" data-icon="" aria-label="Zoom out"><Icon path={minus} /></Button>
    <Button className="bui-button" data-variant="outline" data-icon="" aria-label="Zoom in"><Icon path={plus} /></Button>
  </div>
);

export const Vertical = () => (
  <div className="bui-button-group" role="group" aria-label="Order" data-orientation="vertical">
    <Button className="bui-button" data-variant="outline">Move up</Button>
    <Button className="bui-button" data-variant="outline">Move down</Button>
  </div>
);

export const SplitButton = () => (
  <div className="bui-button-group" role="group" aria-label="Save">
    <Button className="bui-button">Save</Button>
    <span className="bui-button-group-divider" aria-hidden="true" />
    <Menu.Root>
      <Menu.Trigger className="bui-button" data-icon="" aria-label="More ways to save"><Icon path={down} /></Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner className="bui-positioner" sideOffset={6} align="end">
          <Menu.Popup className="bui-menu-popup">
            <Menu.Item className="bui-menu-item">Save a copy</Menu.Item>
            <Menu.Item className="bui-menu-item">Save as template</Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </div>
);

export const WithInput = () => (
  <div className="bui-button-group" role="group" aria-label="Invite">
    <Input className="bui-input" type="email" placeholder="deniz@example.com" aria-label="Email" />
    <Button className="bui-button" data-variant="outline">Invite</Button>
  </div>
);

export const WithText = () => (
  <div className="bui-button-group" role="group" aria-label="Copies">
    <Button className="bui-button" data-variant="outline" data-icon="" aria-label="Fewer copies"><Icon path={minus} /></Button>
    <span className="bui-button-group-text">2 copies</span>
    <Button className="bui-button" data-variant="outline" data-icon="" aria-label="More copies"><Icon path={plus} /></Button>
  </div>
);

export const Nested = () => (
  <div className="bui-button-group" role="group" aria-label="Pages">
    <div className="bui-button-group" role="group" aria-label="Go to page">
      <Button className="bui-button" data-variant="outline">1</Button>
      <Button className="bui-button" data-variant="outline">2</Button>
      <Button className="bui-button" data-variant="outline">3</Button>
    </div>
    <div className="bui-button-group" role="group" aria-label="Step">
      <Button className="bui-button" data-variant="outline">Back</Button>
      <Button className="bui-button" data-variant="outline">Next</Button>
    </div>
  </div>
);

export const Disabled = () => (
  <div className="bui-button-group" role="group" aria-label="Message">
    <Button className="bui-button" data-variant="outline">Reply</Button>
    <Button className="bui-button" data-variant="outline" disabled>Forward</Button>
    <Button className="bui-button" data-variant="outline">Archive</Button>
  </div>
);
