import { useState } from "react"
import { Eye, EyeOff } from "lucide-react"
import { Navigate, useNavigate, useParams } from "react-router-dom"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import toast from "react-hot-toast"
import Logo from "@/components/Logo"
import ForgotPasswordModal from "@/components/ForgotPasswordModal"
import { useLoginMutation, useSignupMutation } from "@/api/auth"
import { useAuthStore } from "@/store/authStore"

const COUNTRY_KEY = "suryami-country"

const COUNTRY_CONFIG = {
  uae: {
    code: "UAE",
    flag: "🇦🇪",
    label: "DUBAI",
    headline: "The world's most luxurious airport transfers.",
    sub: "Trusted by 200+ travel agencies across the GCC. Real-time booking, instant confirmation.",
    panelLabel: "Suryami Dubai",
    submitLabel: "Sign in to Dubai",
  },
}

const signinSchema = z.object({
  email: z.string().email("Enter a valid email"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  remember: z.boolean().optional(),
})

const signupSchema = z.object({
  companyName: z.string().min(2, "Company name is required"),
  name: z.string().min(2, "Your name is required"),
  email: z.string().email("Enter a valid email"),
  password: z.string().min(8, "At least 8 characters"),
})

function FieldLabel({ children, htmlFor }) {
  return (
    <label
      htmlFor={htmlFor}
      className="mb-1.5 block text-[11px] font-medium uppercase tracking-wider text-gray-400"
    >
      {children}
    </label>
  )
}

function DarkInput({ id, type = "text", placeholder, autoComplete, register, error, showToggle = false }) {
  const [revealed, setRevealed] = useState(false)
  const effectiveType = showToggle && revealed ? "text" : type
  return (
    <div className="space-y-1">
      <div className="relative">
        <input
          id={id}
          type={effectiveType}
          placeholder={placeholder}
          autoComplete={autoComplete}
          {...register}
          className={`w-full rounded-lg border border-[#1F2937] bg-[#111118] py-2.5 text-sm text-white placeholder:text-gray-600 outline-none focus:border-[#3B82F6] focus:ring-1 focus:ring-[#3B82F6] ${
            showToggle ? "pl-3 pr-10" : "px-3"
          }`}
        />
        {showToggle && (
          <button
            type="button"
            onClick={() => setRevealed((v) => !v)}
            tabIndex={-1}
            aria-label={revealed ? "Hide password" : "Show password"}
            className="absolute inset-y-0 right-0 flex items-center px-3 text-gray-500 hover:text-gray-300"
          >
            {revealed ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        )}
      </div>
      {error && <p className="text-[11px] text-red-400">{error}</p>}
    </div>
  )
}

function GradientButton({ children, type = "button", disabled, onClick }) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className="w-full rounded-lg bg-gradient-to-br from-[#3B82F6] to-[#06B6D4] py-3 text-sm font-medium text-white shadow-md transition-all duration-200 hover:opacity-90 disabled:opacity-50"
    >
      {children}
    </button>
  )
}

