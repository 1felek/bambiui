"use client";
import { Avatar, AvatarFallback, AvatarImage } from "../avatar";

const photo =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'%3E%3Crect width='40' height='40' fill='%23c9d7e8'/%3E%3Ccircle cx='20' cy='16' r='7' fill='%23455a75'/%3E%3Cpath d='M6 40a14 14 0 0 1 28 0z' fill='%23455a75'/%3E%3C/svg%3E";

function Person({ src }: { src?: string }) {
  return (
    <Avatar>
      {src && <AvatarImage src={src} alt="Deniz" />}
      <AvatarFallback>DA</AvatarFallback>
    </Avatar>
  );
}

export const Default = () => <Person />;

export const Image = () => <Person src={photo} />;

// The initials show when the photo cannot load.
export const BrokenImage = () => <Person src="data:image/png;base64,AA==" />;
