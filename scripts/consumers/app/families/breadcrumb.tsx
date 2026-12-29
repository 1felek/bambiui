"use client";
import * as React from "react";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbMenuButton, BreadcrumbPage, BreadcrumbSeparator, BreadcrumbText } from "../components/bui/breadcrumb";
import { Menu, MenuLinkItem, MenuPopup, MenuTrigger } from "../components/bui/menu";
import { Case, note, pressed, root } from "../kit";

const Step = ({ children }: { children: React.ReactNode }) => <><BreadcrumbItem>{children}</BreadcrumbItem><BreadcrumbSeparator>/</BreadcrumbSeparator></>;
const Trail = ({ children, last }: { children?: React.ReactNode; last: string }) => <Breadcrumb><BreadcrumbList>{children}<BreadcrumbItem><BreadcrumbPage>{last}</BreadcrumbPage></BreadcrumbItem></BreadcrumbList></Breadcrumb>;

export default function Page() {
  return (
    <>
      <Case name="Own"><Breadcrumb ref={root} className="own" onPointerDown={pressed}><BreadcrumbList><BreadcrumbItem><BreadcrumbLink href="#walks"><BreadcrumbText>All <i>walks</i></BreadcrumbText></BreadcrumbLink></BreadcrumbItem><BreadcrumbSeparator /><BreadcrumbItem><BreadcrumbPage>Lake</BreadcrumbPage></BreadcrumbItem></BreadcrumbList></Breadcrumb></Case>
      <Case name="Default"><Trail last="Bills"><Step><BreadcrumbLink href="#projects">Projects</BreadcrumbLink></Step><Step><BreadcrumbLink href="#forest">Forest house</BreadcrumbLink></Step></Trail></Case>
      <Case name="Collapsed">
        <Trail last="Bills">
          <Step><BreadcrumbLink href="#home">Home</BreadcrumbLink></Step>
          <Step><Menu><MenuTrigger render={<BreadcrumbMenuButton />} aria-label="Show hidden pages">…</MenuTrigger><MenuPopup><MenuLinkItem href="#clients">Clients</MenuLinkItem><MenuLinkItem href="#forest">Forest Ltd</MenuLinkItem></MenuPopup></Menu></Step>
        </Trail>
      </Case>
      <Case name="Plain"><BreadcrumbMenuButton onClick={() => note("own")}>More</BreadcrumbMenuButton></Case>
      <Case name="Disabled"><BreadcrumbMenuButton disabled onClick={() => note("Disabled")}>More</BreadcrumbMenuButton></Case>
      <Case name="ReadOnly"><BreadcrumbMenuButton data-readonly="">More</BreadcrumbMenuButton></Case>
    </>
  );
}
