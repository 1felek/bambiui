"use client";
import { Avatar, AvatarFallback, AvatarImage } from "../components/bui/avatar";
import { Case, note, pressed, root } from "../kit";

const face = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 8 8'%3E%3Cpath d='M0 0h8v8H0z' fill='teal'/%3E%3C/svg%3E";

export default function Page() {
  return (
    <>
      <Case name="Own"><Avatar ref={root} className="own" onPointerDown={pressed}><AvatarImage src={face} alt="Deniz" onLoadingStatusChange={(status) => note("own", status)} /><AvatarFallback>D</AvatarFallback></Avatar></Case>
      <Case name="Fallback"><Avatar><AvatarFallback>EK</AvatarFallback></Avatar></Case>
    </>
  );
}
