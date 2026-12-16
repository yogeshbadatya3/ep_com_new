import Link from "next/link";

const tabs = [
  { key: "upcoming", label: "Upcoming IPOs", href: "/ipo/upcoming" },
  { key: "open", label: "Open IPOs", href: "/ipo/open" },
  { key: "closed", label: "Closed IPOs", href: "/ipo/closed" },
];

export function IpoTabs({ activeTab }) {
  return (
    <nav
      className="nav d-inline-flex flex-nowrap gap-4 overflow-x-auto overflow-y-hidden mb-0 border-bottom rounded-top hide-scrollbar flex-grow-1"
      role="tablist"
      aria-label="IPO categories"
    >
      {tabs.map((tab) => {
        const isActive = activeTab === tab.key;

        return (
          <Link
            key={tab.key}
            href={tab.href}
            prefetch={false}
            className={`nav-link flex-shrink-0 text-center text-nowrap rounded-0 px-0 py-2 bg-transparent fs-6 ${
              isActive
                ? "active text-body-emphasis border-0 border-bottom border-secondary border-2 fw-semibold"
                : "text-body-secondary fw-normal"
            }`}
            aria-current={isActive ? "page" : undefined}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
