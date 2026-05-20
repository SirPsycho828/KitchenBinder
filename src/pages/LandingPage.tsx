import { Link, Navigate } from "react-router"
import { useAuth } from "@/hooks/useAuth"
import {
  ClipboardCheck,
  ShieldCheck,
  Clock,
  MapPin,
  ChevronRight,
  ArrowRight,
  Menu,
  X,
} from "lucide-react"
import { motion, useInView } from "framer-motion"
import { useRef, useState, useEffect } from "react"

function useScrolled(threshold = 40) {
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > threshold)
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [threshold])
  return scrolled
}

function NavBar() {
  const scrolled = useScrolled()
  const [mobileOpen, setMobileOpen] = useState(false)

  return (
    <nav
      className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${
        scrolled
          ? "bg-background/95 backdrop-blur-sm border-b border-border shadow-sm"
          : "bg-transparent"
      }`}
    >
      <div className="max-w-6xl mx-auto flex items-center justify-between px-5 h-16">
        <span className="font-heading text-xl font-semibold text-foreground tracking-tight">
          KitchenBinder
        </span>

        {/* Desktop nav */}
        <div className="hidden md:flex items-center gap-6">
          <a
            href="#features"
            className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
          >
            Features
          </a>
          <a
            href="#how-it-works"
            className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
          >
            How It Works
          </a>
          <Link
            to="/login"
            className="text-sm font-medium text-foreground hover:text-primary transition-colors"
          >
            Log In
          </Link>
          <Link
            to="/login"
            className="bg-primary text-primary-foreground text-sm font-semibold px-5 py-2.5 rounded-[6px] hover:brightness-110 transition-all"
          >
            Get Started
          </Link>
        </div>

        {/* Mobile hamburger */}
        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className="md:hidden p-2 text-foreground"
          aria-label="Toggle menu"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile dropdown */}
      {mobileOpen && (
        <div className="md:hidden bg-background/98 backdrop-blur-sm border-b border-border px-5 pb-5 pt-2 flex flex-col gap-3">
          <a
            href="#features"
            onClick={() => setMobileOpen(false)}
            className="text-sm font-medium text-muted-foreground py-2"
          >
            Features
          </a>
          <a
            href="#how-it-works"
            onClick={() => setMobileOpen(false)}
            className="text-sm font-medium text-muted-foreground py-2"
          >
            How It Works
          </a>
          <Link to="/login" className="text-sm font-medium text-foreground py-2">
            Log In
          </Link>
          <Link
            to="/login"
            className="bg-primary text-primary-foreground text-sm font-semibold px-5 py-3 rounded-[6px] text-center"
          >
            Get Started
          </Link>
        </div>
      )}
    </nav>
  )
}

function HeroSection() {
  return (
    <section className="relative pt-16 overflow-hidden">
      {/* Background image */}
      <div className="absolute inset-0">
        <img
          src="/images/hero-kitchen.jpg"
          alt=""
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-background/80 via-background/60 to-background" />
      </div>

      <div className="relative max-w-6xl mx-auto px-5 py-24 md:py-36">
        <div className="max-w-2xl">
          <motion.h1
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="font-heading text-4xl md:text-5xl lg:text-6xl text-foreground leading-[1.1] font-semibold"
          >
            The compliance binder your kitchen
            <span className="text-primary italic"> actually deserves</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.12 }}
            className="mt-6 text-lg md:text-xl text-muted-foreground max-w-lg leading-relaxed"
          >
            Track shifts, credentials, and inspections with something
            that feels as good as it works. Mobile-first, offline-ready,
            inspector-approved.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.24 }}
            className="mt-10 flex flex-col sm:flex-row items-start gap-4"
          >
            <Link
              to="/login"
              className="w-full sm:w-auto bg-primary text-primary-foreground font-semibold text-base px-7 py-3.5 rounded-[6px] hover:brightness-110 transition-all inline-flex items-center justify-center gap-2"
            >
              Start Free <ChevronRight className="w-4 h-4" />
            </Link>
            <a
              href="#how-it-works"
              className="w-full sm:w-auto border border-border text-foreground font-medium text-base px-7 py-3.5 rounded-[6px] hover:bg-secondary transition-all inline-flex items-center justify-center"
            >
              See How It Works
            </a>
          </motion.div>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.4 }}
            className="mt-5 text-sm text-muted-foreground"
          >
            Free to start. No credit card required.
          </motion.p>
        </div>
      </div>
    </section>
  )
}

const features = [
  {
    icon: ClipboardCheck,
    title: "Shift checklists that actually make sense",
    description:
      "Customizable templates that freeze into each shift. Opening temps, closing procedures, mid-service checks — structured exactly how your kitchen runs. Capture photos, log temps, note overrides.",
    image: "/images/feature-chef.jpg",
    imageAlt: "Chef working at a commercial kitchen stove",
    tags: ["Template-based", "Photo capture", "Override logging"],
  },
  {
    icon: ShieldCheck,
    title: "Credentials tracked, not forgotten",
    description:
      "Food handler permits, ServSafe certs, business licenses — all in one place with SMS alerts before they expire. Never get caught short by an inspector again.",
    image: "/images/feature-prep.jpg",
    imageAlt: "Kitchen prep station with organized ingredients",
    tags: ["SMS alerts", "Expiration tracking", "Per-staff"],
  },
  {
    icon: Clock,
    title: "Every shift, documented beautifully",
    description:
      "Timestamped records with photos, temperatures, and completion data accumulate into an inspector-ready binder. Export as a professional PDF with one tap.",
    image: "/images/feature-pass.jpg",
    imageAlt: "Food warming lamp illuminating a plated dish at the pass",
    tags: ["PDF export", "Photo evidence", "Full history"],
  },
]

function FeaturesSection() {
  const ref = useRef(null)
  const isInView = useInView(ref, { once: true, margin: "-80px" })

  return (
    <section id="features" ref={ref} className="max-w-6xl mx-auto px-5 py-20 md:py-28">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={isInView ? { opacity: 1, y: 0 } : {}}
        transition={{ duration: 0.4 }}
        className="text-center mb-16"
      >
        <h2 className="font-heading text-3xl md:text-4xl text-foreground font-semibold">
          Everything in the binder
        </h2>
        <p className="mt-3 text-muted-foreground text-lg max-w-xl mx-auto">
          From daily checklists to annual credentials — one workspace for every compliance need.
        </p>
      </motion.div>

      <div className="space-y-16 md:space-y-24">
        {features.map((feature, i) => {
          const reversed = i % 2 !== 0
          return (
            <motion.div
              key={feature.title}
              initial={{ opacity: 0, y: 20 }}
              animate={isInView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.45, delay: 0.1 * (i + 1) }}
              className={`flex flex-col ${
                reversed ? "md:flex-row-reverse" : "md:flex-row"
              } gap-8 md:gap-12 items-center`}
            >
              {/* Image */}
              <div className="w-full md:w-1/2 rounded-[8px] overflow-hidden shadow-md">
                <img
                  src={feature.image}
                  alt={feature.imageAlt}
                  className="w-full h-56 md:h-72 object-cover"
                  loading="lazy"
                />
              </div>

              {/* Text */}
              <div className="w-full md:w-1/2">
                <div className="w-10 h-10 rounded-[6px] bg-primary/10 flex items-center justify-center mb-4">
                  <feature.icon className="w-5 h-5 text-primary" />
                </div>
                <h3 className="font-heading text-2xl md:text-[1.625rem] text-foreground font-semibold leading-snug">
                  {feature.title}
                </h3>
                <p className="mt-3 text-muted-foreground leading-relaxed">
                  {feature.description}
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {feature.tags.map((tag) => (
                    <span
                      key={tag}
                      className="text-xs font-medium text-accent bg-accent/10 px-2.5 py-1 rounded-[3px]"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            </motion.div>
          )
        })}
      </div>

      {/* Multi-location callout */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={isInView ? { opacity: 1, y: 0 } : {}}
        transition={{ duration: 0.4, delay: 0.5 }}
        className="mt-16 md:mt-24 bg-card border border-border rounded-[8px] p-8 md:p-10 shadow-sm"
      >
        <div className="flex items-start gap-5">
          <div className="w-11 h-11 rounded-[6px] bg-accent/10 flex items-center justify-center shrink-0">
            <MapPin className="w-5 h-5 text-accent" />
          </div>
          <div>
            <h3 className="font-heading text-xl md:text-2xl text-foreground font-semibold">
              Multi-location, one account
            </h3>
            <p className="mt-2 text-muted-foreground leading-relaxed">
              Running a food truck fleet or multiple kitchens? Manage them all from
              one account. Staff, templates, and credentials per location — with a
              cross-location dashboard to see everything at a glance.
            </p>
          </div>
        </div>
      </motion.div>
    </section>
  )
}

function HowItWorksSection() {
  const ref = useRef(null)
  const isInView = useInView(ref, { once: true, margin: "-80px" })

  const steps = [
    {
      num: "01",
      title: "Sign up in seconds",
      desc: "Phone, email, or Google — 30 seconds and you're in. No credit card, no commitment.",
    },
    {
      num: "02",
      title: "Set up your kitchen",
      desc: "Name your location, pick from city-specific checklist templates (or build your own), invite your staff.",
    },
    {
      num: "03",
      title: "Open your first shift",
      desc: "Tap open, run through your checklist, log any notes or photos. Done — you're compliant.",
    },
  ]

  return (
    <section
      id="how-it-works"
      className="bg-secondary/50 py-20 md:py-28"
    >
      <div ref={ref} className="max-w-6xl mx-auto px-5">
        <motion.h2
          initial={{ opacity: 0, y: 16 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.4 }}
          className="font-heading text-3xl md:text-4xl text-foreground text-center font-semibold mb-14"
        >
          Three steps to compliant
        </motion.h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-10 md:gap-12">
          {steps.map((step, i) => (
            <motion.div
              key={step.num}
              initial={{ opacity: 0, y: 16 }}
              animate={isInView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.4, delay: 0.12 * (i + 1) }}
              className="text-center md:text-left"
            >
              <span className="font-heading text-5xl text-primary/20 font-light">
                {step.num}
              </span>
              <h3 className="font-heading text-xl text-foreground font-semibold mt-1 mb-2">
                {step.title}
              </h3>
              <p className="text-muted-foreground text-sm leading-relaxed">
                {step.desc}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}

function FinalCTA() {
  const ref = useRef(null)
  const isInView = useInView(ref, { once: true, margin: "-60px" })

  return (
    <section ref={ref} className="relative py-20 md:py-28 overflow-hidden">
      {/* Warm kraft-paper-toned background */}
      <div className="absolute inset-0 bg-gradient-to-br from-primary/8 via-accent/5 to-background" />
      <div
        className="absolute inset-0 opacity-[0.03]"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%238B4513' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
        }}
      />

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={isInView ? { opacity: 1, y: 0 } : {}}
        transition={{ duration: 0.5 }}
        className="relative max-w-2xl mx-auto px-5 text-center"
      >
        <h2 className="font-heading text-3xl md:text-4xl lg:text-5xl text-foreground font-semibold">
          Ready to open the binder?
        </h2>
        <p className="mt-4 text-muted-foreground text-lg">
          Join kitchens that run their compliance like they run their line —
          clean, documented, and stress-free.
        </p>
        <Link
          to="/login"
          className="mt-8 bg-primary text-primary-foreground font-semibold text-lg px-9 py-4 rounded-[6px] hover:brightness-110 transition-all inline-flex items-center gap-2"
        >
          Get Started Free <ArrowRight className="w-5 h-5" />
        </Link>
        <p className="mt-4 text-muted-foreground text-sm">
          No credit card required
        </p>
      </motion.div>
    </section>
  )
}

function Footer() {
  return (
    <footer className="border-t border-border py-8">
      <div className="max-w-6xl mx-auto px-5 flex flex-col sm:flex-row items-center justify-between gap-4">
        <span className="font-heading text-lg text-muted-foreground font-medium">
          KitchenBinder
        </span>
        <p className="text-muted-foreground/60 text-sm">
          &copy; {new Date().getFullYear()} KitchenBinder. All rights reserved.
        </p>
      </div>
    </footer>
  )
}

export function LandingPage() {
  const { firebaseUser, loading } = useAuth()

  if (loading) {
    return (
      <div className="h-dvh flex items-center justify-center bg-background">
        <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    )
  }

  if (firebaseUser) {
    return <Navigate to="/shift" replace />
  }

  return (
    <div className="min-h-dvh bg-background">
      <NavBar />
      <HeroSection />
      <FeaturesSection />
      <HowItWorksSection />
      <FinalCTA />
      <Footer />
    </div>
  )
}
