
"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { buildSearchUrl, normalizeSearchKeyword } from "@/lib/search";

const NAV_LINKS = [
  { href: "/categories", label: "Categories" },
  { href: "/products", label: "Products" },
  { href: "/services", label: "Services", className: "nav-link-services" },
  { href: "/suppliers", label: "Suppliers", className: "nav-link-suppliers" },
];

function isActivePath(pathname, href) {
  if (!pathname) return false;
  return pathname === href || pathname.startsWith(`${href}/`);
}

/* Read the auth token through useSyncExternalStore so the server snapshot is
   always logged out and the client updates after hydration without a
   hydration mismatch. */
const subscribeAuth = (callback) => {
  window.addEventListener("advixio-auth-change", callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener("advixio-auth-change", callback);
    window.removeEventListener("storage", callback);
  };
};

const getAuthSnapshot = () => {
  try {
    return Boolean(localStorage.getItem("advixio_token"));
  } catch {
    return false;
  }
};

const getAuthServerSnapshot = () => false;

const SEARCH_ICON = (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    focusable="false"
  >
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-3.5-3.5" />
  </svg>
);

const SUBMIT_ICON = (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    focusable="false"
  >
    <path d="M5 12h14" />
    <path d="m13 6 6 6-6 6" />
  </svg>
);

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();

  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [searchValue, setSearchValue] = useState("");
  const isLoggedIn = useSyncExternalStore(
    subscribeAuth,
    getAuthSnapshot,
    getAuthServerSnapshot
  );

  /* Reset the menu when the route changes (covers browser back/forward). */
  const [lastPathname, setLastPathname] = useState(pathname);
  if (pathname !== lastPathname) {
    setLastPathname(pathname);
    setMenuOpen(false);
  }

  const menuRef = useRef(null);
  const menuButtonRef = useRef(null);
  const rafRef = useRef(0);

  /* Subtle shadow only after the page has scrolled a little. State starts
     false so the server and client markup match on first render. */
  useEffect(() => {
    let ticking = false;

    const update = () => {
      ticking = false;
      setScrolled(window.scrollY > 8);
    };

    const handleScroll = () => {
      if (ticking) return;
      ticking = true;
      rafRef.current = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", handleScroll, { passive: true });

    return () => {
      window.removeEventListener("scroll", handleScroll);
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
    };
  }, []);

  /* Close the mobile menu with Escape, returning focus to the toggle. */
  useEffect(() => {
    if (!menuOpen) return;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [menuOpen]);

  /* Close the mobile menu when clicking outside of it. */
  useEffect(() => {
    if (!menuOpen) return;

    const handlePointerDown = (event) => {
      const target = event.target;
      if (menuRef.current?.contains(target)) return;
      if (menuButtonRef.current?.contains(target)) return;
      setMenuOpen(false);
    };

    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [menuOpen]);

  const closeMenu = () => setMenuOpen(false);

  const handleLogout = () => {
    try {
      localStorage.removeItem("advixio_token");
      localStorage.removeItem("advixio_user");
    } catch {
      /* ignore storage errors */
    }

    setMenuOpen(false);
    window.dispatchEvent(new Event("advixio-auth-change"));
    router.push("/");
  };

  const handleSearch = (event) => {
    event.preventDefault();
    const value = normalizeSearchKeyword(searchValue);
    if (!value) return;

    setMenuOpen(false);
    router.push(buildSearchUrl("products", { search: value }));
  };

  const renderSearchForm = (id, className) => (
    <form
      role="search"
      action="/products"
      method="get"
      className={className}
      onSubmit={handleSearch}
    >
      <label htmlFor={id} className="navbar-sr-only">
        Search products and suppliers
      </label>
      <span className="navbar-search-icon" aria-hidden="true">
        {SEARCH_ICON}
      </span>
      <input
        id={id}
        type="search"
        name="search"
        value={searchValue}
        onChange={(event) => setSearchValue(event.target.value)}
        placeholder="Search products, suppliers..."
        maxLength={100}
        autoComplete="off"
      />
      <button type="submit" className="navbar-search-submit" aria-label="Search">
        {SUBMIT_ICON}
      </button>
    </form>
  );

  return (
    <header className={`navbar${scrolled ? " navbar-scrolled" : ""}`}>
      <div className="navbar-container">
        <Link href="/" className="navbar-logo" onClick={closeMenu}>
          <img
            src="/footerLogo-96.webp"
            alt="Advixio360 Logo"
            className="navbar-logo-icon"
            width={42}
            height={42}
            fetchPriority="high"
            decoding="async"
          />
          <span className="navbar-logo-text">Advixio360</span>
        </Link>

        <nav className="desktop-nav" aria-label="Primary">
          {NAV_LINKS.map((link) => {
            const active = isActivePath(pathname, link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`nav-link${link.className ? ` ${link.className}` : ""}${
                  active ? " active" : ""
                }`}
                aria-current={active ? "page" : undefined}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {renderSearchForm("navbar-search-desktop", "navbar-search")}

        <div className="navbar-actions">
          {isLoggedIn ? (
            <>
              <Link href="/dashboard" className="dashboard-button">
                Dashboard
              </Link>
              <button
                type="button"
                className="logout-button"
                onClick={handleLogout}
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <Link href="/login" className="login-button">
                Login
              </Link>
              <Link href="/requirements" className="post-button">
                Post Buy Requirement
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          ref={menuButtonRef}
          className="mobile-menu-button"
          onClick={() => setMenuOpen((open) => !open)}
          aria-label="Toggle menu"
          aria-expanded={menuOpen}
          aria-controls="navbar-mobile-menu"
        >
          {menuOpen ? (
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
              focusable="false"
            >
              <path d="m6 6 12 12" />
              <path d="m18 6-12 12" />
            </svg>
          ) : (
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
              focusable="false"
            >
              <path d="M4 7h16" />
              <path d="M4 12h16" />
              <path d="M4 17h16" />
            </svg>
          )}
        </button>
      </div>

      {menuOpen && (
        <div id="navbar-mobile-menu" ref={menuRef} className="mobile-menu">
          {renderSearchForm("navbar-search-mobile", "navbar-search mobile-search")}

          <nav className="mobile-nav" aria-label="Mobile primary">
            {NAV_LINKS.map((link) => {
              const active = isActivePath(pathname, link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`nav-link${active ? " active" : ""}`}
                  aria-current={active ? "page" : undefined}
                  onClick={closeMenu}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          <div className="mobile-actions">
            {isLoggedIn ? (
              <>
                <Link
                  href="/dashboard"
                  className="dashboard-button"
                  onClick={closeMenu}
                >
                  Dashboard
                </Link>
                <Link
                  href="/requirements"
                  className="post-button"
                  onClick={closeMenu}
                >
                  Post Buy Requirement
                </Link>
                <button
                  type="button"
                  className="logout-button"
                  onClick={handleLogout}
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="login-button"
                  onClick={closeMenu}
                >
                  Login
                </Link>
                <Link
                  href="/requirements"
                  className="post-button"
                  onClick={closeMenu}
                >
                  Post Buy Requirement
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
