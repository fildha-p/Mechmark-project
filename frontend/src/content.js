// Fallback content for the Mechmark homepage.
// The live site loads the same shape from the Django API (/api/site/), which the client edits in /admin/.
// This file is only used if the API can't be reached, so the site never shows a blank page.
// Fields set to null render a "coming soon" placeholder.

import multiPurposePdf from "../../assets/brochures/Multi Purpose Dehydrate Systems.pdf";
import firewoodPdf from "../../assets/brochures/firewood tray type copra Dryer.pdf";
import electricPdf from "../../assets/brochures/Electric Drayer BXD.pdf";
import oilPdf from "../../assets/brochures/Mini Commercial Oil Processing Unit.pdf";

// Client product photos exist in assets/images/products/ but are not final.
// Re-enable by importing them and setting `image` below, or upload via admin later.

export const company = {
  name: "Mechmark Industries",
  tagline: "Precision in Machinery, Excellence in Quality",
  address: "8/620A, Nagalikavu, Puthoor (PO), Omassery, Kozhikode (Dist), Kerala, India - 673582",
  phones: [
    { label: "+91 9496 801 821", tel: "+919496801821", note: "Main" },
    { label: "+91 9496 801 499", tel: "+919496801499" },
    { label: "+91 6235 116 306", tel: "+916235116306" }
  ],
  whatsapp: "https://wa.me/919496801821",
  email: "mechmarks3@gmail.com",
  social: {
    facebook: "https://www.facebook.com/mechmarkpoultry",
    instagram: "https://www.instagram.com/mechmark_industries"
  }
};

export const hero = {
  title: "Food Processing Machinery, Built in Kerala",
  text: "Dryers, oil processing units and coconut cutting machines - manufactured in our own factory and supported across India.",
  animation: null, // uploaded via admin -> Site settings -> Opening animation
  image: null,
  quickLinks: [
    { label: "Dryers", href: "#dryers" },
    { label: "Oil Press", href: "#mco3-oil-press" },
    { label: "Copra Cutter", href: "#copra-cutter" }
  ]
};

export const featured = {
  eyebrow: "From the Mechmark blog",
  title: "Coconut Oil Production: Start a Profitable Business with a Small Budget",
  text: "Coconut oil is a versatile, high-demand product used in cooking, cosmetics and wellness. Here is how a compact Mechmark oil processing setup can get a small unit running.",
  image: null,
  href: "#blog/coconut-oil-production-small-budget",
  cta: "Read more"
};

/* Article pages (#blog/<slug>). Body: blank line = new paragraph, "## " = heading, "- " = bullet. */
export const posts = [
  {
    title: featured.title,
    slug: "coconut-oil-production-small-budget",
    text: featured.text,
    image: null,
    body: `Coconut oil is used every day in cooking, skincare and haircare, so it is in steady demand. With the right equipment and approach, a coconut oil business can start small and still be profitable. This guide shows how to begin on a small budget, with the Mechmark Mini Commercial Oil Mill as the key tool.

## Why coconut oil?

Coconut oil has grown in popularity because it is so versatile. It is rich in medium-chain fatty acids, and it is also a natural moisturiser, which is why it is used in skincare and haircare products as well as in the kitchen. One product can serve several markets.

## Starting on a small budget

Starting a coconut oil business does not have to be expensive. Start small and scale up as your business grows:

- Business plan: Write down your goals, target market and budget. This keeps you focused and helps you make informed decisions from the start.
- Equipment: Invest in the essentials first. The [Mechmark Mini Commercial Oil Mill](#mco3-oil-press) is a compact, efficient machine designed for small-scale oil extraction.
- Clean production: Our machines have heaters for optimal oil extraction, and are designed to keep the oil mill hygienic and clean.
- Marketing: Keep costs low with social media, word of mouth and partnerships with local businesses to reach your target market.

## Why the Mechmark Mini Commercial Oil Mill?

- Compact design: It fits into small spaces, which makes it ideal for small-scale production.
- Easy to use: Simple controls make it easy to operate, even for beginners.
- Hygienic and clean: It is designed to keep the oil mill clean, for high-quality oil.
- Cost-effective: A practical choice for entrepreneurs starting on a small budget.

## Invest in quality, invest in success

With the right machine, a clear plan and hard work, you can build a thriving business that offers high-quality coconut oil to your customers. [Talk to our team](#contact) and we will help you choose the right setup.`
  }
];

