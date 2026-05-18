import { useEffect, useState } from "react"
import toast from "react-hot-toast"
import {
  useForgotPasswordMutation,
  useVerifyOtpMutation,
  useResetPasswordMutation,
} from "@/api/auth"

function Field({ label, children }) {
  return (
    <div>
      <label className="mb-1.5 block text-[11px] font-medium uppercase tracking-wider text-gray-400">
        {label}
      </label>
      {children}
    </div>
  )
}

function Input(props) {
  return (
    <input
      {...props}
      className="w-full rounded-lg border border-[#1F2937] bg-[#111118] px-3 py-2.5 text-sm text-white placeholder:text-gray-600 outline-none focus:border-[#3B82F6] focus:ring-1 focus:ring-[#3B82F6]"
    />
  )
}

function PrimaryButton({ children, disabled, onClick, type = "button" }) {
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

export default function ForgotPasswordModal({ open, onClose, defaultEmail = "" }) {
  const [step, setStep] = useState("email")
  const [email, setEmail] = useState(defaultEmail)
  const [code, setCode] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")

  useEffect(() => {
    if (open) {
      setStep("email")
      setEmail(defaultEmail)
      setCode("")
      setNewPassword("")
      setConfirmPassword("")
    }
  }, [open, defaultEmail])

  const forgotMutation = useForgotPasswordMutation({
    onSuccess: () => {
      toast.success("If an account exists, a code has been sent.")
      setStep("otp")
    },
    onError: (err) =>
      toast.error(err.response?.data?.error || "Could not send code"),
  })

  const verifyMutation = useVerifyOtpMutation({
    onSuccess: () => {
      toast.success("Code verified")
      setStep("reset")
    },
    onError: (err) =>
      toast.error(err.response?.data?.error || "Invalid code"),
  })

  const resetMutation = useResetPasswordMutation({
    onSuccess: () => {
      toast.success("Password reset. Sign in with your new password.")
      onClose()
    },
    onError: (err) =>
      toast.error(err.response?.data?.error || "Reset failed"),
  })

  if (!open) return null

  const submitEmail = (e) => {
    e.preventDefault()
    if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
      toast.error("Enter a valid email")
      return
    }
    forgotMutation.mutate({ email })
  }

  const submitOtp = (e) => {
    e.preventDefault()
    if (!/^\d{6}$/.test(code)) {
      toast.error("Code must be 6 digits")
      return
    }
    verifyMutation.mutate({ email, code })
  }

  const submitReset = (e) => {
    e.preventDefault()
    if (newPassword.length < 6) {
      toast.error("Password must be at least 6 characters")
      return
    }
    if (newPassword !== confirmPassword) {
      toast.error("Passwords do not match")
      return
    }
    resetMutation.mutate({ email, code, newPassword })
  }

  const resend = () => forgotMutation.mutate({ email })

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: "rgba(0,0,0,0.7)" }}
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-xl border border-[#1F2937] bg-[#0b0b10] p-6 text-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-5 flex items-start justify-between">
          <div>
            <h2 className="text-[18px] font-medium">
              {step === "email" && "Reset password"}
              {step === "otp" && "Enter verification code"}
              {step === "reset" && "Choose a new password"}
            </h2>
            <p className="mt-1 text-[12px] text-gray-500">
              {step === "email" &&
                "We'll email you a 6-digit code to reset your password."}
              {step === "otp" && `Code sent to ${email}. Expires in 10 minutes.`}
              {step === "reset" && "Use at least 6 characters."}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-gray-500 hover:text-white"
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        {step === "email" && (
          <form onSubmit={submitEmail} className="space-y-4">
            <Field label="Email address">
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@agency.com"
                autoComplete="email"
                autoFocus
              />
            </Field>
            <PrimaryButton type="submit" disabled={forgotMutation.isPending}>
              {forgotMutation.isPending ? "Sending…" : "Send code"}
            </PrimaryButton>
          </form>
        )}

        {step === "otp" && (
          <form onSubmit={submitOtp} className="space-y-4">
            <Field label="6-digit code">
              <Input
                inputMode="numeric"
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                placeholder="123456"
                autoFocus
              />
            </Field>
            <PrimaryButton type="submit" disabled={verifyMutation.isPending}>
              {verifyMutation.isPending ? "Verifying…" : "Verify code"}
            </PrimaryButton>
            <div className="flex justify-between text-[11px]">
              <button
                type="button"
                className="text-gray-500 hover:text-white"
                onClick={() => setStep("email")}
              >
                ← Change email
              </button>
              <button
                type="button"
                className="text-[#06B6D4] hover:underline disabled:opacity-50"
                onClick={resend}
                disabled={forgotMutation.isPending}
              >
                Resend code
              </button>
            </div>
          </form>
        )}

        {step === "reset" && (
          <form onSubmit={submitReset} className="space-y-4">
            <Field label="New password">
              <Input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="At least 6 characters"
                autoComplete="new-password"
                autoFocus
              />
            </Field>
            <Field label="Confirm password">
              <Input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
                autoComplete="new-password"
              />
            </Field>
            <PrimaryButton type="submit" disabled={resetMutation.isPending}>
              {resetMutation.isPending ? "Resetting…" : "Reset password"}
            </PrimaryButton>
          </form>
        )}
      </div>
    </div>
  )
}
