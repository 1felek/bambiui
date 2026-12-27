"use client";
import { PreviewCard } from "@base-ui/react/preview-card";

function Shell({ arrow, ...position }: PreviewCard.Positioner.Props & { arrow?: boolean }) {
  return (
    <PreviewCard.Root>
      <PreviewCard.Trigger className="bui-preview-card-trigger" href="https://base-ui.com">Base UI</PreviewCard.Trigger>
      <PreviewCard.Portal>
        <PreviewCard.Positioner className="bui-positioner" sideOffset={arrow ? 12 : 8} {...position}>
          <PreviewCard.Popup className="bui-preview-card-popup">
            {arrow && <PreviewCard.Arrow className="bui-preview-card-arrow" />}
            <strong className="bui-preview-card-title">Base UI</strong>
            <span className="bui-preview-card-description">Unstyled, accessible React components.</span>
          </PreviewCard.Popup>
        </PreviewCard.Positioner>
      </PreviewCard.Portal>
    </PreviewCard.Root>
  );
}

export const Default = () => <Shell />;

export const WithArrow = () => <Shell arrow />;

export const Top = () => <Shell side="top" />;

export const Right = () => <Shell side="right" />;
