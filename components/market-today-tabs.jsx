"use client";

import { Children, useId, useState } from "react";

export function MarketTodayTabs({ ariaLabel, children, tabs }) {
  const panels = Children.toArray(children);
  const [activeId, setActiveId] = useState(tabs?.[0]?.id);
  const baseId = useId().replace(/:/g, "");

  if (!tabs?.length) {
    return null;
  }

  return (
    <>
      <ul
        className="nav nav-tabs border-bottom-0 rounded-top d-inline-flex flex-nowrap overflow-auto"
        role="tablist"
        aria-label={ariaLabel}
      >
        {tabs.map((tab) => {
          const isActive = tab.id === activeId;

          return (
            <li className="nav-item" role="presentation" key={tab.id}>
              <button
                className={`nav-link text-center text-nowrap fw-semibold rounded-0 rounded-top-1 ${
                  isActive
                    ? "active text-body border-0 border-bottom border-primary border-4"
                    : "text-body-secondary"
                }`}
                id={`${baseId}-${tab.id}-tab`}
                type="button"
                role="tab"
                aria-controls={`${baseId}-${tab.id}-panel`}
                aria-selected={isActive}
                onClick={() => setActiveId(tab.id)}
              >
                {tab.label}
              </button>
            </li>
          );
        })}
      </ul>
      <div className="tab-content">
        {tabs.map((tab, index) => {
          const isActive = tab.id === activeId;

          return (
            <div
              className={`tab-pane fade ${isActive ? "show active" : ""}`}
              id={`${baseId}-${tab.id}-panel`}
              role="tabpanel"
              aria-labelledby={`${baseId}-${tab.id}-tab`}
              tabIndex={0}
              key={tab.id}
            >
              {panels[index]}
            </div>
          );
        })}
      </div>
    </>
  );
}
