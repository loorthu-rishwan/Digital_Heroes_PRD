/**
 * Digital Heroes Site Configuration
 * Single source of truth for site-wide metadata, navigation, and contact info
 */

export const siteConfig = {
  name: "DIGITAL HEROES",
  legalName: "Digital Heroes Print Studio Co.",
  domain: "digitalheroes.co.in",
  url: process.env.NEXT_PUBLIC_SITE_URL || "https://digitalheroes.co.in",
  tagline: "Print ideas. Make them real.",
  description:
    "Custom labels, event numbers, trophies, signage and precision-made products. Designed your way. Produced with care.",
  edition: "2026 Edition",
  
  navigation: {
    main: [
      { name: "Products", href: "/products", badge: null },
      { name: "Our Divisions", href: "/divisions", badge: "6 Divisions" },
      { name: "Gallery", href: "/#gallery", badge: null },
      { name: "Capabilities", href: "/#capabilities", badge: "Tech Specs" },
      { name: "How It Works", href: "/#how-it-works", badge: null },
    ],
    auth: [
      { name: "Sign In", href: "/login" },
      { name: "Register", href: "/register" },
      { name: "Customer Portal", href: "/dashboard" },
      { name: "Admin Console", href: "/admin/dashboard" },
    ],
  },

  contact: {
    email: "orders@digitalheroes.co.in",
    supportEmail: "support@digitalheroes.co.in",
    productionEmail: "production@digitalheroes.co.in",
    phone: "+91 80 4123 4567",
    address: {
      studio: "Digital Heroes Printworks & Fab Lab",
      street: "Plot 42, Precision Industrial Estate, Phase 2",
      city: "Bengaluru",
      state: "Karnataka",
      postalCode: "560068",
      country: "India",
    },
    hours: "Mon – Sat: 08:30 – 19:00 IST",
  },

  social: [
    { name: "Instagram", href: "https://instagram.com/digitalheroesprint", handle: "@digitalheroesprint" },
    { name: "LinkedIn", href: "https://linkedin.com/company/digitalheroes", handle: "digital-heroes" },
    { name: "Twitter", href: "https://x.com/digitalheroes", handle: "@digitalheroes" },
    { name: "YouTube", href: "https://youtube.com/@digitalheroesprint", handle: "Digital Heroes Studio" },
  ],

  badges: [
    "300+ DPI Precision Press",
    "Sub-Millimeter Laser Tolerances",
    "Automated Variable Data",
    "Version-Controlled Proofs",
  ],
};
