"use client";

export const Default = () => <span className="bui-skeleton" aria-hidden="true" />;

export const Text = () => (
  <div className="bui-skeleton-stack" aria-hidden="true">
    <span className="bui-skeleton" data-shape="text" />
    <span className="bui-skeleton" data-shape="text" />
    <span className="bui-skeleton" data-shape="text" style={{ width: "60%" }} />
  </div>
);

export const Circle = () => <span className="bui-skeleton" data-shape="circle" aria-hidden="true" />;

export const Wave = () => <span className="bui-skeleton" data-animation="wave" aria-hidden="true" />;

export const Still = () => <span className="bui-skeleton" data-animation="none" aria-hidden="true" />;

// aria-busy belongs on the region that loads, with one short message instead of a row of empty shapes.
export const Person = () => (
  <div aria-busy="true">
    <span className="bui-skeleton-hidden" role="status">Loading profile</span>
    <div className="bui-skeleton-row" aria-hidden="true">
      <span className="bui-skeleton" data-shape="circle" />
      <div className="bui-skeleton-stack">
        <span className="bui-skeleton" data-shape="text" style={{ width: "70%" }} />
        <span className="bui-skeleton" data-shape="text" style={{ width: "45%" }} />
      </div>
    </div>
  </div>
);

export const Article = () => (
  <div aria-busy="true">
    <span className="bui-skeleton-hidden" role="status">Loading article</span>
    <div className="bui-skeleton-stack" aria-hidden="true">
      <span className="bui-skeleton" />
      <span className="bui-skeleton" data-shape="text" style={{ width: "80%" }} />
      <span className="bui-skeleton" data-shape="text" style={{ width: "55%" }} />
    </div>
  </div>
);

export const List = () => (
  <div aria-busy="true">
    <span className="bui-skeleton-hidden" role="status">Loading messages</span>
    <div className="bui-skeleton-stack" aria-hidden="true">
      {[80, 60, 70].map((width) => (
        <div className="bui-skeleton-row" key={width}>
          <span className="bui-skeleton" data-shape="circle" style={{ width: 24, height: 24 }} />
          <span className="bui-skeleton" data-shape="text" style={{ width: `${width}%` }} />
        </div>
      ))}
    </div>
  </div>
);
