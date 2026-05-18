import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import api from "@/lib/axios"

export const getWallet = () => api.get("/wallet").then((r) => r.data)
export const topupWallet = (amount) =>
  api.post("/wallet/topup/mock", { amount }).then((r) => r.data)

export const useWalletQuery = (options = {}) =>
  useQuery({
    queryKey: ["wallet"],
    queryFn: getWallet,
    ...options,
  })

export const useTopupMutation = (options = {}) => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: topupWallet,
    onSuccess: (...args) => {
      qc.invalidateQueries({ queryKey: ["wallet"] })
      options.onSuccess?.(...args)
    },
    ...options,
  })
}
