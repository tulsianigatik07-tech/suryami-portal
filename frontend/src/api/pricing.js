import { useQuery } from "@tanstack/react-query"
import api from "@/lib/axios"

export const calculatePrice = (data) =>
  api.post("/pricing/calculate-price", data).then((r) => r.data)

export const usePriceQuery = (data, enabled = true) =>
  useQuery({
    queryKey: ["price", data],
    queryFn: () => calculatePrice(data),
    enabled,
    retry: false,
    staleTime: 30_000,
  })
