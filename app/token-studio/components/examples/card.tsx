"use client";
import { Button } from "../button";
import { Card, CardAction, CardBody, CardContent, CardDescription, CardFooter, CardHeader, CardLink, CardMedia, CardTitle } from "../card";
import { Field, FieldControl, FieldLabel } from "../field";

const photo =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 320 180' preserveAspectRatio='xMidYMid slice'%3E%3Crect width='320' height='180' fill='%23c9d7e8'/%3E%3Ccircle cx='236' cy='58' r='24' fill='%23f4e3b2'/%3E%3Cpath d='M0 180 90 70l62 74 40-44 128 80z' fill='%23455a75'/%3E%3C/svg%3E";

export const Default = () => (
  <Card>
    <CardHeader>
      <CardTitle>Team plan</CardTitle>
      <CardDescription>For up to 20 people.</CardDescription>
    </CardHeader>
    <CardContent>Shared projects, comments and a 90-day history.</CardContent>
    <CardFooter>
      <Button>Upgrade</Button>
      <Button variant="ghost">Compare plans</Button>
    </CardFooter>
  </Card>
);

export const WithAction = () => (
  <Card>
    <CardHeader>
      <CardTitle>Weekly report</CardTitle>
      <CardDescription>Sent every Monday.</CardDescription>
      <CardAction render={<Button variant="outline" />}>Edit</CardAction>
    </CardHeader>
    <CardContent>Three people receive this report.</CardContent>
  </Card>
);

export const Small = () => (
  <Card size="small">
    <CardHeader>
      <CardTitle>Storage</CardTitle>
      <CardDescription>12 of 50 GB used</CardDescription>
    </CardHeader>
    <CardContent>Videos take up the most space.</CardContent>
  </Card>
);

export const Elevated = () => (
  <Card variant="elevated">
    <CardHeader>
      <CardTitle>Next payment</CardTitle>
      <CardDescription>January 14</CardDescription>
    </CardHeader>
    <CardContent>$48 for four seats.</CardContent>
  </Card>
);

export const Filled = () => (
  <Card variant="filled">
    <CardHeader>
      <CardTitle>Need a hand?</CardTitle>
      <CardDescription>We reply within a day.</CardDescription>
    </CardHeader>
    <CardContent>Write to support from any project.</CardContent>
  </Card>
);

export const Divided = () => (
  <Card divided>
    <CardHeader>
      <CardTitle>Delete workspace</CardTitle>
    </CardHeader>
    <CardContent>Projects and files are removed for everyone.</CardContent>
    <CardFooter>
      <Button variant="outline">Delete workspace</Button>
    </CardFooter>
  </Card>
);

export const WithImage = () => (
  <Card>
    <CardMedia src={photo} alt="Mountains under a low sun" />
    <CardHeader>
      <CardTitle>Two days in the hills</CardTitle>
      <CardDescription>Route, huts and packing list.</CardDescription>
    </CardHeader>
  </Card>
);

export const Horizontal = () => (
  <Card orientation="horizontal">
    <CardMedia src={photo} alt="" />
    <CardBody>
      <CardHeader>
        <CardTitle>Ridge walk</CardTitle>
        <CardDescription>14 km, 5 hours</CardDescription>
      </CardHeader>
      <CardContent>Starts at the station.</CardContent>
    </CardBody>
  </Card>
);

// The link in the title covers the card, so its name stays short and the text stays readable.
export const LinkCard = () => (
  <Card>
    <CardHeader>
      <CardTitle><CardLink href="#guide">Getting started</CardLink></CardTitle>
      <CardDescription>Set up your first project in ten minutes.</CardDescription>
    </CardHeader>
  </Card>
);

export const WithForm = () => (
  <Card render={<form onSubmit={(event) => event.preventDefault()} />}>
    <CardHeader>
      <CardTitle>Sign in</CardTitle>
      <CardDescription>We send a link to your email.</CardDescription>
    </CardHeader>
    <CardContent>
      <Field>
        <FieldLabel>Email</FieldLabel>
        <FieldControl type="email" autoComplete="email" placeholder="deniz@example.com" />
      </Field>
    </CardContent>
    <CardFooter>
      <Button type="submit">Send link</Button>
    </CardFooter>
  </Card>
);
