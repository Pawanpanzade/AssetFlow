import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence, type Variants } from "framer-motion";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { LoginPage } from "@/pages/auth/LoginPage";
import { SignupPage } from "@/pages/auth/SignupPage";
import {
  Menu,
  X,
  Sun,
  Moon,
  ArrowRight,
  ShieldCheck,
  Box,
  Users,
  CalendarCheck,
  Wrench,
  BarChart3,
  Bell,
  CheckCircle2,
  Briefcase,
  ChevronDown,
  Check,
  Monitor,
  Globe,
} from "lucide-react";

export function LandingPage() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState("hero");
  const [isDark, setIsDark] = useState(() => {
    if (typeof window !== "undefined") {
      return (
        localStorage.getItem("assetflow-theme") === "dark" ||
        document.documentElement.classList.contains("dark")
      );
    }
    return false;
  });
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeFaq, setActiveFaq] = useState<number | null>(null);
  const [authMode, setAuthMode] = useState<"login" | "signup" | null>(null);
  const [pricingNotice, setPricingNotice] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", isDark);
    localStorage.setItem("assetflow-theme", isDark ? "dark" : "light");
  }, [isDark]);

  useEffect(() => {
    const sections = [
      "hero",
      "features",
      "workflow",
      "showcase",
      "faq",
      "footer",
    ]
      .map((id) => document.getElementById(id))
      .filter((section): section is HTMLElement => Boolean(section));
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible) setActiveSection(visible.target.id);
      },
      { rootMargin: "-18% 0px -65% 0px", threshold: [0.1, 0.35, 0.6] },
    );
    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  const toggleTheme = () => {
    setIsDark((current) => !current);
  };

  const scrollToSection = (id: string) => {
    document
      .getElementById(id)
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
    setMobileMenuOpen(false);
  };

  const navLinkClass = (id: string) =>
    `text-sm font-medium transition-colors ${
      activeSection === id
        ? "text-blue-700 dark:text-blue-400"
        : "text-slate-600 hover:text-blue-700 dark:text-slate-300 dark:hover:text-blue-400"
    }`;

  const openAuth = (mode: "login" | "signup") => {
    setAuthMode(mode);
    setMobileMenuOpen(false);
  };

  const fadeUp: Variants = {
    hidden: { opacity: 0, y: 30 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.6, ease: "easeOut" },
    },
  };

  const staggerContainer = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.1 },
    },
  };

  return (
    <div
      className={`min-h-screen bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-50 font-sans selection:bg-blue-500/30 transition-colors duration-300`}
    >
      {/* NAVIGATION BAR */}
      <nav
        className={`fixed top-0 w-full z-50 transition-all duration-300 ${
          isScrolled
            ? "bg-white/70 dark:bg-slate-950/70 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 shadow-sm py-3"
            : "bg-transparent py-5"
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center">
            {/* Logo */}
            <div className="flex-shrink-0 flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center">
                <Box className="w-5 h-5 text-white" />
              </div>
              <span className="font-bold text-xl tracking-tight">
                AssetFlow
              </span>
            </div>

            {/* Desktop Menu */}
            <div className="hidden md:flex items-center space-x-8">
              <button
                type="button"
                onClick={() => scrollToSection("features")}
                className={navLinkClass("features")}
              >
                Features
              </button>
              <button
                type="button"
                onClick={() => scrollToSection("workflow")}
                className={navLinkClass("workflow")}
              >
                Workflow
              </button>
              <button
                type="button"
                onClick={() => scrollToSection("showcase")}
                className={navLinkClass("showcase")}
              >
                Dashboard
              </button>
              <button
                type="button"
                onClick={() => setPricingNotice(true)}
                className="text-sm font-medium text-slate-600 hover:text-blue-700 dark:text-slate-300 dark:hover:text-blue-400 transition-colors"
              >
                Pricing{" "}
                <span className="text-[10px] bg-blue-100 dark:bg-blue-900/50 text-blue-600 dark:text-blue-400 px-2 py-0.5 rounded ml-1">
                  Coming Soon
                </span>
              </button>
              {/* <a
                href="#about"
                className="text-sm font-medium text-slate-600 hover:text-blue-600 dark:text-slate-300 dark:hover:text-blue-400 transition-colors"
              >
                About
              </a> */}
              <button
                type="button"
                onClick={() => scrollToSection("footer")}
                className={navLinkClass("footer")}
              >
                Contact
              </button>
            </div>

            {/* Right side buttons */}
            <div className="hidden md:flex items-center space-x-4">
              <button
                onClick={toggleTheme}
                className="p-2 rounded-full hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors"
                aria-label="Toggle Theme"
              >
                {isDark ? (
                  <Sun className="w-5 h-5 text-slate-300" />
                ) : (
                  <Moon className="w-5 h-5 text-slate-600" />
                )}
              </button>
              <button
                type="button"
                onClick={() => openAuth("signup")}
                className="text-sm font-medium text-slate-600 hover:text-blue-600 dark:text-slate-300 dark:hover:text-blue-400 transition-colors"
              >
                Login
              </button>
              <button
                type="button"
                onClick={() => openAuth("login")}
                className="text-sm font-medium px-4 py-2 rounded-md bg-blue-600 hover:bg-blue-700 text-white transition-colors"
              >
                Get Started
              </button>
            </div>

            {/* Mobile menu button */}
            <div className="md:hidden flex items-center space-x-2">
              <button onClick={toggleTheme} className="p-2 rounded-full">
                {isDark ? (
                  <Sun className="w-5 h-5" />
                ) : (
                  <Moon className="w-5 h-5" />
                )}
              </button>
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="p-2 rounded-lg text-slate-600 dark:text-slate-300"
              >
                {mobileMenuOpen ? (
                  <X className="w-6 h-6" />
                ) : (
                  <Menu className="w-6 h-6" />
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Menu */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="md:hidden bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 overflow-hidden"
            >
              <div className="px-4 pt-2 pb-4 space-y-1">
                <button
                  type="button"
                  onClick={() => scrollToSection("features")}
                  className="block w-full text-left px-3 py-2 rounded-md text-base font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Features
                </button>
                <button
                  type="button"
                  onClick={() => scrollToSection("workflow")}
                  className="block w-full text-left px-3 py-2 rounded-md text-base font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Workflow
                </button>
                <button
                  type="button"
                  onClick={() => scrollToSection("showcase")}
                  className="block w-full text-left px-3 py-2 rounded-md text-base font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Dashboard
                </button>
                <button
                  type="button"
                  onClick={() => scrollToSection("footer")}
                  className="block w-full text-left px-3 py-2 rounded-md text-base font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Contact
                </button>
                <button
                  type="button"
                  onClick={() => openAuth("signup")}
                  className="block w-full text-left px-3 py-2 rounded-md text-base font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Login
                </button>
                <button
                  type="button"
                  onClick={() => openAuth("login")}
                  className="block w-full px-3 py-2 mt-4 text-center rounded-md text-base font-medium bg-blue-600 text-white hover:bg-blue-700"
                >
                  Get Started
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>
      <Dialog
        open={pricingNotice}
        onOpenChange={(open) => !open && setPricingNotice(false)}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Pricing is coming soon</DialogTitle>
            <DialogDescription>
              AssetFlow is currently available for demonstration. Contact the
              team through the project repository for future pricing updates.
            </DialogDescription>
          </DialogHeader>
        </DialogContent>
      </Dialog>
      <Dialog
        open={authMode !== null}
        onOpenChange={(open) => !open && setAuthMode(null)}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {authMode === "signup"
                ? "Create your AssetFlow account"
                : "Sign in to AssetFlow"}
            </DialogTitle>
            <DialogDescription>
              {authMode === "signup"
                ? "Set up your account to start managing resources."
                : "Access your asset and resource management workspace."}
            </DialogDescription>
          </DialogHeader>
          {authMode === "signup" ? (
            <SignupPage
              embedded
              onSwitchToLogin={() => setAuthMode("login")}
              onSuccess={() => setAuthMode("login")}
            />
          ) : (
            <LoginPage
              embedded
              onSwitchToSignup={() => setAuthMode("signup")}
              onSuccess={() => setAuthMode(null)}
            />
          )}
        </DialogContent>
      </Dialog>
      <main className="relative z-10 pt-28 pb-16 lg:pt-36 lg:pb-24">
        {/* HERO SECTION */}
        <section
          id="hero"
          className="scroll-mt-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8"
        >
          <div className="lg:grid lg:grid-cols-12 lg:gap-16 items-center">
            <motion.div
              className="lg:col-span-6 text-center lg:text-left mb-16 lg:mb-0"
              initial="hidden"
              animate="visible"
              variants={staggerContainer}
            >
              <motion.div
                variants={fadeUp}
                className="inline-flex items-center border-l-4 border-blue-600 pl-3 text-blue-700 dark:text-blue-300 text-sm font-semibold mb-6"
              >
                <span className="flex h-2 w-2 rounded-full bg-blue-600 mr-2"></span>
                The Future of Resource Management
              </motion.div>

              <motion.h1
                variants={fadeUp}
                className="text-4xl lg:text-6xl font-serif font-bold tracking-tight mb-6 leading-tight"
              >
                Manage{" "}
                <span className="text-blue-700 dark:text-blue-400">
                  Every Asset.
                </span>
                <br />
                Track{" "}
                <span className="text-slate-600 dark:text-slate-300">
                  Every Resource.
                </span>
                <br />
                Simplify{" "}
                <span className="text-blue-700 dark:text-blue-400">
                  Every Workflow.
                </span>
              </motion.h1>

              <motion.p
                variants={fadeUp}
                className="text-lg lg:text-xl text-slate-600 dark:text-slate-400 mb-8 max-w-2xl mx-auto lg:mx-0 leading-relaxed"
              >
                AssetFlow helps organizations manage assets, employee
                allocations, maintenance requests, bookings, audits, and
                analytics from one centralized platform.
              </motion.p>

              <motion.div
                variants={fadeUp}
                className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4"
              >
                <button
                  type="button"
                  onClick={() => openAuth("signup")}
                  className="w-full sm:w-auto px-8 py-3 rounded-md bg-blue-600 hover:bg-blue-700 text-white font-medium transition-colors flex items-center justify-center group"
                >
                  Get Started
                  <ArrowRight className="ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollToSection("showcase")}
                  className="w-full sm:w-auto px-8 py-3 rounded-md bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-900 dark:text-white font-medium transition-colors flex items-center justify-center"
                >
                  View Demo
                </button>
              </motion.div>
            </motion.div>

            {/* 3D Dashboard Mockup */}
            <motion.div
              className="lg:col-span-6 relative perspective-1000"
              initial={{ opacity: 0, scale: 0.8, rotateY: -15, rotateX: 10 }}
              animate={{ opacity: 1, scale: 1, rotateY: -5, rotateX: 5 }}
              transition={{ duration: 1, ease: "easeOut" }}
            >
              <div className="relative rounded-2xl border border-slate-200/50 dark:border-slate-700/50 bg-white/40 dark:bg-slate-900/40 backdrop-blur-xl p-2 shadow-2xl shadow-blue-500/10 transform-gpu overflow-hidden">
                <div className="absolute inset-0 bg-slate-50/50 dark:bg-slate-900/30 z-0" />
                <div className="relative z-10 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 flex flex-col h-[500px]">
                  {/* Mockup Header */}
                  <div className="h-12 border-b border-slate-100 dark:border-slate-800 flex items-center px-4 justify-between bg-slate-50/50 dark:bg-slate-900/50">
                    <div className="flex gap-2">
                      <div className="w-3 h-3 rounded-full bg-red-400" />
                      <div className="w-3 h-3 rounded-full bg-amber-400" />
                      <div className="w-3 h-3 rounded-full bg-green-400" />
                    </div>
                    <div className="flex gap-4 items-center">
                      <div className="w-48 h-6 bg-slate-200 dark:bg-slate-800 rounded-md" />
                      <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900/50 flex items-center justify-center text-blue-600 dark:text-blue-400 text-xs font-bold">
                        JD
                      </div>
                    </div>
                  </div>

                  {/* Mockup Body */}
                  <div className="flex-1 p-6 grid grid-cols-3 gap-6 bg-slate-50 dark:bg-slate-950 overflow-hidden relative">
                    {/* Floating elements for visual effect */}
                    <motion.div className="absolute top-8 right-8 bg-white dark:bg-slate-900 p-3 rounded-xl shadow-xl border border-slate-100 dark:border-slate-800 z-20 flex items-center gap-3 w-48">
                      <div className="w-10 h-10 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center text-green-600 dark:text-green-400">
                        <CheckCircle2 className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="text-xs font-semibold">
                          Maintenance Done
                        </div>
                        <div className="text-[10px] text-slate-500">
                          MacBook Pro M3
                        </div>
                      </div>
                    </motion.div>

                    <motion.div className="absolute bottom-12 left-8 bg-white dark:bg-slate-900 p-3 rounded-xl shadow-xl border border-slate-100 dark:border-slate-800 z-20 flex items-center gap-3 w-52">
                      <div className="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center text-blue-600 dark:text-blue-400">
                        <Monitor className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="text-xs font-semibold">
                          New Asset Added
                        </div>
                        <div className="text-[10px] text-slate-500">
                          Dell UltraSharp 32"
                        </div>
                      </div>
                    </motion.div>

                    {/* Left Col: Nav / Stats */}
                    <div className="col-span-1 flex flex-col gap-4">
                      <div className="h-24 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-sm">
                        <div className="text-xs text-slate-500 mb-1">
                          Total Assets
                        </div>
                        <div className="text-2xl font-bold">Live view</div>
                        <div className="text-[10px] text-green-500 mt-1 flex items-center gap-1">
                          +12% this month
                        </div>
                      </div>
                      <div className="h-24 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-sm">
                        <div className="text-xs text-slate-500 mb-1">
                          Active Bookings
                        </div>
                        <div className="text-2xl font-bold">Current</div>
                        <div className="text-[10px] text-blue-500 mt-1 flex items-center gap-1">
                          5 pending approval
                        </div>
                      </div>
                      <div className="flex-1 rounded-xl bg-white dark:bg-slate-900 border border-blue-100 dark:border-slate-800 p-4 shadow-sm flex flex-col">
                        <div className="text-xs font-semibold mb-4">
                          Quick Actions
                        </div>
                        <div className="space-y-2 flex-1">
                          <div className="h-8 rounded bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 shadow-sm" />
                          <div className="h-8 rounded bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 shadow-sm" />
                          <div className="h-8 rounded bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 shadow-sm" />
                        </div>
                      </div>
                    </div>

                    {/* Right Col: Chart & Lists */}
                    <div className="col-span-2 flex flex-col gap-4">
                      <div className="h-40 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-sm flex flex-col">
                        <div className="text-xs font-semibold mb-2">
                          Asset Allocation Trend
                        </div>
                        <div className="flex-1 flex items-end gap-2 pt-4">
                          {[40, 60, 45, 70, 55, 80, 65, 90].map((h, i) => (
                            <div
                              key={i}
                              className="flex-1 bg-blue-500/20 dark:bg-blue-500/30 rounded-t-sm relative group"
                            >
                              <motion.div
                                className="absolute bottom-0 w-full bg-blue-500 rounded-t-sm"
                                initial={{ height: 0 }}
                                animate={{ height: `${h}%` }}
                                transition={{ duration: 1, delay: i * 0.1 }}
                              />
                            </div>
                          ))}
                        </div>
                      </div>
                      <div className="flex-1 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-sm flex flex-col">
                        <div className="text-xs font-semibold mb-3 flex justify-between">
                          <span>Recent Maintenance</span>
                          <span className="text-blue-500">View All</span>
                        </div>
                        <div className="space-y-3">
                          {[1, 2, 3].map((i) => (
                            <div
                              key={i}
                              className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800 last:border-0 last:pb-0"
                            >
                              <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800" />
                                <div>
                                  <div className="h-3 w-20 bg-slate-200 dark:bg-slate-700 rounded mb-1" />
                                  <div className="h-2 w-12 bg-slate-100 dark:bg-slate-800 rounded" />
                                </div>
                              </div>
                              <div className="h-5 w-16 bg-amber-100 dark:bg-amber-900/30 rounded-full" />
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </section>

        {/* FEATURES SECTION */}
        <section id="features" className="py-24">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-3xl mx-auto mb-16">
              <h2 className="text-3xl md:text-4xl font-bold mb-4">
                Everything you need to manage resources
              </h2>
              <p className="text-lg text-slate-600 dark:text-slate-400">
                A comprehensive suite of tools designed to streamline your
                entire asset lifecycle, from procurement to retirement.
              </p>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
              {[
                {
                  icon: Box,
                  title: "Asset Lifecycle Tracking",
                  desc: "Track assets from registration to retirement with complete history and depreciation tracking.",
                },
                {
                  icon: Users,
                  title: "Employee Allocation",
                  desc: "Assign assets to employees easily while automatically preventing double allocation conflicts.",
                },
                {
                  icon: CalendarCheck,
                  title: "Resource Booking",
                  desc: "Book meeting rooms, company vehicles, and shared equipment without scheduling conflicts.",
                },
                {
                  icon: Wrench,
                  title: "Maintenance Workflow",
                  desc: "Robust approval-based maintenance system to keep assets in optimal working condition.",
                },
                {
                  icon: ShieldCheck,
                  title: "Audit Management",
                  desc: "Conduct scheduled audits with automated discrepancy reports to ensure compliance.",
                },
                {
                  icon: BarChart3,
                  title: "Analytics Dashboard",
                  desc: "Powerful KPIs, insightful reports, usage trends, and utilization metrics at a glance.",
                },
                {
                  icon: Briefcase,
                  title: "Role Based Access",
                  desc: "Granular permissions for Admins, Asset Managers, Department Heads, and Employees.",
                },
                {
                  icon: Bell,
                  title: "Smart Notifications",
                  desc: "Real-time alerts for overdue returns, upcoming maintenance, and booking approvals.",
                },
                {
                  icon: Globe,
                  title: "Multi-Location Support",
                  desc: "Manage assets across different offices, departments, and geographical locations.",
                },
              ].map((feature, idx) => (
                <motion.div
                  key={idx}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: idx * 0.1 }}
                  className="group relative p-8 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-blue-500/50 dark:hover:border-blue-500/50 shadow-sm hover:shadow-xl hover:shadow-blue-500/10 transition-all duration-300"
                >
                  <div className="relative z-10">
                    <div className="w-12 h-12 rounded-xl bg-blue-50 dark:bg-blue-900/20 flex items-center justify-center text-blue-600 dark:text-blue-400 mb-6 group-hover:scale-110 transition-transform duration-300">
                      <feature.icon className="w-6 h-6" />
                    </div>
                    <h3 className="text-xl font-bold mb-3">{feature.title}</h3>
                    <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                      {feature.desc}
                    </p>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* WORKFLOW SECTION */}
        <section
          id="workflow"
          className="py-24 bg-slate-100/50 dark:bg-slate-900/50 relative overflow-hidden"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-3xl mx-auto mb-20">
              <h2 className="text-3xl md:text-4xl font-bold mb-4">
                A Seamless Workflow
              </h2>
              <p className="text-lg text-slate-600 dark:text-slate-400">
                From the moment an asset enters your organization to its final
                day.
              </p>
            </div>

            <div className="relative">
              {/* Connecting Line */}
              <div className="hidden md:block absolute top-1/2 left-[10%] right-[10%] h-1 bg-slate-200 dark:bg-slate-800 -translate-y-1/2 z-0">
                <motion.div
                  className="h-full bg-blue-600"
                  initial={{ width: "0%" }}
                  whileInView={{ width: "100%" }}
                  viewport={{ once: true }}
                  transition={{ duration: 1.5, ease: "easeInOut" }}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-6 gap-8 relative z-10">
                {[
                  { step: "1", title: "Register Asset", icon: Box },
                  { step: "2", title: "Allocate Asset", icon: Users },
                  { step: "3", title: "Book Resource", icon: CalendarCheck },
                  { step: "4", title: "Maintenance", icon: Wrench },
                  { step: "5", title: "Audit", icon: ShieldCheck },
                  { step: "6", title: "Analytics", icon: BarChart3 },
                ].map((item, idx) => (
                  <motion.div
                    key={idx}
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: idx * 0.2 }}
                    className="flex flex-col items-center text-center relative group"
                  >
                    <div className="md:hidden w-1 h-8 bg-blue-500/30 my-2" />
                    <div className="w-16 h-16 rounded-2xl bg-white dark:bg-slate-950 border-2 border-blue-500 flex items-center justify-center shadow-lg shadow-blue-500/20 group-hover:scale-110 group-hover:bg-blue-500 group-hover:text-white transition-all duration-300 z-10">
                      <item.icon className="w-7 h-7 text-blue-600 dark:text-blue-400 group-hover:text-white transition-colors" />
                    </div>
                    <div className="mt-6">
                      <div className="text-sm font-bold text-blue-600 dark:text-blue-400 mb-1">
                        Step {item.step}
                      </div>
                      <h4 className="font-semibold">{item.title}</h4>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* PRODUCT SHOWCASE */}
        <section id="showcase" className="py-32">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-3xl mx-auto mb-16">
              <h2 className="text-3xl md:text-4xl font-bold mb-4">
                Beautifully Designed Dashboard
              </h2>
              <p className="text-lg text-slate-600 dark:text-slate-400">
                A clear, intuitive interface that puts you in complete control
                of your organization's resources.
              </p>
            </div>

            <motion.div
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.8 }}
              className="relative rounded-2xl md:rounded-[2rem] border border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-900/50 backdrop-blur p-2 md:p-4 shadow-2xl overflow-hidden"
            >
              <div className="rounded-xl md:rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 relative aspect-[16/9] md:aspect-[16/10] lg:aspect-video flex">
                {/* Mock Sidebar */}
                <div className="w-16 md:w-64 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hidden sm:flex flex-col">
                  <div className="h-16 border-b border-slate-200 dark:border-slate-800 flex items-center px-4">
                    <div className="w-8 h-8 rounded bg-blue-600" />
                    <div className="ml-3 font-bold hidden md:block">
                      AssetFlow
                    </div>
                  </div>
                  <div className="p-4 space-y-2 flex-1">
                    {[
                      "Dashboard",
                      "Assets",
                      "Allocations",
                      "Bookings",
                      "Maintenance",
                      "Audits",
                      "Reports",
                    ].map((item, i) => (
                      <div
                        key={i}
                        className={`h-10 rounded-lg flex items-center px-3 ${i === 0 ? "bg-blue-50 dark:bg-blue-900/20 text-blue-600" : "text-slate-500"}`}
                      >
                        <div className="w-5 h-5 rounded bg-current opacity-50" />
                        <span className="ml-3 text-sm font-medium hidden md:block">
                          {item}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Mock Main Content */}
                <div className="flex-1 flex flex-col">
                  <div className="h-16 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between px-6">
                    <div className="w-48 h-8 rounded-lg bg-slate-100 dark:bg-slate-800" />
                    <div className="flex gap-4">
                      <div className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800" />
                      <div className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800" />
                    </div>
                  </div>
                  <div className="p-6 flex-1 bg-slate-50/50 dark:bg-slate-950/50 overflow-hidden relative">
                    {/* Data viz mockups */}
                    <div className="grid grid-cols-4 gap-4 mb-6">
                      {[1, 2, 3, 4].map((i) => (
                        <div
                          key={i}
                          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-sm h-28 flex flex-col justify-between"
                        >
                          <div className="w-8 h-8 rounded bg-blue-100 dark:bg-blue-900/30" />
                          <div>
                            <div className="h-6 w-24 bg-slate-200 dark:bg-slate-700 rounded mb-2" />
                            <div className="h-3 w-16 bg-slate-100 dark:bg-slate-800 rounded" />
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="grid grid-cols-3 gap-6 h-64">
                      <div className="col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 shadow-sm">
                        <div className="h-6 w-32 bg-slate-200 dark:bg-slate-800 rounded mb-6" />
                        <div className="w-full h-40 flex items-end gap-2">
                          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((i) => (
                            <div
                              key={i}
                              className="flex-1 bg-blue-100 dark:bg-blue-900/30 rounded-t-sm relative"
                            >
                              <div
                                className="absolute bottom-0 w-full bg-blue-500 rounded-t-sm"
                                style={{
                                  height: `${Math.max(20, Math.random() * 100)}%`,
                                }}
                              />
                            </div>
                          ))}
                        </div>
                      </div>
                      <div className="col-span-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 shadow-sm">
                        <div className="h-6 w-24 bg-slate-200 dark:bg-slate-800 rounded mb-6" />
                        <div className="space-y-4">
                          {[1, 2, 3, 4].map((i) => (
                            <div key={i} className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-800" />
                              <div className="flex-1">
                                <div className="h-3 w-full bg-slate-200 dark:bg-slate-700 rounded mb-2" />
                                <div className="h-2 w-1/2 bg-slate-100 dark:bg-slate-800 rounded" />
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Floating Cards Overlap */}
                    <motion.div
                      className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-3/4 h-3/4 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md rounded-2xl border border-slate-200/50 dark:border-slate-700/50 shadow-2xl p-6 flex flex-col"
                      initial={{ opacity: 0, scale: 0.9 }}
                      whileInView={{ opacity: 1, scale: 1 }}
                      viewport={{ once: true }}
                      transition={{ delay: 0.5, duration: 0.5 }}
                    >
                      <div className="h-8 w-48 bg-slate-200 dark:bg-slate-800 rounded mb-6" />
                      <div className="space-y-3 flex-1 overflow-hidden">
                        {[1, 2, 3, 4, 5].map((i) => (
                          <div
                            key={i}
                            className="h-12 w-full bg-slate-100/50 dark:bg-slate-800/50 rounded-lg flex items-center px-4 gap-4 border border-slate-100 dark:border-slate-800"
                          >
                            <div className="w-6 h-6 rounded bg-blue-200 dark:bg-blue-800" />
                            <div className="h-4 w-32 bg-slate-200 dark:bg-slate-700 rounded" />
                            <div className="flex-1" />
                            <div className="h-6 w-20 bg-green-100 dark:bg-green-900/30 rounded-full" />
                          </div>
                        ))}
                      </div>
                    </motion.div>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </section>

        {/* WHY ASSETFLOW (Comparison) */}
        <section className="py-24 bg-slate-100 dark:bg-slate-900/30">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-3xl mx-auto mb-16">
              <h2 className="text-3xl md:text-4xl font-bold mb-4">
                Why upgrade to AssetFlow?
              </h2>
              <p className="text-lg text-slate-600 dark:text-slate-400">
                Leave the manual work behind. See how we compare against
                traditional methods.
              </p>
            </div>

            <div className="grid md:grid-cols-2 gap-8 lg:gap-16 items-center">
              {/* Traditional */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl p-8 border border-red-100 dark:border-red-900/30 shadow-lg relative">
                <div className="absolute top-0 right-0 px-4 py-1 bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 text-xs font-bold uppercase rounded-bl-2xl rounded-tr-2xl">
                  Old Way
                </div>
                <h3 className="text-2xl font-bold mb-8 text-slate-800 dark:text-slate-200">
                  Traditional Management
                </h3>
                <ul className="space-y-4">
                  {[
                    "Excel Sheets & Messy Data",
                    "Paper Records & Files",
                    "Manual Allocation Errors",
                    "No Notification System",
                    "Zero Real-time Tracking",
                  ].map((item, i) => (
                    <li
                      key={i}
                      className="flex items-center text-slate-600 dark:text-slate-400"
                    >
                      <X className="w-5 h-5 text-red-500 mr-3 flex-shrink-0" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>

              {/* VS Badge */}
              <div className="hidden md:flex absolute left-1/2 -translate-x-1/2 w-12 h-12 rounded-full bg-slate-900 dark:bg-white text-white dark:text-slate-900 items-center justify-center font-bold text-lg z-10 shadow-xl">
                VS
              </div>

              {/* AssetFlow */}
              <div className="bg-blue-600 rounded-lg p-8 relative text-white">
                <div className="absolute top-0 right-0 px-4 py-1 bg-white/20 text-white text-xs font-bold uppercase rounded-bl-2xl rounded-tr-2xl">
                  AssetFlow Way
                </div>
                <h3 className="text-2xl font-bold mb-8">AssetFlow</h3>
                <ul className="space-y-4">
                  {[
                    "Real-Time Cloud Tracking",
                    "QR/Barcode Asset Scans",
                    "Powerful Analytics & KPIs",
                    "Automated Workflows & Alerts",
                    "Role-Based Access Control",
                    "Maintenance & Audit Reports",
                  ].map((item, i) => (
                    <li
                      key={i}
                      className="flex items-center text-blue-50 font-medium"
                    >
                      <Check className="w-5 h-5 text-cyan-300 mr-3 flex-shrink-0" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* OPERATIONAL CLARITY */}
        <section className="py-24">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-3xl mx-auto mb-16">
              <h2 className="text-3xl md:text-4xl font-bold mb-4">
                Built for operational clarity
              </h2>
              <p className="text-lg text-slate-600 dark:text-slate-400">
                Bring inventory, approvals, maintenance, bookings, and audit
                history into one dependable workspace.
              </p>
            </div>

            <div className="grid md:grid-cols-3 gap-8">
              {[
                {
                  title: "Know what is where",
                  text: "Track ownership, status, department, allocation, and lifecycle history without chasing spreadsheets.",
                  icon: Box,
                },
                {
                  title: "Move work forward",
                  text: "Use sequenced approvals, notifications, and clear handoffs for everyday asset operations.",
                  icon: CheckCircle2,
                },
                {
                  title: "Stay audit-ready",
                  text: "Keep activity history, maintenance records, returns, and workflow decisions together.",
                  icon: ShieldCheck,
                },
              ].map((item, i) => (
                <div
                  key={i}
                  className="bg-white dark:bg-slate-900 rounded-xl p-7 border border-slate-200 dark:border-slate-800 shadow-sm"
                >
                  <div className="mb-5 flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300">
                    <item.icon className="h-5 w-5" />
                  </div>
                  <h3 className="mb-2 text-lg font-bold">{item.title}</h3>
                  <p className="text-sm leading-6 text-slate-600 dark:text-slate-400">
                    {item.text}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ SECTION */}
        <section
          id="faq"
          className="scroll-mt-24 py-24 bg-slate-50 dark:bg-slate-900/50"
        >
          <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-16">
              <h2 className="text-3xl md:text-4xl font-bold mb-4">
                Frequently Asked Questions
              </h2>
              <p className="text-lg text-slate-600 dark:text-slate-400">
                Everything you need to know about the product.
              </p>
            </div>

            <div className="space-y-4">
              {[
                {
                  q: "What is AssetFlow?",
                  a: "AssetFlow is a comprehensive enterprise asset and resource management platform designed to track, allocate, and manage physical and digital assets across an organization.",
                },
                {
                  q: "Who can use it?",
                  a: "It's built for IT departments, operations managers, facility teams, and general employees in corporate, education, healthcare, and manufacturing sectors.",
                },
                {
                  q: "Can departments share assets?",
                  a: "Yes, our robust permissions system allows for intra-departmental sharing and easy tracking of asset transfers between different cost centers.",
                },
                {
                  q: "How are maintenance requests managed?",
                  a: "Users can raise tickets directly from the dashboard. Managers can approve requests, assign them to technicians, and track the status through to resolution.",
                },
                {
                  q: "Can reports be exported?",
                  a: "Absolutely. All audit, inventory, and usage reports can be exported to CSV, PDF, or Excel formats for external sharing and compliance.",
                },
              ].map((faq, idx) => (
                <div
                  key={idx}
                  className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden"
                >
                  <button
                    type="button"
                    id={`faq-trigger-${idx}`}
                    aria-expanded={activeFaq === idx}
                    aria-controls={`faq-panel-${idx}`}
                    onClick={() => setActiveFaq(activeFaq === idx ? null : idx)}
                    className="w-full px-6 py-4 flex items-center justify-between font-semibold text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                  >
                    {faq.q}
                    <ChevronDown
                      className={`w-5 h-5 text-slate-400 transition-transform ${activeFaq === idx ? "rotate-180" : ""}`}
                    />
                  </button>
                  <AnimatePresence>
                    {activeFaq === idx && (
                      <motion.div
                        id={`faq-panel-${idx}`}
                        role="region"
                        aria-labelledby={`faq-trigger-${idx}`}
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="overflow-hidden"
                      >
                        <div className="px-6 pb-4 text-slate-600 dark:text-slate-400 border-t border-slate-100 dark:border-slate-800 pt-4">
                          {faq.a}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* FINAL CTA */}
        <section className="py-32 relative overflow-hidden">
          <div className="absolute inset-0 bg-blue-600 dark:bg-blue-900 z-0"></div>

          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center">
            <h2 className="text-4xl md:text-5xl font-bold text-white mb-6 tracking-tight">
              Ready to modernize your asset management?
            </h2>
            <p className="text-xl text-blue-100 mb-10 max-w-2xl mx-auto">
              Bring your resource workflows into one clear, accountable
              workspace.
            </p>
            <div className="flex flex-col sm:flex-row justify-center gap-4">
              <button
                type="button"
                onClick={() => openAuth("signup")}
                className="px-8 py-3 rounded-md bg-white text-blue-600 font-bold hover:bg-slate-50 transition-colors"
              >
                Start Managing Assets
              </button>
              <button
                type="button"
                onClick={() => openAuth("login")}
                className="px-8 py-3 rounded-md bg-blue-700 border border-blue-400 text-white font-bold hover:bg-blue-800 transition-colors"
              >
                Login to Account
              </button>
            </div>
          </div>
        </section>
      </main>

      <footer
        id="footer"
        className="bg-slate-900 text-slate-300 pt-16 pb-8 border-t border-slate-800 relative z-10"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Main Footer Grid */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-slate-800/60">
            {/* Brand Column */}
            <div className="md:col-span-4 space-y-4">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-blue-600 flex items-center justify-center">
                  <Box className="w-5 h-5 text-white" />
                </div>
                <span className="font-bold text-xl text-white tracking-tight">
                  AssetFlow
                </span>
              </div>
              <p className="text-sm text-slate-400 max-w-xs leading-relaxed">
                Streamline your asset management workflow with powerful tools
                and real-time insights.
              </p>
            </div>

            {/* Navigation Links */}
            <div className="md:col-span-4">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-4">
                Quick Links
              </h4>
              <ul className="space-y-3 text-sm">
                <li>
                  <a
                    href="#features"
                    className="hover:text-white transition-colors duration-200"
                  >
                    Features
                  </a>
                </li>
                <li>
                  <a
                    href="#workflow"
                    className="hover:text-white transition-colors duration-200"
                  >
                    Workflow
                  </a>
                </li>
                <li>
                  <a
                    href="https://github.com/Pawanpanzade/AssetFlow-main"
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-white transition-colors duration-200"
                  >
                    Project repository
                  </a>
                </li>
                <li>
                  <a
                    href="https://github.com/Pawanpanzade/AssetFlow-main"
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-white transition-colors duration-200"
                  >
                    GitHub
                  </a>
                </li>
              </ul>
            </div>

            {/* Contact Column */}
            <div className="md:col-span-4">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-4">
                Project contact
              </h4>
              <p className="max-w-xs text-sm leading-6 text-slate-400">
                Product support and project updates are available through the
                AssetFlow repository.
              </p>
              <a
                href="https://github.com/Pawanpanzade/AssetFlow-main"
                target="_blank"
                rel="noreferrer"
                className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-white hover:text-blue-300 transition-colors"
              >
                Open repository <ArrowRight className="h-4 w-4" />
              </a>
            </div>
          </div>

          {/* Bottom Bar */}
          <div className="mt-8 flex flex-col sm:flex-row justify-between items-center gap-4 text-sm text-slate-500">
            <p>© {new Date().getFullYear()} AssetFlow. All rights reserved.</p>
            <div className="flex items-center gap-5">
              <Link
                to="/privacy"
                className="hover:text-white transition-colors"
              >
                Privacy Policy
              </Link>
              <Link to="/terms" className="hover:text-white transition-colors">
                Terms and Conditions
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default LandingPage;
