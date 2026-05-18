import { useMutation } from "@tanstack/react-query"
import api from "@/lib/axios"

export const authApi = {
  login: (credentials) => api.post("/auth/login", credentials).then((r) => r.data),
  signup: (data) => api.post("/auth/signup", data).then((r) => r.data),
  me: () => api.get("/auth/me").then((r) => r.data),
  forgotPassword: (data) => api.post("/auth/forgot-password", data).then((r) => r.data),
  verifyOtp: (data) => api.post("/auth/verify-otp", data).then((r) => r.data),
  resetPassword: (data) => api.post("/auth/reset-password", data).then((r) => r.data),
}

export const useLoginMutation = (options = {}) =>
  useMutation({
    mutationFn: authApi.login,
    ...options,
  })

export const useSignupMutation = (options = {}) =>
  useMutation({
    mutationFn: authApi.signup,
    ...options,
  })

export const useForgotPasswordMutation = (options = {}) =>
  useMutation({
    mutationFn: authApi.forgotPassword,
    ...options,
  })

export const useVerifyOtpMutation = (options = {}) =>
  useMutation({
    mutationFn: authApi.verifyOtp,
    ...options,
  })

export const useResetPasswordMutation = (options = {}) =>
  useMutation({
    mutationFn: authApi.resetPassword,
    ...options,
  })
