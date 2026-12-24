"use client";
import { Toggle } from "@base-ui/react/toggle";

export const Default = () => <Toggle className="bui-toggle">Pin</Toggle>;

export const Pressed = () => <Toggle className="bui-toggle" defaultPressed>Pinned</Toggle>;

export const Disabled = () => <Toggle className="bui-toggle" disabled>Pin</Toggle>;

export const DisabledPressed = () => <Toggle className="bui-toggle" disabled defaultPressed>Pinned</Toggle>;
