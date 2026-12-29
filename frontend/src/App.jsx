import { useEffect, useRef, useState } from "react";
import { ContentProvider, submitEnquiry, useContent } from "./siteContent.jsx";
import mechmarkLogo from "../../assets/images/mechmark-logo.png";
import dryerDrawing from "../../assets/images/products/drawings/dryer.webp";
import copraCutterDrawing from "../../assets/images/products/drawings/copra-cutter.webp";
import oilPressDrawing from "../../assets/images/products/drawings/oil-press.webp";
import filterPressDrawing from "../../assets/images/products/drawings/filter-press.webp";
import pulverizerDrawing from "../../assets/images/products/drawings/pulverizer.webp";
import roasterDrawing from "../../assets/images/products/drawings/roaster.webp";
import storageTankDrawing from "../../assets/images/products/drawings/storage-tank.webp";
import CoconutStory from "./story/CoconutStory.jsx";

/* The client's line drawings, by the icon name chosen in the admin. */
const productDrawings = {
  dryer: dryerDrawing,
  copraCutter: copraCutterDrawing,
  oilPress: oilPressDrawing,
  filterPress: filterPressDrawing,
  pulverizer: pulverizerDrawing,
  roaster: roasterDrawing,
  storageTank: storageTankDrawing
};

/* For products without a drawing yet. */
const genericIcon = (
  <svg viewBox="0 0 220 130" role="img" aria-hidden="true">
    <path d="M36 104h148" className="icon-base" />
    <path d="M56 40h108v58H56z" />
    <path d="M72 56h40M72 70h40M72 84h40" className="icon-detail" />
    <circle cx="140" cy="70" r="14" />
    <circle cx="140" cy="70" r="4" className="icon-accent" />
    <path d="M70 98v14M150 98v14" />
  </svg>
);

/* Neutral stand-in for any image that hasn't been supplied yet. */
function MediaPlaceholder({ label = "Image coming soon", className = "" }) {
  return (
    <div className={`media-placeholder ${className}`} role="img" aria-label={label}>
      <svg viewBox="0 0 48 48" aria-hidden="true">
        <rect x="6" y="10" width="36" height="28" rx="2" />
        <circle cx="17" cy="20" r="3.5" />
        <path d="M6 33l11-10 8 7 6-5 11 9" />
      </svg>
      <span>{label}</span>
    </div>
  );
}

/* Shows the uploaded image, or the placeholder when there isn't one yet. */
function Media({ src, alt, label, className = "" }) {
  if (!src) return <MediaPlaceholder className={className} label={label} />;
  return <img className={`media-image ${className}`} src={src} alt={alt} loading="lazy" />;
}

function isExternal(href) {
  return /^https?:\/\//.test(href || "");
}

const navItems = [
  ["#products", "Products"],
  ["#about", "About"],
  ["#catalogues", "Catalogues"],
  ["#services", "Parts & Service"],
  ["#contact", "Contact"]
];

function Header() {
  const { company } = useContent();
  const [menuOpen, setMenuOpen] = useState(false);
  const mainPhone = company.phones[0];

  useEffect(() => {
    if (!menuOpen) return undefined;
    const onKey = (event) => event.key === "Escape" && setMenuOpen(false);
    const onResize = () => window.innerWidth > 900 && setMenuOpen(false);
    document.body.classList.add("menu-open");
    window.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    return () => {
      document.body.classList.remove("menu-open");
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
    };
  }, [menuOpen]);

  const close = () => setMenuOpen(false);

  return (
    <>
      <header className="site-header">
        <a className="brand" href="#top" aria-label="Mechmark home" onClick={close}>
          <img src={mechmarkLogo} alt="Mechmark" />
        </a>
        <nav className="nav-links" aria-label="Primary navigation">
          {navItems.map(([href, label]) => (
            <a href={href} key={href}>
              {label}
            </a>
          ))}
        </nav>
        <div className="header-actions">
          {mainPhone && (
            <a className="header-call" href={`tel:${mainPhone.tel}`}>
              Call {mainPhone.label}
            </a>
          )}
          {company.whatsapp && (
            <a className="header-cta" href={company.whatsapp}>
              WhatsApp
            </a>
          )}
          <button
            type="button"
            className={`menu-toggle${menuOpen ? " is-open" : ""}`}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            onClick={() => setMenuOpen((open) => !open)}
          >
            <span />
            <span />
            <span />
          </button>
        </div>
      </header>

      {/* Outside <header>: its backdrop-filter would otherwise trap this fixed panel. */}
      <nav
        id="mobile-menu"
        className={`mobile-menu${menuOpen ? " is-open" : ""}`}
        aria-label="Mobile navigation"
        aria-hidden={!menuOpen}
      >
        {navItems.map(([href, label]) => (
          <a href={href} key={href} onClick={close} tabIndex={menuOpen ? 0 : -1}>
            {label}
          </a>
        ))}
        <div className="mobile-menu-contact">
          {company.phones.map((phone) => (
            <a href={`tel:${phone.tel}`} key={phone.tel} tabIndex={menuOpen ? 0 : -1}>
              Call {phone.label}
            </a>
          ))}
        </div>
      </nav>
    </>
  );
}