function SignInForm({ submitLabel, onSuccess }) {
  const [forgotOpen, setForgotOpen] = useState(false)
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(signinSchema),
    defaultValues: { email: "", password: "", remember: false },
  })

  const mutation = useLoginMutation({
    onSuccess: (data) => onSuccess(data),
    onError: (err) => toast.error(err.response?.data?.error || "Login failed"),
  })

  const currentEmail = watch("email")

  return (
    <form
      onSubmit={handleSubmit((values) =>
        mutation.mutate({ email: values.email, password: values.password })
      )}
      className="space-y-4"
    >
      <div>
        <FieldLabel htmlFor="email">Email address</FieldLabel>
        <DarkInput
          id="email"
          type="email"
          placeholder="you@agency.com"
          autoComplete="email"
          register={register("email")}
          error={errors.email?.message}
        />
      </div>
      <div>
        <FieldLabel htmlFor="password">Password</FieldLabel>
        <DarkInput
          id="password"
          type="password"
          placeholder="••••••••"
          autoComplete="current-password"
          register={register("password")}
          error={errors.password?.message}
          showToggle
        />
        <div className="my-3 flex items-center justify-between">
          <label className="inline-flex items-center gap-2 text-[11px] text-gray-400">
            <input
              type="checkbox"
              {...register("remember")}
              className="h-3.5 w-3.5 accent-[#3B82F6]"
            />
            Remember me
          </label>
          <button
            type="button"
            className="text-[11px] text-[#06B6D4] hover:underline"
            onClick={() => setForgotOpen(true)}
          >
            Forgot password?
          </button>
        </div>
      </div>
      <GradientButton type="submit" disabled={mutation.isPending}>
        {mutation.isPending ? "Signing in…" : submitLabel}
      </GradientButton>
      <ForgotPasswordModal
        open={forgotOpen}
        onClose={() => setForgotOpen(false)}
        defaultEmail={currentEmail || ""}
      />
    </form>
  )
}

function SignUpForm({ onSuccess }) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(signupSchema),
    defaultValues: { companyName: "", name: "", email: "", password: "" },
  })

  const mutation = useSignupMutation({
    onSuccess: (data) => onSuccess(data),
    onError: (err) => toast.error(err.response?.data?.error || "Signup failed"),
  })

  return (
    <form onSubmit={handleSubmit((values) => mutation.mutate(values))} className="space-y-4">
      <div>
        <FieldLabel htmlFor="companyName">Company name</FieldLabel>
        <DarkInput
          id="companyName"
          placeholder="Acme Travel Agency"
          autoComplete="organization"
          register={register("companyName")}
          error={errors.companyName?.message}
        />
      </div>
      <div>
        <FieldLabel htmlFor="name">Your name</FieldLabel>
        <DarkInput
          id="name"
          placeholder="Jane Doe"
          autoComplete="name"
          register={register("name")}
          error={errors.name?.message}
        />
      </div>
      <div>
        <FieldLabel htmlFor="email">Work email</FieldLabel>
        <DarkInput
          id="email"
          type="email"
          placeholder="you@agency.com"
          autoComplete="email"
          register={register("email")}
          error={errors.email?.message}
        />
      </div>
      <div>
        <FieldLabel htmlFor="password">Password</FieldLabel>
        <DarkInput
          id="password"
          type="password"
          placeholder="At least 8 characters"
          autoComplete="new-password"
          register={register("password")}
          error={errors.password?.message}
        />
      </div>
      <GradientButton type="submit" disabled={mutation.isPending}>
        {mutation.isPending ? "Creating account…" : "Create partner account"}
      </GradientButton>
    </form>
  )
}

