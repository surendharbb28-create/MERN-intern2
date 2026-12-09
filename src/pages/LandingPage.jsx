import { useEffect } from 'react'
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  LogIn,
  ShieldCheck,
  Sparkles,
  Users,
  Workflow,
  Zap,
} from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { Footer } from '@/components/Footer'
import { Navbar } from '@/components/Navbar'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'

const FEATURES = [
  {
    title: 'AI-Powered Workflow',
    description:
      'Automate multi-step operational pipelines with intelligent task routing, smart triggers, and zero-friction approvals.',
    highlights: [
      'Visual pipeline orchestration',
      'Context-aware task automation',
      'Instant handoffs across tools',
    ],
    icon: Workflow,
    accent: 'from-[#5b3920] to-[#a16d45]',
  },
  {
    title: 'Smart Analytics',
    description:
      'Turn live workspace telemetry into predictive insights, bottleneck alerts, and executive-ready performance dashboards.',
    highlights: [
      'Real-time velocity tracking',
      'AI anomaly & delay forecasting',
      'Custom KPI metric snapshots',
    ],
    icon: BarChart3,
    accent: 'from-[#754a2a] to-[#b07b50]',
  },
  {
    title: 'Team Collaboration',
    description:
      'Unite engineering, product, and operations in shared AI workspaces built for transparent alignment at any scale.',
    highlights: [
      'Shared threads & live summaries',
      'Role-based workspace spaces',
      'Unified decision audit trails',
    ],
    icon: Users,
    accent: 'from-[#6d442b] to-[#c0946c]',
  },
]

const TRUST_SIGNALS = [
  { icon: Zap, label: 'Sub-second AI orchestration' },
  { icon: ShieldCheck, label: 'Enterprise-grade privacy' },
  { icon: CheckCircle2, label: 'Built for modern SaaS teams' },
]

/**
 * Modern SaaS landing page for PulseWorks-AI.
 */
