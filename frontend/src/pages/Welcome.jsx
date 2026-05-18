import { useNavigate, Link } from "react-router-dom"
import toast from "react-hot-toast"
import Logo from "@/components/Logo"

const COUNTRY_KEY = "suryami-country"

const COUNTRIES = [
  {
    code: "UAE",
    flag: "🇦🇪",
    title: "United Arab Emirates",
    subtitle: "Dubai · Abu Dhabi · Sharjah",
    info: "10 vehicles · 11 zones",
    status: "LIVE",
  },
  {
    code: "SG",
    flag: "🇸🇬",
    title: "Singapore",
    subtitle: "Marina · Sentosa · Orchard",
    info: "Launching Q3 2026",
    status: "SOON",
  },
  {
    code: "UK",
    flag: "🇬🇧",
    title: "United Kingdom",
    subtitle: "London · Manchester",
    info: "Launching Q4 2026",
    status: "SOON",
  },
]

function CountryCard({ country, onSelect }) {
  const isLive = country.status === "LIVE"
  return (
    <button
      type="button"
      onClick={() => onSelect(country)}
      className={`group relative flex flex-col items-center text-center px-4 py-6 transition-all duration-200 ${
        isLive
          ? "hover:-translate-y-[3px] hover:border-[#3B82F6]"
          : "opacity-55 hover:opacity-75"
      }`}
      style={{
        background: isLive
          ? "rgba(17, 17, 24, 0.85)"
          : "rgba(12, 12, 18, 0.7)",
        backdropFilter: "blur(12px)",
        WebkitBackdropFilter: "blur(12px)",
        border: isLive
          ? "0.5px solid rgba(59, 130, 246, 0.4)"
          : "0.5px solid #1F2937",
        borderRadius: 14,
      }}
    >
      <span
        className={`absolute right-3 top-3 rounded-full px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-widest ${
          isLive ? "text-[#4ADE80]" : "text-gray-500"
        }`}
        style={{
          background: isLive ? "rgba(34, 197, 94, 0.15)" : "rgba(75, 85, 99, 0.2)",
        }}
      >
        {isLive && <span className="mr-0.5">●</span>}
        {country.status}
      </span>
      <span className="text-[32px] leading-none" aria-hidden>{country.flag}</span>
      <span
        className={`mt-3 text-[15px] font-medium ${
          isLive ? "text-white" : "text-[#D1D5DB]"
        }`}
      >
        {country.title}
      </span>
      <span
        className={`mt-1 text-[11px] ${
          isLive ? "text-[#06B6D4]" : "text-[#9CA3AF]"
        }`}
      >
        {country.subtitle}
      </span>
      <span className="mt-3 text-[11px] text-[#9CA3AF]">{country.info}</span>
    </button>
  )
}

export default function Welcome() {
  const navigate = useNavigate()

  const handleSelect = (country) => {
    if (country.status !== "LIVE") {
      toast(`Suryami ${country.title} launches soon. Join the waitlist?`, {
        icon: "🚀",
      })
      return
    }
    try {
      localStorage.setItem(COUNTRY_KEY, country.code)
    } catch {
      // ignore storage failure
    }
    navigate(`/auth/${country.code.toLowerCase()}`)
  }

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-[#0A0A0F] text-white">
      {/* Background image */}
      <div
        aria-hidden
        className="absolute inset-0"
        style={{
          zIndex: 0,
          backgroundImage:
            "url('https://images.unsplash.com/photo-1512453979798-5ea266f8880c?w=1920&q=80')",
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      />

      {/* Dark overlay for readability */}
      <div
        aria-hidden
        className="absolute inset-0"
        style={{
          zIndex: 1,
          background:
            "linear-gradient(180deg, rgba(10,10,15,0.6) 0%, rgba(10,10,15,0.75) 50%, rgba(10,10,15,0.95) 100%)",
        }}
      />
      {/* Color-glow accent */}
      <div
        aria-hidden
        className="absolute inset-0"
        style={{
          zIndex: 2,
          background:
            "radial-gradient(ellipse at top, rgba(59,130,246,0.12) 0%, transparent 50%), radial-gradient(ellipse at bottom right, rgba(6,182,212,0.08) 0%, transparent 50%)",
        }}
      />

      {/* Content */}
      <div className="relative" style={{ zIndex: 10 }}>
        {/* Top bar */}
        <header className="flex items-center justify-between px-10 py-8">
          <Logo size="md" showText showTagline variant="white" />
          <Link
            to="/auth/uae"
            className="text-xs text-gray-400 transition hover:text-white"
          >
            Already a partner?{" "}
            <span className="text-[#06B6D4]">Sign in →</span>
          </Link>
        </header>

        {/* Hero */}
        <section className="px-10 pb-12 pt-20 text-center">
          <p className="mb-4 text-[11px] font-medium uppercase tracking-[0.2em] text-[#06B6D4]">
            Welcome to Suryami
          </p>
          <h1
            className="text-[40px] font-medium leading-tight text-white"
            style={{ letterSpacing: "-0.02em" }}
          >
            Where will you book today?
          </h1>
          <p className="mx-auto mt-3 max-w-md text-sm text-gray-300">
            Choose your destination to access local rates, fleet, and partner
            network.
          </p>
        </section>

        {/* Country grid */}
        <section className="mx-auto grid max-w-3xl grid-cols-1 gap-4 px-10 pb-14 md:grid-cols-3">
          {COUNTRIES.map((c) => (
            <CountryCard key={c.code} country={c} onSelect={handleSelect} />
          ))}
        </section>

        {/* Trust pills */}
        <section className="flex justify-center px-10 pb-10">
          <div
            className="inline-flex items-center rounded-full px-7 py-3.5"
            style={{
              background: "rgba(255, 255, 255, 0.04)",
              backdropFilter: "blur(12px)",
              WebkitBackdropFilter: "blur(12px)",
              border: "0.5px solid rgba(255, 255, 255, 0.1)",
            }}
          >
            <span className="flex items-center gap-1.5 px-3 text-[11px] text-gray-300">
              <span className="h-1.5 w-1.5 rounded-full bg-[#4ADE80]" />
              24/7 Support
            </span>
            <span
              className="h-3.5 w-px"
              style={{ background: "rgba(255, 255, 255, 0.1)" }}
            />
            <span className="flex items-center gap-1.5 px-3 text-[11px] text-gray-300">
              <span className="h-1.5 w-1.5 rounded-full bg-[#06B6D4]" />
              Instant booking
            </span>
            <span
              className="h-3.5 w-px"
              style={{ background: "rgba(255, 255, 255, 0.1)" }}
            />
            <span className="flex items-center gap-1.5 px-3 text-[11px] text-gray-300">
              <span className="h-1.5 w-1.5 rounded-full bg-[#FBBF24]" />
              B2B rates
            </span>
          </div>
        </section>
      </div>
    </div>
  )
}