export default function AuthPage() {
  const { country: countryParam } = useParams()
  const navigate = useNavigate()
  const login = useAuthStore((s) => s.login)
  const [tab, setTab] = useState("signin")

  const country = COUNTRY_CONFIG[(countryParam || "").toLowerCase()]
  if (!country) {
    return <Navigate to="/welcome" replace />
  }

  const handleAuthSuccess = (data) => {
    login(data.user, data.token)
    toast.success(
      tab === "signin"
        ? `Welcome back, ${data.user.name}`
        : `Account created. Welcome, ${data.user.name}`
    )
    const dest = data.user?.role === "ADMIN" ? "/admin" : "/dashboard"
    navigate(dest, { replace: true })
  }

  const goBackToWelcome = () => {
    try {
      localStorage.removeItem(COUNTRY_KEY)
    } catch {
      // ignore
    }
    navigate("/welcome")
  }

  const heading =
    tab === "signin"
      ? { title: "Welcome back", sub: "Sign in to manage your bookings" }
      : { title: "Create your partner account", sub: "Join 200+ travel agencies" }

  return (
    <div className="grid min-h-screen w-full grid-cols-1 bg-[#050507] text-white md:grid-cols-[1.2fr_1fr]">
      {/* Left — skyline video */}
      <div className="relative h-[260px] overflow-hidden md:h-auto md:min-h-screen">
        <video
          className="absolute inset-0 h-full w-full object-cover"
          style={{ zIndex: 0 }}
          autoPlay
          loop
          muted
          playsInline
          preload="metadata"
          src="/gatik.mp4"
          onError={(e) => console.error("AuthPage video failed to load", e)}
        />
        <div
          aria-hidden
          className="absolute inset-0"
          style={{
            zIndex: 1,
            background:
              "linear-gradient(135deg, rgba(10,10,15,0.5) 0%, rgba(10,10,15,0.2) 50%, rgba(10,10,15,0.85) 100%)",
          }}
        />

        {/* Back pill */}
        <button
          type="button"
          onClick={goBackToWelcome}
          className="absolute left-6 top-6 inline-flex items-center gap-1 rounded-full px-3.5 py-2 text-[11px] text-white backdrop-blur transition hover:bg-black/55"
          style={{
            zIndex: 10,
            background: "rgba(0, 0, 0, 0.35)",
            border: "0.5px solid rgba(255, 255, 255, 0.1)",
          }}
        >
          ← All countries
        </button>

        {/* Bottom content */}
        <div
          className="absolute inset-x-0 bottom-0 p-10"
          style={{ zIndex: 10 }}
        >
          <div
            className="mb-4 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 backdrop-blur"
            style={{
              background: "rgba(0, 0, 0, 0.35)",
              border: "0.5px solid rgba(6, 182, 212, 0.4)",
            }}
          >
            <span aria-hidden>{country.flag}</span>
            <span className="text-[11px] font-medium uppercase tracking-wider text-[#06B6D4]">
              {country.label}
            </span>
          </div>
          <h2
            className="max-w-md text-[28px] font-medium leading-tight text-white"
            style={{ letterSpacing: "-0.02em" }}
          >
            {country.headline}
          </h2>
          <p className="mt-2 max-w-sm text-[13px] text-white/75">{country.sub}</p>
        </div>
      </div>

      {/* Right — sign-in / sign-up */}
      <div className="flex min-h-screen flex-col justify-center bg-[#050507] px-9 py-10">
        <div className="mx-auto w-full max-w-sm">
          <div className="mb-6 flex items-center gap-3">
            <Logo size="sm" showText variant="white" />
            <span className="text-[11px] text-gray-500">{country.panelLabel}</span>
          </div>

          <h1 className="text-[22px] font-medium text-white">{heading.title}</h1>
          <p className="mt-1 text-[13px] text-gray-500">{heading.sub}</p>

          {/* Tab switcher */}
          <div
            className="mb-5 mt-5 flex rounded-lg p-[3px]"
            style={{ background: "#111118", border: "0.5px solid #1F2937" }}
          >
            <button
              type="button"
              onClick={() => setTab("signin")}
              className={`flex-1 rounded-md px-3 py-2 text-xs font-medium transition ${
                tab === "signin"
                  ? "bg-[#3B82F6] text-white shadow-sm"
                  : "bg-transparent text-gray-400 hover:text-white"
              }`}
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={() => setTab("signup")}
              className={`flex-1 rounded-md px-3 py-2 text-xs font-medium transition ${
                tab === "signup"
                  ? "bg-[#3B82F6] text-white shadow-sm"
                  : "bg-transparent text-gray-400 hover:text-white"
              }`}
            >
              Create account
            </button>
          </div>

          {tab === "signin" ? (
            <SignInForm submitLabel={country.submitLabel} onSuccess={handleAuthSuccess} />
          ) : (
            <SignUpForm onSuccess={handleAuthSuccess} />
          )}

          <p className="mt-5 text-center text-[10px] leading-relaxed text-gray-600">
            By continuing, you agree to our Terms of Service and Privacy Policy.
          </p>
        </div>
      </div>
    </div>
  )
}
