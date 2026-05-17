import { Link, Navigate } from "react-router"
import { useAuth } from "@/hooks/useAuth"
import {
  ClipboardCheck,
  ShieldCheck,
  Clock,
  MapPin,
  ChevronRight,
} from "lucide-react"
import { motion, useInView } from "framer-motion"
import { useRef } from "react"

function FeaturesSection() {
  const ref = useRef(null)
  const isInView = useInView(ref, { once: true, margin: "-100px" })

  return (
    <section ref={ref} className="max-w-6xl mx-auto px-4 py-20 md:py-28">
      <motion.h2
        initial={{ opacity: 0, y: 20 }}
        animate={isInView ? { opacity: 1, y: 0 } : {}}
        transition={{ duration: 0.4 }}
        className="font-heading text-3xl md:text-4xl text-foreground text-center mb-12"
      >
        EVERYTHING ON THE PASS
      </motion.h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Shift Checklists — tall card with photo */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.4, delay: 0.1 }}
          className="bg-card border border-border rounded-[6px] shadow-sm md:row-span-2 flex flex-col overflow-hidden"
        >
          <div className="relative h-48 md:h-64 overflow-hidden">
            <img
              src="/images/feature-chef.jpg"
              alt="Chef working at a commercial kitchen stove"
              className="w-full h-full object-cover"
              loading="lazy"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-card via-card/40 to-transparent" />
            <div className="absolute bottom-4 left-4">
              <div className="w-10 h-10 rounded-[4px] bg-primary/90 flex items-center justify-center">
                <ClipboardCheck className="w-5 h-5 text-white" />
              </div>
            </div>
          </div>
          <div className="p-6 md:p-8 flex flex-col flex-1 justify-between">
            <div>
              <h3 className="font-heading text-2xl text-foreground mb-2">SHIFT CHECKLISTS</h3>
              <p className="text-muted-foreground leading-relaxed">
                Customizable templates that freeze into each shift. Opening temps, closing
                procedures, mid-service checks — structured exactly how your kitchen runs.
              </p>
            </div>
            <div className="mt-6 pt-4 border-t border-border">
              <p className="text-sm text-muted-foreground font-medium tracking-wide uppercase">
                Template-based &middot; Photo capture &middot; Override logging
              </p>
            </div>
          </div>
        </motion.div>

        {/* Credential Tracking */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.4, delay: 0.2 }}
          className="bg-card border border-border rounded-[6px] p-6 shadow-sm"
        >
          <div className="w-10 h-10 rounded-[4px] bg-accent/10 flex items-center justify-center mb-3">
            <ShieldCheck className="w-5 h-5 text-accent" />
          </div>
          <h3 className="font-heading text-xl text-foreground mb-1">CREDENTIAL TRACKING</h3>
          <p className="text-muted-foreground text-sm leading-relaxed">
            Food handler certs, licenses, and permits — with SMS alerts before they expire.
            Never get caught short by an inspector.
          </p>
        </motion.div>

        {/* Shift History — with pass photo */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.4, delay: 0.3 }}
          className="bg-card border border-border rounded-[6px] shadow-sm overflow-hidden"
        >
          <div className="flex flex-col sm:flex-row">
            <div className="sm:w-2/5 h-36 sm:h-auto overflow-hidden">
              <img
                src="/images/feature-pass.jpg"
                alt="Food warming lamp illuminating a plated dish at the pass"
                className="w-full h-full object-cover"
                loading="lazy"
              />
            </div>
            <div className="p-6 sm:w-3/5 flex flex-col justify-center">
              <div className="w-10 h-10 rounded-[4px] bg-success/10 flex items-center justify-center mb-3">
                <Clock className="w-5 h-5 text-success" />
              </div>
              <h3 className="font-heading text-xl text-foreground mb-1">SHIFT HISTORY</h3>
              <p className="text-muted-foreground text-sm leading-relaxed">
                Every shift logged with timestamps, photos, and completion data.
                Export inspector-ready PDFs with one tap.
              </p>
            </div>
          </div>
        </motion.div>

        {/* Multi-Location — wide card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.4, delay: 0.4 }}
          className="bg-card border border-border rounded-[6px] p-6 shadow-sm md:col-span-2"
        >
          <div className="flex items-start gap-4">
            <div className="w-10 h-10 rounded-[4px] bg-warning/10 flex items-center justify-center shrink-0">
              <MapPin className="w-5 h-5 text-warning" />
            </div>
            <div>
              <h3 className="font-heading text-xl text-foreground mb-1">MULTI-LOCATION</h3>
              <p className="text-muted-foreground text-sm leading-relaxed">
                Running a food truck fleet or multiple kitchens? Manage them all from one account.
                Staff, templates, and credentials per location — with a cross-location dashboard.
              </p>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  )
}

export function LandingPage() {
  const { firebaseUser, loading } = useAuth()

  if (loading) {
    return (
      <div className="h-dvh flex items-center justify-center bg-cast-iron">
        <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    )
  }

  if (firebaseUser) {
    return <Navigate to="/shift" replace />
  }

  return (
    <div className="min-h-dvh">
      {/* Nav */}
      <nav className="fixed top-0 inset-x-0 z-50 bg-cast-iron/95 backdrop-blur-sm border-b border-white/10">
        <div className="max-w-6xl mx-auto flex items-center justify-between px-4 h-14">
          <span className="font-heading text-2xl text-cast-iron-foreground tracking-wide">
            KITCHENBINDER
          </span>
          <div className="flex items-center gap-3">
            <Link
              to="/login"
              className="text-sm font-medium text-cast-iron-foreground/70 hover:text-cast-iron-foreground transition-colors"
            >
              Log In
            </Link>
            <Link
              to="/login"
              className="bg-primary text-primary-foreground text-sm font-semibold px-4 py-2 rounded-[4px] hover:brightness-110 transition-all"
            >
              Get Started
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero — full-bleed photo background */}
      <section className="relative pt-14 overflow-hidden">
        {/* Background image */}
        <div className="absolute inset-0">
          <img
            src="/images/hero-kitchen.jpg"
            alt=""
            className="w-full h-full object-cover"
          />
          {/* Dark overlay for text legibility */}
          <div className="absolute inset-0 bg-cast-iron/75" />
          {/* Subtle grid texture */}
          <div className="absolute inset-0 opacity-[0.03]" style={{
            backgroundImage: `repeating-linear-gradient(0deg, transparent, transparent 39px, rgba(255,255,255,0.1) 39px, rgba(255,255,255,0.1) 40px)`,
          }} />
        </div>
        <div className="relative max-w-6xl mx-auto px-4 py-24 md:py-36 text-center">
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="font-heading text-5xl md:text-7xl lg:text-8xl text-cast-iron-foreground leading-[0.95] tracking-wide"
          >
            RUN YOUR KITCHEN
            <br />
            <span className="text-primary">LIKE A LINE</span>
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.15 }}
            className="mt-6 text-lg md:text-xl text-cast-iron-foreground/70 max-w-xl mx-auto"
          >
            Track shifts, credentials, and inspections — at the speed of service.
            Mobile-first compliance that keeps up with your kitchen.
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4"
          >
            <Link
              to="/login"
              className="w-full sm:w-auto bg-primary text-primary-foreground font-semibold text-base px-8 py-3.5 rounded-[4px] hover:brightness-110 transition-all inline-flex items-center justify-center gap-2"
            >
              Start Free <ChevronRight className="w-4 h-4" />
            </Link>
            <a
              href="#how-it-works"
              className="w-full sm:w-auto border border-cast-iron-foreground/30 text-cast-iron-foreground font-medium text-base px-8 py-3.5 rounded-[4px] hover:border-cast-iron-foreground/60 transition-all inline-flex items-center justify-center"
            >
              See How It Works
            </a>
          </motion.div>
        </div>
        {/* Gradient at bottom edge */}
        <div className="absolute bottom-0 inset-x-0 h-24 bg-gradient-to-t from-background to-transparent" />
      </section>

      {/* Features — Bento Grid */}
      <FeaturesSection />

      {/* How It Works */}
      <section id="how-it-works" className="bg-muted/40 py-20 md:py-28">
        <div className="max-w-6xl mx-auto px-4">
          <h2 className="font-heading text-3xl md:text-4xl text-foreground text-center mb-14">
            THREE STEPS TO FIRE
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-12">
            {[
              {
                step: "01",
                title: "SIGN UP",
                desc: "Phone, email, or Google — 30 seconds and you're in. No credit card.",
              },
              {
                step: "02",
                title: "SET UP YOUR KITCHEN",
                desc: "Name your location, pick checklist templates (or build your own), invite your staff.",
              },
              {
                step: "03",
                title: "OPEN YOUR FIRST SHIFT",
                desc: "Tap open, run through your checklist, log any notes or photos. Done — you're compliant.",
              },
            ].map((item) => (
              <div key={item.step} className="text-center md:text-left">
                <span className="font-heading text-5xl text-primary/20">{item.step}</span>
                <h3 className="font-heading text-xl text-foreground mt-2 mb-2">{item.title}</h3>
                <p className="text-muted-foreground text-sm leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="bg-cast-iron py-20 md:py-28">
        <div className="max-w-2xl mx-auto px-4 text-center">
          <h2 className="font-heading text-4xl md:text-5xl text-cast-iron-foreground mb-4">
            READY TO FIRE?
          </h2>
          <p className="text-cast-iron-foreground/70 text-lg mb-8">
            Join kitchens that run their compliance like they run their line — fast, clean, and documented.
          </p>
          <Link
            to="/login"
            className="bg-primary text-primary-foreground font-semibold text-lg px-10 py-4 rounded-[4px] hover:brightness-110 transition-all inline-flex items-center gap-2"
          >
            Get Started Free <ChevronRight className="w-5 h-5" />
          </Link>
          <p className="mt-4 text-cast-iron-foreground/50 text-sm">
            No credit card required
          </p>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-cast-iron border-t border-white/10 py-8">
        <div className="max-w-6xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <span className="font-heading text-lg text-cast-iron-foreground/60 tracking-wide">
            KITCHENBINDER
          </span>
          <p className="text-cast-iron-foreground/40 text-sm">
            &copy; {new Date().getFullYear()} KitchenBinder. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  )
}
