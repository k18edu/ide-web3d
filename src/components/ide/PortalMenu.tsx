import { useState } from "react";
import { Globe, Link } from "@phosphor-icons/react";
import { useTranslation } from "react-i18next";

const PORTAL_LINKS = [
  {
    key: "portal.blog",
    href: "https://jaygodsinger.github.io/",
    label: "blog",
    icon: <Globe size={13} weight="bold" />,
  },
  {
    key: "portal.showcase",
    href: "https://aieduverse.github.io/web3d",
    label: "showcase",
    icon: <Link size={13} weight="bold" />,
  },
] as const;

export function PortalMenu() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);

  return (
    <div className="relative inline-block">
      <button
        className="ui-control grid size-7 place-items-center text-dim hover:text-ink"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="true"
        title={t("portal.menuTitle")}
        aria-label={t("portal.menuTitle")}
      >
        <Globe size={14} weight="bold" />
      </button>
      {open && (
        <div
          className="select-menu-popover absolute left-[-20px] top-full mt-1 w-[210px] rounded-lg border border-line bg-panel shadow-lg z-30"
          role="menu"
        >
          {PORTAL_LINKS.map((link) => (
            <a
              key={link.key}
              href={link.href}
              target="_blank"
              rel="noopener noreferrer"
              className="select-menu-option block px-3 py-2 text-[11px] text-ink hover:bg-deep/40 focus-visible:bg-deep/40 focus-visible:outline-none"
              role="menuitem"
              onClick={() => setOpen(false)}
            >
              <span className="mr-2">{link.icon}</span>
              {t(link.key)}
              <span className="ml-auto text-[9px] text-dim">↗</span>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
