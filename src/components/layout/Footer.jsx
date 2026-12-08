
import Link from "next/link";

export default function Footer() {
  const styles = {
    footer: {
      background: "linear-gradient(135deg, #1E3A8A 0%, #1E3A8A 100%)",
      color: "#FFFFFF",
      paddingTop: "56px",
      fontFamily: "inherit",
    },

    main: {
      display: "grid",
      gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 220px), 1fr))",
      gap: "42px",
      paddingBottom: "50px",
    },

    logo: {
      display: "inline-flex",
      alignItems: "center",
      gap: "2px",
      color: "#FFFFFF",
      fontSize: "36px",
      fontWeight: 800,
      letterSpacing: "-1.5px",
      textDecoration: "none",
    },

    logoAccent: {
      color: "#93C5FD",
    },

    description: {
      maxWidth: "360px",
      marginTop: "22px",
      color: "#93C5FD",
      fontSize: "17px",
      lineHeight: 1.9,
    },

    heading: {
      marginBottom: "24px",
      color: "#FFFFFF",
      fontSize: "21px",
      fontWeight: 750,
    },

    links: {
      display: "flex",
      flexDirection: "column",
      gap: "17px",
    },

    link: {
      color: "#93C5FD",
      textDecoration: "none",
      fontSize: "17px",
      lineHeight: 1.6,
      overflowWrap: "anywhere",
    },

    socialLinks: {
      display: "flex",
      flexWrap: "wrap",
      gap: "12px",
      marginTop: "25px",
    },

    social: {
      display: "inline-flex",
      width: "44px",
      height: "44px",
      alignItems: "center",
      justifyContent: "center",
      border: "1px solid rgba(255, 255, 255, 0.15)",
      borderRadius: "12px",
      background: "rgba(255, 255, 255, 0.05)",
      color: "#FFFFFF",
      textDecoration: "none",
      fontSize: "18px",
      fontWeight: 700,
    },

    contactButton: {
      display: "inline-flex",
      alignItems: "center",
      gap: "9px",
      marginTop: "25px",
      padding: "14px 21px",
      borderRadius: "10px",
      background: "linear-gradient(135deg, #3B82F6, #2563EB)",
      color: "#FFFFFF",
      textDecoration: "none",
      fontSize: "16px",
      fontWeight: 650,
    },

    bottom: {
      borderTop: "1px solid rgba(255, 255, 255, 0.12)",
      padding: "25px 0",
    },

    bottomInner: {
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      flexWrap: "wrap",
      gap: "18px",
    },

    bottomText: {
      margin: 0,
      color: "#60A5FA",
      fontSize: "15px",
      lineHeight: 1.8,
    },

    bottomLinks: {
      display: "flex",
      flexWrap: "wrap",
      gap: "22px",
    },
  };

  // Footer links helper
  const footerLink = (href, text) => {
    if (
      href.startsWith("mailto:") ||
      href.startsWith("tel:") ||
      href === "#"
    ) {
      return (
        <a
          key={text}
          href={href}
          className="footer-redesign-link"
          style={styles.link}
        >
          {text}
        </a>
      );
    }

    return (
      <Link
        key={text}
        href={href}
        className="footer-redesign-link"
        style={styles.link}
      >
        {text}
      </Link>
    );
  };

  return (
    <footer className="footer" style={styles.footer}>
      {/* Main Footer */}
      <div className="footer-main container" style={styles.main}>
        {/* Brand */}
        <div className="footer-brand">
          <Link href="/" className="footer-logo" style={styles.logo}>
            <img
              src="/footerLogo-96.webp"
              alt="Advixio360 Logo"
              className="footer-logo-icon"
              width={42}
              height={42}
              loading="lazy"
              decoding="async"
              style={{
                display: "block",
                width: "42px",
                height: "42px",
                marginRight: "5px",
                objectFit: "contain",
                borderRadius: "8px",
              }}
            />

            <span>
              Advixio
              <span style={styles.logoAccent}>360</span>
            </span>
          </Link>

          <p style={styles.description}>
            India&apos;s trusted B2B sourcing platform connecting verified
            suppliers with buyers, products and business opportunities
            across the nation.
          </p>

          {/* Social Links */}
          <div className="social-links" style={styles.socialLinks}>
            {/* Facebook */}
            <a
              href="https://www.facebook.com/profile.php?id=61595198248553"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Facebook"
              style={styles.social}
            >
              f
            </a>

            {/* Instagram */}
            <a
              href="https://www.instagram.com/advixio360/"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Instagram"
              style={styles.social}
            >
              ig
            </a>

            {/* LinkedIn */}
            <a
              href="https://www.linkedin.com/company/advixio360/"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="LinkedIn"
              style={styles.social}
            >
              in
            </a>
            {/* X (Twitter) */}
            <a
              href="https://x.com/Advixio360"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="X (Twitter)"
              style={styles.social}
            >
              𝕏
            </a>
          </div>
        </div>

        {/* Quick Links */}
        <div className="footer-column">
          <h3 style={styles.heading}>Quick Links</h3>

          <div style={styles.links}>
            {footerLink("/", "Home")}
            {footerLink("/about", "About Us")}
            {footerLink("/blogs", "Blogs")}
            {footerLink("/products", "Products")}
            {footerLink("/contact", "Contact Us")}
          </div>
        </div>

        {/* Popular Categories */}
        <div className="footer-column">
          <h3 style={styles.heading}>Popular Categories</h3>

          <div style={styles.links}>
            {footerLink("/products?category=industrial-machinery", "Industrial Machinery")}
            {/* TODO: Add matching category slug when Chemicals category page is confirmed */}
            {footerLink("/products", "Chemicals")}
            {/* TODO: Add matching category slug when Textiles & Apparel category page is confirmed */}
            {footerLink("/products", "Textiles & Apparel")}
            {footerLink("/products?category=electrical-electronics", "Electronics & Electrical")}
          </div>
        </div>

        {/* Contact */}
        <div className="footer-column">
          <h3 style={styles.heading}>Contact Us</h3>

          <div style={styles.links}>
            {footerLink(
              "mailto:support@advixio360.com",
              "support@advixio360.com"
            )}

            {footerLink(
              "tel:+918530955850",
              "+91 8530955850"
            )}
          </div>

          <Link href="/contact" style={styles.contactButton}>
            Get in Touch <span aria-hidden="true">→</span>
          </Link>
        </div>
      </div>

      {/* Bottom Footer */}
      <div className="footer-bottom" style={styles.bottom}>
        <div
          className="container footer-bottom-inner"
          style={styles.bottomInner}
        >
          <div>
            <p style={styles.bottomText}>
              © 2026 Advixio360. All rights reserved.
            </p>

            <p
              style={{
                ...styles.bottomText,
                marginTop: "5px",
              }}
            >
              B2B Business Discovery Marketplace
            </p>
          </div>

          {/* Legal Links */}
          <div className="footer-bottom-links" style={styles.bottomLinks}>
            <Link
              href="/terms-and-conditions"
              className="footer-redesign-link"
              style={styles.link}
            >
              Terms of Service
            </Link>

            <Link
              href="/privacy-policy"
              className="footer-redesign-link"
              style={styles.link}
            >
              Privacy Policy
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
