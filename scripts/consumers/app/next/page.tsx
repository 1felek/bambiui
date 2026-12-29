import type { Metadata } from "next";
import Link from "next/link";
import { Alert, AlertContent, AlertTitle } from "../components/bui/alert";
import { Badge } from "../components/bui/badge";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "../components/bui/breadcrumb";
import { Button } from "../components/bui/button";
import { Card, CardContent, CardTitle } from "../components/bui/card";
import { Dialog, DialogClose, DialogPopup, DialogTitle, DialogTrigger } from "../components/bui/dialog";
import { Item, ItemTitle } from "../components/bui/item";
import { Select, SelectItem, SelectPopup, SelectTrigger, SelectValue } from "../components/bui/select";
import { Table } from "../components/bui/table";
import { Tabs, TabsList, TabsPanel, TabsTab } from "../components/bui/tabs";

/** Only a server page can have this. The families above are some of each kind, with "use client" and without. */
export const metadata: Metadata = { title: "Walks from the server" };

const walks = [{ name: "Lake", km: 14 }, { name: "Hills", km: 9 }];

export default async function Page() {
  const found = await Promise.resolve(walks);
  return (
    <main>
      <Breadcrumb><BreadcrumbList><BreadcrumbItem><BreadcrumbLink render={<Link href="/families/card" />}>Cards</BreadcrumbLink></BreadcrumbItem><BreadcrumbSeparator /><BreadcrumbItem><BreadcrumbPage>Walks</BreadcrumbPage></BreadcrumbItem></BreadcrumbList></Breadcrumb>
      <Alert icon={<b>!</b>}><AlertContent><AlertTitle>Take water</AlertTitle></AlertContent></Alert>
      <Card className="own"><CardTitle>Walks <Badge tone="info">{found.length}</Badge></CardTitle><CardContent><Item render={<Link href="/families/item" />}><ItemTitle>All items</ItemTitle></Item></CardContent></Card>
      <Table caption="Walks"><tbody>{found.map((walk) => <tr key={walk.name}><th scope="row">{walk.name}</th><td>{walk.km} km</td></tr>)}</tbody></Table>
      <Dialog><DialogTrigger render={<Button variant="soft" />}>Join</DialogTrigger><DialogPopup><DialogTitle>Which walk?</DialogTitle><DialogClose>Neither</DialogClose></DialogPopup></Dialog>
      <Select items={{ lake: "Lake", hills: "Hills" }} defaultValue="lake"><SelectTrigger aria-label="Walk"><SelectValue /></SelectTrigger><SelectPopup>{found.map(({ name }) => <SelectItem key={name} value={name.toLowerCase()}>{name}</SelectItem>)}</SelectPopup></Select>
      <Tabs defaultValue="when"><TabsList aria-label="About"><TabsTab value="when">When</TabsTab><TabsTab value="where">Where</TabsTab></TabsList><TabsPanel value="when">On Sunday.</TabsPanel><TabsPanel value="where">At the station.</TabsPanel></Tabs>
    </main>
  );
}
