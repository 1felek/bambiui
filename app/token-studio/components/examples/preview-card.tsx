"use client";
import { PreviewCard, PreviewCardDescription, PreviewCardPopup, PreviewCardTitle, PreviewCardTrigger, type PreviewCardPopupProps } from "../preview-card";

const Shell = (popup: Pick<PreviewCardPopupProps, "side" | "arrow">) => (
  <PreviewCard>
    <PreviewCardTrigger href="https://base-ui.com">Base UI</PreviewCardTrigger>
    <PreviewCardPopup {...popup}>
      <PreviewCardTitle>Base UI</PreviewCardTitle>
      <PreviewCardDescription>Unstyled, accessible React components.</PreviewCardDescription>
    </PreviewCardPopup>
  </PreviewCard>
);

export const Default = () => <Shell />;

export const WithArrow = () => <Shell arrow />;

export const Top = () => <Shell side="top" />;

export const Right = () => <Shell side="right" />;
