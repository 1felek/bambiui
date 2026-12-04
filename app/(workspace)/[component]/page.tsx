import { notFound } from "next/navigation";
import { foundationIds, isFoundation } from "../../studio/foundations";
import Studio from "../../studio/studio";

export const dynamicParams = false;

export function generateStaticParams() {
  return foundationIds.map((component) => ({ component }));
}

export default async function FoundationPage({ params }: { params: Promise<{ component: string }> }) {
  const { component } = await params;
  if (!isFoundation(component)) notFound();
  return <Studio key={component} foundation={component} />;
}