export const productFamilies = [
  {
    title: "Dryers",
    code: "ELDR / DYR Series",
    icon: "dryer",
    slug: "dryers",
    image: null,
    models: [],
    summary:
      "Electric, trayless and firewood tray-type dryers for copra, spices, fruits and other food products.",
    detail:
      "Quick, hygienic drying with automatic control of temperature, time and moisture exhaust on electric models, and cost-effective firewood operation on tray-type copra dryers.",
    features: [
      "Electric: ELDR-3 / 4 / 5 (3-5 trays)",
      "Trayless BXD-900 / BXD-1500",
      "Firewood: 250-500 coconuts per batch",
      "Auto temperature & moisture control"
    ]
  },
  {
    title: "Copra Cutter",
    code: "CTR Series",
    icon: "copraCutter",
    slug: "copra-cutter",
    image: null,
    models: [],
    summary: "Heavy-duty coconut/copra cutting machine with hopper, belt drive, and rigid frame.",
    detail:
      "A sturdy copra cutting machine designed for coconut processing units that need consistent cutting, easy loading, and dependable daily operation.",
    features: ["Wide feed hopper", "Rigid painted frame", "Belt driven cutting assembly", "Electric motor setup"]
  },
  {
    title: "MCO3 Oil Press",
    code: "MCO Series",
    icon: "oilPress",
    slug: "mco3-oil-press",
    image: null,
    models: [],
    summary: "Compact stainless oil processing unit with feed hopper, press chamber, and control panel.",
    detail:
      "A compact stainless oil processing unit built for controlled pressing, clean product flow, and straightforward operation in small commercial spaces.",
    features: ["Stainless body", "Feed hopper", "Integrated controls", "Compact production footprint"]
  },
  {
    title: "Filter Press 10-10",
    code: "Filter Series",
    icon: "filterPress",
    slug: "filter-press-10-10",
    image: null,
    models: [],
    summary: "Manual filter press with plate stack, hand wheel, stainless tray, and collection tank.",
    detail:
      "A manual filter press for oil filtration workflows, with a clear plate stack layout, collection tray, hand wheel, and stainless collection tank.",
    features: ["10-10 plate stack", "Manual hand wheel", "Stainless collection tray", "Separate collection tank"]
  }
  // Storage Tank is hidden for now at the client's request.
];

export const about = {
  eyebrow: "About Mechmark",
  title: "Precision in Machinery, Excellence in Quality",
  paragraphs: [
    "Mechmark Industries, established in 2010, manufactures food processing machinery from its own factory at Puthoor, Kozhikode - about 30 km from Calicut city.",
    "Our dryers, oil processing units and coconut cutting machines help food producers work faster and more hygienically while preserving the nutritional value of what they make. We provide genuine service across India and partially worldwide."
  ],
  image: null,
  cta: { label: "Talk to our team", href: "#contact" }
};

// TODO: confirm figures with client before go-live (taken from current mechmark.in).
export const stats = [
  ["12", "States served"],
  ["1250+", "Happy clients"],
  ["4600+", "Machines sold"],
  ["10", "Awards"]
];

export const brochures = [
  ["Multi Purpose Dehydrate Systems", multiPurposePdf],
  ["Firewood Tray Type Copra Dryer", firewoodPdf],
  ["Electric Dryer BXD", electricPdf],
  ["Mini Commercial Oil Processing Unit", oilPdf]
];

export const services = [
  {
    title: "Machine selection guidance",
    text: "Not sure which dryer or oil unit fits your output? Our team helps you choose the right capacity for your business.",
    image: null,
    href: "#contact",
    cta: "Ask an expert"
  },
  {
    title: "Installation & operator support",
    text: "We install your machine on site and train your operators so production starts smoothly from day one.",
    image: null,
    href: "#contact",
    cta: "Learn more"
  },
  {
    title: "Genuine spare parts",
    text: "Original Mechmark parts for a longer and stronger machine life, supplied directly from our factory.",
    image: null,
    href: "#contact",
    cta: "Request parts"
  },
  {
    title: "Pan-India service",
    text: "Service support across India and partially worldwide, so your production keeps running with minimal downtime.",
    image: null,
    href: "#contact",
    cta: "Book service"
  }
];

// TODO: confirm Anshad Mohd's current role (old site says "Service Advisor").
export const teamMembers = [
  { name: "Mohd. Irshad", role: "CEO & Founder", image: null },
  { name: "Ansar Ibnu Ali", role: "General Manager", image: null },
  { name: "Anshad Mohd", role: "Operations", image: null },
  { name: "Shreyas KS", role: "Marketing Manager", image: null }
];

export const catalogueImage = null;

export const fallbackContent = {
  company,
  hero,
  featured,
  posts,
  productFamilies,
  about,
  stats,
  brochures,
  catalogueImage,
  services,
  teamMembers
};
