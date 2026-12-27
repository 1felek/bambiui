"use client";
import { Avatar } from "@base-ui/react/avatar";
import { Button } from "@base-ui/react/button";
import { Menu } from "@base-ui/react/menu";

const cover =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'%3E%3Crect width='40' height='40' fill='%23c9d7e8'/%3E%3Cpath d='M0 40 14 18l8 10 6-7 12 19z' fill='%23455a75'/%3E%3C/svg%3E";

const Folder = () => (
  <svg viewBox="0 0 16 16" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" aria-hidden="true">
    <path d="M2 12.5v-9h4l1.5 2H14v7z" />
  </svg>
);

const Chevron = () => (
  <svg className="bui-item-chevron" viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
    <path d="m6 4 4 4-4 4" />
  </svg>
);

const Person = ({ initials }: { initials: string }) => (
  <span className="bui-item-media">
    <Avatar.Root className="bui-avatar" aria-hidden="true"><Avatar.Fallback className="bui-avatar-fallback">{initials}</Avatar.Fallback></Avatar.Root>
  </span>
);

export const Default = () => (
  <div className="bui-item">
    <div className="bui-item-content">
      <span className="bui-item-title">Weekly report</span>
      <span className="bui-item-description">Sent every Monday.</span>
    </div>
    <div className="bui-item-actions"><Button className="bui-button" data-variant="outline">Edit</Button></div>
  </div>
);

export const Outline = () => (
  <div className="bui-item" data-variant="outline">
    <div className="bui-item-content">
      <span className="bui-item-title">Two-step sign-in</span>
      <span className="bui-item-description">Ask for a code on new devices.</span>
    </div>
    <div className="bui-item-actions"><Button className="bui-button" data-variant="soft">Turn on</Button></div>
  </div>
);

export const Filled = () => (
  <div className="bui-item" data-variant="filled">
    <div className="bui-item-content">
      <span className="bui-item-title">Storage</span>
      <span className="bui-item-description">12 of 50 GB used.</span>
    </div>
  </div>
);

export const Small = () => (
  <div className="bui-item" data-variant="outline" data-size="small">
    <div className="bui-item-content"><span className="bui-item-title">Notes.pdf</span></div>
    <div className="bui-item-actions">240 KB</div>
  </div>
);

export const WithIcon = () => (
  <div className="bui-item" data-variant="outline">
    <span className="bui-item-media" data-variant="icon"><Folder /></span>
    <div className="bui-item-content">
      <span className="bui-item-title">Contracts</span>
      <span className="bui-item-description">14 files</span>
    </div>
  </div>
);

export const WithAvatar = () => (
  <div className="bui-item" data-variant="outline">
    <Person initials="DA" />
    <div className="bui-item-content">
      <span className="bui-item-title">Deniz Acar</span>
      <span className="bui-item-description">Editor</span>
    </div>
  </div>
);

export const WithImage = () => (
  <div className="bui-item" data-variant="outline">
    <span className="bui-item-media"><img className="bui-item-image" src={cover} alt="" /></span>
    <div className="bui-item-content">
      <span className="bui-item-title">Ridge walk</span>
      <span className="bui-item-description">14 km, 5 hours</span>
    </div>
  </div>
);

export const LinkItem = () => (
  <a className="bui-item" data-variant="outline" href="#billing">
    <span className="bui-item-content">
      <span className="bui-item-title">Billing</span>
      <span className="bui-item-description">Plan, card and invoices.</span>
    </span>
    <span className="bui-item-actions"><Chevron /></span>
  </a>
);

export const WithMenu = () => (
  <div className="bui-item" data-variant="outline">
    <Person initials="EK" />
    <div className="bui-item-content">
      <span className="bui-item-title">Ela Kaya</span>
      <span className="bui-item-description">Viewer</span>
    </div>
    <div className="bui-item-actions">
      <Menu.Root>
        <Menu.Trigger className="bui-button" data-variant="ghost" aria-label="Actions for Ela Kaya">⋯</Menu.Trigger>
        <Menu.Portal>
          <Menu.Positioner className="bui-positioner" sideOffset={6} align="end">
            <Menu.Popup className="bui-menu-popup">
              <Menu.Item className="bui-menu-item">Make editor</Menu.Item>
              <Menu.Item className="bui-menu-item" data-tone="danger">Remove</Menu.Item>
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>
    </div>
  </div>
);

export const HeaderAndFooter = () => (
  <div className="bui-item" data-variant="outline">
    <div className="bui-item-header"><span>Invoice</span><span>INV-104</span></div>
    <div className="bui-item-content">
      <span className="bui-item-title">Forest Ltd</span>
      <span className="bui-item-description">Kitchen drawings, second round.</span>
    </div>
    <div className="bui-item-footer"><span>Due January 14</span><span>$1,200</span></div>
  </div>
);

export const Group = () => (
  <ul className="bui-item-group">
    {[{ initials: "DA", name: "Deniz Acar", role: "Editor" }, { initials: "EK", name: "Ela Kaya", role: "Viewer" }].map(({ initials, name, role }) => (
      <li key={name}>
        <div className="bui-item" data-variant="outline" data-size="small">
          <Person initials={initials} />
          <div className="bui-item-content"><span className="bui-item-title">{name}</span></div>
          <div className="bui-item-actions">{role}</div>
        </div>
      </li>
    ))}
  </ul>
);

export const DividedGroup = () => (
  <ul className="bui-item-group" data-divided="">
    {[["Subtotal", "$1,000"], ["Tax", "$200"], ["Total", "$1,200"]].map(([label, amount]) => (
      <li key={label}>
        <div className="bui-item" data-size="small">
          <div className="bui-item-content"><span className="bui-item-title">{label}</span></div>
          <div className="bui-item-actions">{amount}</div>
        </div>
      </li>
    ))}
  </ul>
);