function HomeIcon() {
  return (
    <svg viewBox="0 0 24 24" role="img" aria-label="Home">
      <path d="M3 11.5 12 4l9 7.5" />
      <path d="M5.5 10.5V20h13v-9.5" />
      <path d="M10 20v-5h4v5" />
    </svg>
  );
}

function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

function HeroStage({ hero }) {
  if (hero.animation) {
    const reduced = prefersReducedMotion();
    return (
      <div className="hero-stage hero-stage-media">
        <video
          src={hero.animation}
          poster={hero.image || undefined}
          autoPlay={!reduced}
          controls={reduced}
          muted
          playsInline
          preload="auto"
          aria-label="Mechmark opening animation"
        />
      </div>
    );
  }
  return (
    <div className="hero-stage hero-stage-media">
      <img src={hero.image} alt="Mechmark machinery" />
    </div>
  );
}

function OpeningHero() {
  const { hero } = useContent();
  const uploaded = hero.animation || hero.image;
  return (
    <div id="top">
      {/* An animation or picture uploaded in the admin replaces the coconut story. */}
      {!uploaded && <CoconutStory />}
      <section className="hero-section" id="intro">
        {uploaded && <HeroStage hero={hero} />}
        <div className="hero-intro">
          <h1>{hero.title}</h1>
          {hero.text && <p>{hero.text}</p>}
          {hero.quickLinks?.length > 0 && (
            <div className="hero-actions">
              {hero.quickLinks.map((link) => (
                <a className="btn btn-primary" href={link.href} key={link.label}>
                  {link.label}
                </a>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

function FeaturedStory() {
  const { featured } = useContent();
  if (!featured) return null;
  const external = isExternal(featured.href);
  return (
    <section className="section split-feature">
      <Media className="feature-media" src={featured.image} alt={featured.title} label="Article image coming soon" />
      <div className="split-feature-copy">
        <p className="eyebrow">{featured.eyebrow}</p>
        <h2>{featured.title}</h2>
        <p>{featured.text}</p>
        <a
          className="btn btn-primary"
          href={featured.href}
          {...(external ? { target: "_blank", rel: "noreferrer" } : {})}
        >
          {featured.cta}
        </a>
      </div>
    </section>
  );
}

/* Drawings are stencils filled with the text colour, so they follow the hover colour. */
function ProductIcon({ icon }) {
  const drawing = productDrawings[icon];
  if (!drawing) return genericIcon;
  const mask = `url("${drawing}")`;
  return <span className="product-drawing" style={{ maskImage: mask, WebkitMaskImage: mask }} aria-hidden="true" />;
}

function ProductGrid() {
  const { productFamilies } = useContent();
  return (
    <section className="section" id="products">
      <h2 className="section-title">Select your product</h2>
      <div className="product-icon-grid">
        {productFamilies.map((product) => (
          <a className="product-icon-card" href={`#${product.slug}`} key={product.slug}>
            <ProductIcon icon={product.icon} />
            <span className="product-icon-name">{product.title}</span>
          </a>
        ))}
      </div>
    </section>
  );
}

function ProductDetail({ product }) {
  const features = product.features?.length ? product.features.slice(0, 4) : ["Specifications coming soon"];
  return (
    <section className="product-detail-page">
      <nav className="product-breadcrumb" aria-label="Breadcrumb">
        <a href="#top" aria-label="Home">
          <HomeIcon />
        </a>
        <span>/</span>
        <a href="#products">Products</a>
        <span>/</span>
        <strong>{product.title}</strong>
      </nav>

      <div className="product-detail-hero">
        <div className="product-detail-copy">
          {product.code && <p className="eyebrow">{product.code}</p>}
          <h1>{product.title}</h1>
          {product.detail || product.summary ? (
            <>
              {product.detail && <p>{product.detail}</p>}
              {product.summary && <p>{product.summary}</p>}
            </>
          ) : (
            <p className="muted-note">Product details coming soon.</p>
          )}
        </div>
        <div className="product-detail-image">
          {product.image ? (
            <img src={product.image} alt={product.title} />
          ) : (
            <MediaPlaceholder label="Product image coming soon" />
          )}
        </div>
      </div>

      <div className="product-detail-specs" aria-label={`${product.title} highlights`}>
        {features.map((feature) => (
          <span key={feature}>{feature}</span>
        ))}
        <div className="product-detail-actions">
          <a className="btn btn-primary" href="#contact">Enquire now</a>
          <a className="btn btn-secondary" href="#products">View all products</a>
        </div>
      </div>

      {product.models?.length > 0 && (
        <div className="model-section">
          <h2 className="section-title">Available models</h2>
          <div className="model-grid">
            {product.models.map((model) => (
              <article className="model-card" key={model.slug}>
                <Media className="model-media" src={model.image} alt={model.modelCode || model.name} />
                <div className="model-body">
                  {model.modelCode && <p className="eyebrow">{model.modelCode}</p>}
                  <h3>{model.name}</h3>
                  {model.summary && <p>{model.summary}</p>}
                  {model.specs?.length > 0 && (
                    <ul>
                      {model.specs.map((spec) => (
                        <li key={spec}>{spec}</li>
                      ))}
                    </ul>
                  )}
                </div>
              </article>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

/* [words](#section) and [words](https://...) become links; anything else stays plain text. */
function InlineText({ text }) {
  return text.split(/(\[[^\]]+\]\((?:#|https?:\/\/)[^)\s]*\))/).map((part, index) => {
    const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (!link) return part;
    return (
      <a href={link[2]} key={index} {...(isExternal(link[2]) ? { target: "_blank", rel: "noreferrer" } : {})}>
        {link[1]}
      </a>
    );
  });
}

function ListItem({ text }) {
  const label = text.match(/^([^:[\]]{2,40}): (.+)$/);
  if (!label) return <InlineText text={text} />;
  return (
    <>
      <strong>{label[1]}:</strong> <InlineText text={label[2]} />
    </>
  );
}

/* Article text as typed in the admin: "## " heading, "- " bullet, blank line between paragraphs. */
function ArticleBody({ text }) {
  const blocks = [];
  let open = null; // paragraph or list still being filled
  for (const raw of (text || "").split(/\r?\n/)) {
    const line = raw.trim();
    const type = !line ? null : line.startsWith("## ") ? "h" : /^[-•] /.test(line) ? "ul" : "p";
    if (!type) {
      if (open?.type !== "ul") open = null; // blank lines between bullets keep one list
    } else if (type === "h") {
      blocks.push({ type, lines: [line.slice(3)] });
      open = null;
    } else {
      if (open?.type !== type) blocks.push((open = { type, lines: [] }));
      open.lines.push(type === "ul" ? line.slice(2) : line);
    }
  }
  return blocks.map(({ type, lines }, index) => {
    if (type === "h") return <h2 key={index}>{lines[0]}</h2>;
    if (type === "p") return <p key={index}><InlineText text={lines.join(" ")} /></p>;
    return (
      <ul key={index}>
        {lines.map((item) => (
          <li key={item}><ListItem text={item} /></li>
        ))}
      </ul>
    );
  });
}

function ArticlePage({ post }) {
  return (
    <article className="product-detail-page article-page">
      <nav className="product-breadcrumb" aria-label="Breadcrumb">
        <a href="#top" aria-label="Home">
          <HomeIcon />
        </a>
        <span>/</span>
        <strong>Blog</strong>
      </nav>

      <div className="product-detail-hero">
        <div className="product-detail-copy">
          <p className="eyebrow">From the Mechmark blog</p>
          <h1>{post.title}</h1>
          {post.text && <p>{post.text}</p>}
        </div>
        <div className="product-detail-image">
          {post.image ? (
            <img src={post.image} alt={post.title} />
          ) : (
            <MediaPlaceholder label="Article image coming soon" />
          )}
        </div>
      </div>

      <div className="article-body">
        <ArticleBody text={post.body} />
        <div className="article-actions">
          <a className="btn btn-primary" href="#contact">Enquire now</a>
          <a className="btn btn-secondary" href="#products">View all products</a>
        </div>
      </div>
    </article>
  );
}

function AboutBlock() {
  const { about } = useContent();
  return (
    <section className="section split-feature split-feature-reverse" id="about">
      <div className="split-feature-copy">
        <p className="eyebrow">{about.eyebrow}</p>
        <h2>{about.title}</h2>
        {about.paragraphs.map((text) => (
          <p key={text.slice(0, 32)}>{text}</p>
        ))}
        <a className="btn btn-primary" href={about.cta.href}>
          {about.cta.label}
        </a>
      </div>
      <Media className="feature-media" src={about.image} alt="Mechmark factory" label="Factory image coming soon" />
    </section>
  );
}

function StatsStrip() {
  const { stats } = useContent();
  if (!stats.length) return null;
  return (
    <section className="stats-strip" aria-label="Mechmark in numbers">
      {stats.map(([value, label]) => (
        <div className="stat" key={label}>
          <strong>{value}</strong>
          <span>{label}</span>
        </div>
      ))}
    </section>
  );
}

function initials(name) {
  return name
    .replace(/\./g, "")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

function TeamSection() {
  const { teamMembers } = useContent();
  if (!teamMembers.length) return null;
  return (
    <section className="section" id="team">
      <h2 className="section-title">Meet the Mechmark team</h2>
      <div className="team-grid">
        {teamMembers.map((member) => (
          <article className="team-card" key={member.name}>
            <div className="team-avatar">
              {member.image ? <img src={member.image} alt={member.name} /> : <span>{initials(member.name)}</span>}
            </div>
            <h3>{member.name}</h3>
            <p>{member.role}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

function Catalogues() {
  const { brochures, catalogueImage } = useContent();
  return (
    <section className={`section split-feature${catalogueImage ? "" : " split-feature-solo"}`} id="catalogues">
      <div className="split-feature-copy">
        <p className="eyebrow">Product catalogues</p>
        <h2>Download our brochures</h2>
        <p>Full specifications, capacities and model details for each Mechmark machine range.</p>
        <div className="brochure-list">
          {brochures.map(([label, href]) => (
            <a href={href} key={label} target="_blank" rel="noreferrer">
              <span>{label}</span>
              <strong>PDF ↓</strong>
            </a>
          ))}
        </div>
      </div>
      {/* Hidden until an image is uploaded for it in the admin. */}
      {catalogueImage && <Media className="feature-media" src={catalogueImage} alt="Mechmark machinery" />}
    </section>
  );
}

function Services() {
  const { services } = useContent();
  const trackRef = useRef(null);
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(false);

  const updateEdges = () => {
    const el = trackRef.current;
    if (!el) return;
    setAtStart(el.scrollLeft <= 4);
    setAtEnd(el.scrollLeft + el.clientWidth >= el.scrollWidth - 4);
  };

  useEffect(() => {
    updateEdges();
    window.addEventListener("resize", updateEdges);
    return () => window.removeEventListener("resize", updateEdges);
  }, [services.length]);

  const step = (direction) => {
    const el = trackRef.current;
    if (!el) return;
    const card = el.querySelector(".service-card");
    const amount = card ? card.getBoundingClientRect().width + 24 : el.clientWidth;
    el.scrollBy({ left: direction * amount, behavior: "smooth" });
  };

  return (
    <section className="section" id="services">
      <h2 className="section-title">Services &amp; Support</h2>
      <div className="service-track" ref={trackRef} onScroll={updateEdges}>
        {services.map((service) => (
          <article className="service-card" key={service.title}>
            <Media className="service-media" src={service.image} alt={service.title} />
            <h3>{service.title}</h3>
            <p>{service.text}</p>
            <a className="btn btn-primary btn-small" href={service.href}>
              {service.cta}
            </a>
          </article>
        ))}
      </div>
      {!(atStart && atEnd) && (
        <div className="carousel-controls">
          <button type="button" onClick={() => step(-1)} disabled={atStart}>
            ← Previous
          </button>
          <button type="button" onClick={() => step(1)} disabled={atEnd}>
            Next →
          </button>
        </div>
      )}
    </section>
  );
}

const EMPTY_FORM = { name: "", phone: "", email: "", productInterest: "", message: "", website: "" };

function Contact() {
  const { company, productFamilies } = useContent();
  const [form, setForm] = useState(EMPTY_FORM);
  const [status, setStatus] = useState({ state: "idle", message: "", fields: [] });

  const update = (event) => setForm((current) => ({ ...current, [event.target.name]: event.target.value }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    const missing = ["name", "phone"].filter((field) => !form[field].trim());
    if (missing.length) {
      setStatus({ state: "error", message: "Please fill in your name and phone number.", fields: missing });
      return;
    }
    setStatus({ state: "sending", message: "", fields: [] });
    try {
      await submitEnquiry(form);
      setForm(EMPTY_FORM);
      setStatus({ state: "sent", message: "Thank you! Our team will contact you shortly.", fields: [] });
    } catch (error) {
      setStatus({ state: "error", message: error.message, fields: error.fields || [] });
    }
  };

  const invalid = (field) => status.fields.includes(field);
  const mainPhone = company.phones[0];

  return (
    <section className="contact-section" id="contact">
      <div>
        <p className="eyebrow">Contact</p>
        <h2>Get in touch with Mechmark</h2>
        <p>
          For enquiries, partnerships or support, reach out to us. We are here to help with all your food
          processing machinery needs.
        </p>
        {company.address && <p>{company.address}</p>}
        <p className="contact-lines">
          {company.phones.map((phone) => (
            <a href={`tel:${phone.tel}`} key={phone.tel}>
              {phone.label}
              {phone.note ? ` (${phone.note})` : ""}
            </a>
          ))}
          {company.email && <a href={`mailto:${company.email}`}>{company.email}</a>}
        </p>
      </div>
      <form className="enquiry-form" onSubmit={handleSubmit} noValidate>
        <input name="name" placeholder="Name *" value={form.name} onChange={update} aria-invalid={invalid("name")} autoComplete="name" />
        <input name="phone" placeholder="Phone *" value={form.phone} onChange={update} aria-invalid={invalid("phone")} type="tel" autoComplete="tel" />
        <input name="email" placeholder="Email" value={form.email} onChange={update} type="email" autoComplete="email" />
        <select name="productInterest" value={form.productInterest} onChange={update}>
          <option value="">Product interest</option>
          {productFamilies.map((product) => (
            <option key={product.slug}>{product.title}</option>
          ))}
        </select>
        <textarea name="message" placeholder="Requirement" rows="4" value={form.message} onChange={update} />
        {/* Honeypot: hidden from people, bots fill it in. */}
        <input className="hp-field" name="website" value={form.website} onChange={update} tabIndex={-1} autoComplete="off" aria-hidden="true" />
        <button type="submit" disabled={status.state === "sending"}>
          {status.state === "sending" ? "Sending..." : "Submit enquiry"}
        </button>
        {status.message && (
          <p className={`form-status form-status-${status.state}`} role="status">
            {status.message}
            {status.state === "error" && mainPhone && (
              <>
                {" "}
                You can also call <a href={`tel:${mainPhone.tel}`}>{mainPhone.label}</a>
                {company.whatsapp && (
                  <>
                    {" "}or <a href={company.whatsapp}>WhatsApp us</a>
                  </>
                )}
                .
              </>
            )}
          </p>
        )}
      </form>
    </section>
  );
}

function Footer() {
  const { company, productFamilies, brochures } = useContent();
  const social = [
    ["Facebook", company.social?.facebook],
    ["Instagram", company.social?.instagram],
    ["YouTube", company.social?.youtube]
  ].filter(([, url]) => url);
  const mainPhone = company.phones[0];

  return (
    <footer className="site-footer">
      <div className="footer-columns">
        <div>
          <h4>Products</h4>
          {productFamilies.map((product) => (
            <a href={`#${product.slug}`} key={product.slug}>
              {product.title}
            </a>
          ))}
        </div>
        <div>
          <h4>Parts &amp; Service</h4>
          <a href="#services">Installation &amp; support</a>
          <a href="#services">Genuine spare parts</a>
          <a href="#services">Pan-India service</a>
        </div>
        <div>
          <h4>Catalogues</h4>
          {brochures.map(([label, href]) => (
            <a href={href} key={label} target="_blank" rel="noreferrer">
              {label}
            </a>
          ))}
        </div>
        <div>
          <h4>Company</h4>
          <a href="#about">About us</a>
          <a href="#team">Our team</a>
          <a href="#contact">Contact us</a>
          {company.whatsapp && <a href={company.whatsapp}>WhatsApp</a>}
        </div>
        <div className="footer-contact">
          <h4>Contact</h4>
          {company.address && <p>{company.address}</p>}
          {company.phones.map((phone) => (
            <a href={`tel:${phone.tel}`} key={phone.tel}>
              {phone.label}
            </a>
          ))}
          {company.email && <a href={`mailto:${company.email}`}>{company.email}</a>}
        </div>
      </div>
      <div className="footer-social">
        {social.map(([label, url]) => (
          <a href={url} key={label} target="_blank" rel="noreferrer">
            {label}
          </a>
        ))}
        {mainPhone && <strong>Call us: {mainPhone.label}</strong>}
      </div>
      <div className="footer-bottom">
        <a className="brand brand-small" href="#top" aria-label="Mechmark home">
          <img src={mechmarkLogo} alt="Mechmark" />
        </a>
        <span>
          © {new Date().getFullYear()} {company.name}. All rights reserved.
        </span>
      </div>
    </footer>
  );
}

/* The page named in the address: #<product slug> or #blog/<article slug>. Anything else is the homepage. */
function useHashPage(productFamilies, posts) {
  const read = () => {
    const hash = window.location.hash.replace("#", "");
    const product = productFamilies.find((item) => item.slug === hash);
    if (product) return { key: hash, product };
    const post = posts.find((item) => `blog/${item.slug}` === hash);
    return post ? { key: hash, post } : null;
  };
  const [selected, setSelected] = useState(read);

  useEffect(() => {
    setSelected(read()); // content may arrive from the API after first render
    const handleHashChange = () => setSelected(read());
    window.addEventListener("hashchange", handleHashChange);
    return () => window.removeEventListener("hashchange", handleHashChange);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productFamilies, posts]);

  return selected;
}

/* The opening story is much shorter once seen, so the browser's own Back position would be wrong.
   When a link leaves the homepage, note where the page was, measured from the end of the story. */
function useHomePlace() {
  useEffect(() => {
    const onClick = (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey) return;
      const link = event.target.closest?.('a[href^="#"]');
      const intro = document.getElementById("intro");
      if (!link || !intro || document.getElementById(link.getAttribute("href").slice(1))) return;
      window.history.scrollRestoration = "manual";
      window.history.replaceState({ introTop: intro.getBoundingClientRect().top }, "");
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);
}

/* Back on the homepage with the Back button: returns true if it went to the noted place. */
function returnToHomePlace() {
  const introTop = window.history.state?.introTop;
  const intro = document.getElementById("intro");
  if (typeof introTop !== "number" || !intro) return false;
  const inStory = introTop > window.innerHeight * 0.6;
  const top = inStory ? 0 : window.scrollY + intro.getBoundingClientRect().top - introTop;
  window.scrollTo({ top, behavior: "instant" });
  window.history.replaceState(null, "");
  window.history.scrollRestoration = "auto";
  return true;
}

function Site() {
  const { productFamilies, posts } = useContent();
  const page = useHashPage(productFamilies, posts);
  const pageKey = page?.key;
  useHomePlace();

  useEffect(() => {
    if (pageKey) {
      window.scrollTo({ top: 0, behavior: "auto" });
    } else if (!returnToHomePlace()) {
      // Returning from a product or article page to a homepage anchor: scroll to that section.
      const id = window.location.hash.replace("#", "");
      const target = id && document.getElementById(id);
      if (target) target.scrollIntoView();
    }
  }, [pageKey]);

  return (
    <>
      <Header />
      <main>
        {page?.product ? (
          <ProductDetail product={page.product} />
        ) : page?.post ? (
          <ArticlePage post={page.post} />
        ) : (
          <>
            <OpeningHero />
            <FeaturedStory />
            <ProductGrid />
            <AboutBlock />
            <StatsStrip />
            <Services />
            <Catalogues />
            <TeamSection />
            <Contact />
          </>
        )}
      </main>
      <Footer />
    </>
  );
}

export default function App() {
  return (
    <ContentProvider>
      <Site />
    </ContentProvider>
  );
}
