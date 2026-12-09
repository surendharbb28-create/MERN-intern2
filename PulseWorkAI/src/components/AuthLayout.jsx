import { Navbar } from '@/components/Navbar'
import { Footer } from '@/components/Footer'

/**
 * Shared authentication page wrapper with warm coffee-brown accents.
 */
export function AuthLayout({
  children,
  imageSrc,
  imageAlt,
  imageTitle,
  imageDescription,
}) {
  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-[#fbf8f3] text-[#3b2a1e]">
      {/* Soft coffee-brown ambient accents */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-grid-pattern opacity-40"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 left-1/2 h-96 w-[36rem] -translate-x-1/2 rounded-full bg-[#a16d45]/15 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 right-0 h-80 w-80 rounded-full bg-[#754a2a]/10 blur-3xl"
      />

      <Navbar />

      <main className="relative z-10 flex flex-1 items-center justify-center px-4 py-8 sm:px-6 sm:py-12">
        <div className="grid w-full max-w-5xl items-center gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(380px,0.9fr)] lg:gap-10">
          <div className="group relative h-48 overflow-hidden rounded-3xl border border-[#dfcbb5] shadow-xl shadow-[#5b3920]/10 sm:h-64 lg:h-[560px]">
            <img
              src={imageSrc}
              alt={imageAlt}
              className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#28190f]/85 via-[#28190f]/15 to-transparent" />
            <div className="absolute bottom-0 left-0 right-0 p-5 sm:p-7">
              <span className="mb-3 inline-flex items-center rounded-full border border-white/30 bg-white/15 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-white backdrop-blur-md">
                PulseWorks AI
              </span>
              <h2 className="max-w-md text-2xl font-bold tracking-tight text-white sm:text-3xl">
                {imageTitle}
              </h2>
              <p className="mt-2 max-w-md text-sm leading-relaxed text-white/80">
                {imageDescription}
              </p>
            </div>
          </div>
          <div className="mx-auto w-full max-w-md">{children}</div>
        </div>
      </main>

      <Footer />
    </div>
  )
}
