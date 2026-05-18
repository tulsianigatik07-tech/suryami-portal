import { create } from "zustand"
import { persist, createJSONStorage } from "zustand/middleware"

export const useCurrencyStore = create(
  persist(
    (set) => ({
      currency: "AED",
      setCurrency: (currency) => set({ currency }),
      toggleCurrency: () =>
        set((state) => ({ currency: state.currency === "AED" ? "USD" : "AED" })),
    }),
    {
      name: "suryami-currency",
      storage: createJSONStorage(() => localStorage),
    }
  )
)
