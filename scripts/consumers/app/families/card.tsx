"use client";
import { Button } from "../components/bui/button";
import { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardLink, CardTitle } from "../components/bui/card";
import { Input } from "../components/bui/input";
import { Case, note, pressed, root } from "../kit";

export default function Page() {
  return (
    <>
      <Case name="Own"><Card ref={root} className="own" onPointerDown={pressed} variant="elevated" divided><CardHeader><CardTitle render={<h2 />}>Evening walk</CardTitle><CardDescription>14 km, <i>by the lake</i></CardDescription><CardAction>New</CardAction></CardHeader><CardContent>At the station.</CardContent><CardFooter>Free</CardFooter></Card></Case>
      <Case name="LinkCard"><Card size="small"><CardTitle><CardLink href="#walk">Walk</CardLink></CardTitle></Card></Case>
      <Case name="WithForm"><Card render={<form onSubmit={(event) => { event.preventDefault(); note("own"); }} />}><CardContent><Input aria-label="Name" /></CardContent><CardFooter><Button type="submit">Join</Button></CardFooter></Card></Case>
    </>
  );
}
