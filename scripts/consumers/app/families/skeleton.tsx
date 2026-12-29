"use client";
import { Skeleton, SkeletonHidden, SkeletonRow, SkeletonStack } from "../components/bui/skeleton";
import { Case, pressed, root } from "../kit";

export default function Page() {
  return (
    <Case name="Own">
      <div aria-busy="true"><SkeletonHidden role="status">Loading the walk</SkeletonHidden><SkeletonStack><SkeletonRow><Skeleton ref={root} className="own" onPointerDown={pressed} shape="circle" style={{ width: 40, height: 40 }} /><Skeleton shape="text" animation="wave" style={{ width: 120 }} /></SkeletonRow></SkeletonStack></div>
    </Case>
  );
}
