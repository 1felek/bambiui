"use client";
import { Skeleton, SkeletonHidden, SkeletonRow, SkeletonStack } from "../skeleton";

export const Default = () => <Skeleton />;

export const Text = () => (
  <SkeletonStack aria-hidden="true">
    <Skeleton shape="text" />
    <Skeleton shape="text" />
    <Skeleton shape="text" style={{ width: "60%" }} />
  </SkeletonStack>
);

export const Circle = () => <Skeleton shape="circle" />;

export const Wave = () => <Skeleton animation="wave" />;

export const Still = () => <Skeleton animation="none" />;

// aria-busy belongs on the region that loads, with one short message instead of a row of empty shapes.
export const Person = () => (
  <div aria-busy="true">
    <SkeletonHidden role="status">Loading profile</SkeletonHidden>
    <SkeletonRow aria-hidden="true">
      <Skeleton shape="circle" />
      <SkeletonStack>
        <Skeleton shape="text" style={{ width: "70%" }} />
        <Skeleton shape="text" style={{ width: "45%" }} />
      </SkeletonStack>
    </SkeletonRow>
  </div>
);

export const Article = () => (
  <div aria-busy="true">
    <SkeletonHidden role="status">Loading article</SkeletonHidden>
    <SkeletonStack aria-hidden="true">
      <Skeleton />
      <Skeleton shape="text" style={{ width: "80%" }} />
      <Skeleton shape="text" style={{ width: "55%" }} />
    </SkeletonStack>
  </div>
);

export const List = () => (
  <div aria-busy="true">
    <SkeletonHidden role="status">Loading messages</SkeletonHidden>
    <SkeletonStack aria-hidden="true">
      {[80, 60, 70].map((width) => (
        <SkeletonRow key={width}>
          <Skeleton shape="circle" style={{ width: 24, height: 24 }} />
          <Skeleton shape="text" style={{ width: `${width}%` }} />
        </SkeletonRow>
      ))}
    </SkeletonStack>
  </div>
);