export function LandingPage() {
  const location = useLocation()

  useEffect(() => {
    if (location.hash === '#features') {
      const el = document.getElementById('features')
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' })
      }
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }, [location.hash])

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-[#fbf8f3] text-[#3b2a1e]">
      {/* Background grid and soft coffee-brown ambient glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-grid-pattern opacity-45"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-48 left-1/2 h-[28rem] w-[48rem] -translate-x-1/2 rounded-full bg-gradient-to-tr from-[#754a2a]/15 via-[#a16d45]/10 to-[#5b3920]/10 blur-3xl"
      />

      <Navbar />

      <main className="relative z-10 flex-1">
        {/* Hero Section */}
        <section className="mx-auto max-w-6xl px-4 pb-16 pt-16 sm:px-6 sm:pb-24 sm:pt-24 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#dfcbb5] bg-[#f3e8da] px-4 py-1.5 text-xs font-medium text-[#754a2a] backdrop-blur-sm sm:text-sm">
              <Sparkles className="h-3.5 w-3.5 text-[#754a2a]" />
              <span>Next-Generation AI Operations Platform</span>
            </div>

            <h1 className="text-4xl font-extrabold tracking-tight text-[#38281f] sm:text-5xl lg:text-6xl">
              Accelerate Every Workflow with{' '}
              <span className="bg-gradient-to-r from-[#754a2a] via-[#a16d45] to-[#754a2a] bg-clip-text text-transparent">
                Intelligent AI
              </span>
            </h1>

            <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-[#5b4636] sm:text-lg">
              PulseWorks-AI brings automated pipelines, predictive analytics,
              and seamless team collaboration together in one unified workspace—so
              your team ships faster with complete clarity.
            </p>

            <div className="mt-9 flex flex-col items-center justify-center gap-3.5 sm:flex-row sm:gap-4">
              <Button asChild size="lg" className="w-full sm:w-auto">
                <Link to="/register">
                  Get Started
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button
                asChild
                variant="outline"
                size="lg"
                className="w-full sm:w-auto"
              >
                <Link to="/login">
                  <LogIn className="h-4 w-4" />
                  Login
                </Link>
              </Button>
            </div>

            <div className="mt-10 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 border-t border-[#e7d9ca] pt-8 text-xs text-[#755f4e] sm:text-sm">
              {TRUST_SIGNALS.map(({ icon: Icon, label }) => (
                <div key={label} className="inline-flex items-center gap-2">
                  <Icon className="h-4 w-4 text-[#754a2a]" />
                  <span>{label}</span>
                </div>
              ))}
            </div>

            <figure className="group relative mt-12 h-56 overflow-hidden rounded-3xl border border-[#dfcbb5] text-left shadow-xl shadow-[#5b3920]/10 sm:h-72 lg:h-80">
              <img
                src="/images/team-workspace.jpg"
                alt="A collaborative team sharing ideas around a table"
                className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#28190f]/80 via-[#28190f]/10 to-transparent" />
              <figcaption className="absolute bottom-0 left-0 max-w-xl p-5 sm:p-8">
                <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[#f3e8da]">
                  Better work, together
                </span>
                <p className="mt-2 text-xl font-semibold text-white sm:text-2xl">
                  Give good ideas the space and structure to grow.
                </p>
              </figcaption>
            </figure>
          </div>
        </section>

        {/* Features Section */}
        <section
          id="features"
          className="scroll-mt-20 border-t border-[#e7d9ca] bg-[#f4ede3]/60 py-16 sm:py-24"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-xs font-semibold uppercase tracking-widest text-[#754a2a] sm:text-sm">
                Core Capabilities
              </p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight text-[#38281f] sm:text-4xl">
                Built to Keep Your Team in Sync
              </h2>
              <p className="mt-4 text-sm text-[#755f4e] sm:text-base">
                Three foundational pillars engineered to eliminate manual busywork
                and give every team real-time momentum.
              </p>
            </div>

            <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
              {FEATURES.map(
                ({ title, description, highlights, icon: Icon, accent }) => (
                  <Card
                    key={title}
                    className="group relative flex flex-col overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:border-[#b89b80] hover:shadow-[#5b3920]/10"
                  >
                    <div
                      aria-hidden="true"
                      className={`h-1 w-full bg-gradient-to-r ${accent} opacity-75 transition-opacity group-hover:opacity-100`}
                    />
                    <CardHeader>
                      <div
                        className={`mb-3 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br ${accent} p-0.5 shadow-lg shadow-[#5b3920]/15`}
                      >
                        <div className="flex h-full w-full items-center justify-center rounded-[10px] bg-white">
                          <Icon className="h-5 w-5 text-[#38281f]" />
                        </div>
                      </div>
                      <CardTitle className="text-lg sm:text-xl">
                        {title}
                      </CardTitle>
                      <CardDescription className="leading-relaxed text-[#755f4e]">
                        {description}
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="mt-auto">
                      <ul className="space-y-2 border-t border-[#e7d9ca] pt-4 text-xs text-[#5b4636] sm:text-sm">
                        {highlights.map((item) => (
                          <li key={item} className="flex items-center gap-2">
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#754a2a]" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </CardContent>
                  </Card>
                ),
              )}
            </div>
          </div>
        </section>

        {/* Bottom CTA Section */}
        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
          <div className="relative overflow-hidden rounded-3xl border border-[#dfcbb5] bg-gradient-to-br from-white/95 via-[#f3e8da]/90 to-white/95 p-8 text-center shadow-2xl sm:p-12">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-[#a16d45]/15 blur-3xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-24 -left-24 h-64 w-64 rounded-full bg-[#754a2a]/10 blur-3xl"
            />

            <div className="relative z-10 mx-auto max-w-2xl">
              <h2 className="text-2xl font-bold tracking-tight text-[#38281f] sm:text-3xl">
                Ready to transform how your team works?
              </h2>
              <p className="mt-3 text-sm text-[#5b4636] sm:text-base">
                Create your PulseWorks-AI workspace in seconds or sign in to
                continue where you left off.
              </p>
              <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
                <Button asChild size="lg" className="w-full sm:w-auto">
                  <Link to="/register">
                    Get Started Free
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  size="lg"
                  className="w-full sm:w-auto"
                >
                  <Link to="/login">Sign In</Link>
                </Button>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  )
}
