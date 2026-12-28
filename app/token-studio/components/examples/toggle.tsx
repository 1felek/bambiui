"use client";
import { Toggle } from "../toggle";

export const Default = () => <Toggle>Pin</Toggle>;

export const Pressed = () => <Toggle defaultPressed>Pinned</Toggle>;

export const Disabled = () => <Toggle disabled>Pin</Toggle>;

export const DisabledPressed = () => <Toggle disabled defaultPressed>Pinned</Toggle>;
