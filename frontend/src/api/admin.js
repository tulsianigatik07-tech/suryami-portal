import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import api from "@/lib/axios"

// ─── Bookings ─────────────────────────────────────────────────────────────

export const getAdminBookings = (params) =>
  api.get("/admin/bookings", { params }).then((r) => r.data)

// Page through every match for export / bulk ops. NOT a hook — call from event handlers.
export async function fetchAllAdminBookings(filters = {}) {
  const PAGE_SIZE = 100
  let page = 1
  const all = []
  // First call sets totalPages
  while (true) {
    const data = await getAdminBookings({ ...filters, page, limit: PAGE_SIZE })
    const batch = data?.bookings ?? []
    all.push(...batch)
    const totalPages = data?.pagination?.totalPages ?? 1
    if (page >= totalPages || batch.length === 0) break
    page += 1
  }
  return all
}

export const getAdminBookingById = (id) =>
  api.get(`/admin/bookings/${id}`).then((r) => r.data)

export const confirmBooking = (id, data = {}) =>
  api.patch(`/admin/bookings/${id}/confirm`, data).then((r) => r.data)

export const startBooking = (id, data = {}) =>
  api.patch(`/admin/bookings/${id}/start`, data).then((r) => r.data)

export const completeBooking = (id, data = {}) =>
  api.patch(`/admin/bookings/${id}/complete`, data).then((r) => r.data)

export const companyCancelBooking = (id, data) =>
  api.post(`/admin/bookings/${id}/company-cancel`, data).then((r) => r.data)

// ─── Refunds ──────────────────────────────────────────────────────────────

export const getAdminRefunds = (params) =>
  api.get("/admin/refunds", { params }).then((r) => r.data)

export async function fetchAllAdminRefunds(filters = {}) {
  const PAGE_SIZE = 100
  let page = 1
  const all = []
  while (true) {
    const data = await getAdminRefunds({ ...filters, page, limit: PAGE_SIZE })
    const batch = data?.refunds ?? []
    all.push(...batch)
    const totalPages = data?.pagination?.totalPages ?? 1
    if (page >= totalPages || batch.length === 0) break
    page += 1
  }
  return all
}

export const getAdminRefundById = (id) =>
  api.get(`/admin/refunds/${id}`).then((r) => r.data)

export const approveRefund = (id, data = {}) =>
  api.patch(`/admin/refunds/${id}/approve`, data).then((r) => r.data)

export const rejectRefund = (id, data) =>
  api.patch(`/admin/refunds/${id}/reject`, data).then((r) => r.data)

// ─── Hooks: Bookings ──────────────────────────────────────────────────────

export const useAdminBookingsQuery = (params = {}, options = {}) =>
  useQuery({
    queryKey: ["admin", "bookings", params],
    queryFn: () => getAdminBookings(params),
    ...options,
  })

export const useAdminBookingQuery = (id, options = {}) =>
  useQuery({
    queryKey: ["admin", "bookings", id],
    queryFn: () => getAdminBookingById(id),
    enabled: !!id,
    ...options,
  })

const buildLifecycleHook = (mutationFn) => (options = {}) => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }) => mutationFn(id, data),
    onSuccess: (data, variables, ...rest) => {
      qc.invalidateQueries({ queryKey: ["admin", "bookings"] })
      qc.invalidateQueries({ queryKey: ["admin", "bookings", variables.id] })
      options.onSuccess?.(data, variables, ...rest)
    },
    ...options,
  })
}

export const useConfirmBookingMutation = buildLifecycleHook(confirmBooking)
export const useStartBookingMutation = buildLifecycleHook(startBooking)
export const useCompleteBookingMutation = buildLifecycleHook(completeBooking)

export const useCompanyCancelMutation = (options = {}) => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }) => companyCancelBooking(id, data),
    onSuccess: (data, variables, ...rest) => {
      qc.invalidateQueries({ queryKey: ["admin", "bookings"] })
      qc.invalidateQueries({ queryKey: ["admin", "bookings", variables.id] })
      qc.invalidateQueries({ queryKey: ["admin", "refunds"] })
      qc.invalidateQueries({ queryKey: ["wallet"] })
      options.onSuccess?.(data, variables, ...rest)
    },
    ...options,
  })
}

// ─── Hooks: Refunds ───────────────────────────────────────────────────────

export const useAdminRefundsQuery = (params = {}, options = {}) =>
  useQuery({
    queryKey: ["admin", "refunds", params],
    queryFn: () => getAdminRefunds(params),
    ...options,
  })

export const useAdminRefundQuery = (id, options = {}) =>
  useQuery({
    queryKey: ["admin", "refunds", id],
    queryFn: () => getAdminRefundById(id),
    enabled: !!id,
    ...options,
  })

const buildRefundDecisionHook = (mutationFn) => (options = {}) => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }) => mutationFn(id, data),
    onSuccess: (data, variables, ...rest) => {
      qc.invalidateQueries({ queryKey: ["admin", "refunds"] })
      qc.invalidateQueries({ queryKey: ["admin", "refunds", variables.id] })
      qc.invalidateQueries({ queryKey: ["admin", "bookings"] })
      qc.invalidateQueries({ queryKey: ["wallet"] })
      options.onSuccess?.(data, variables, ...rest)
    },
    ...options,
  })
}

export const useApproveRefundMutation = buildRefundDecisionHook(approveRefund)
export const useRejectRefundMutation = buildRefundDecisionHook(rejectRefund)

// ─── Zones ────────────────────────────────────────────────────────────────

export const getAdminZones = () =>
  api.get("/admin/zones").then((r) => r.data)

export const getAdminZoneById = (id) =>
  api.get(`/admin/zones/${id}`).then((r) => r.data)

export const updateAdminZone = (id, data) =>
  api.patch(`/admin/zones/${id}`, data).then((r) => r.data)

export const updateAdminZonePricing = (id, data) =>
  api.patch(`/admin/zones/${id}/pricing`, data).then((r) => r.data)

export const useAdminZonesQuery = (options = {}) =>
  useQuery({
    queryKey: ["admin", "zones"],
    queryFn: getAdminZones,
    ...options,
  })

export const useAdminZoneQuery = (id, options = {}) =>
  useQuery({
    queryKey: ["admin", "zones", id],
    queryFn: () => getAdminZoneById(id),
    enabled: !!id,
    ...options,
  })

export const useUpdateAdminZoneMutation = (options = {}) => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }) => updateAdminZone(id, data),
    onSuccess: (data, variables, ...rest) => {
      qc.invalidateQueries({ queryKey: ["admin", "zones"] })
      qc.invalidateQueries({ queryKey: ["admin", "zones", variables.id] })
      options.onSuccess?.(data, variables, ...rest)
    },
    ...options,
  })
}

// ─── Vehicles (admin) ─────────────────────────────────────────────────────

export const updateAdminVehicle = (id, data) =>
  api.patch(`/admin/vehicles/${id}`, data).then((r) => r.data)

export const useUpdateAdminVehicleMutation = (options = {}) => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }) => updateAdminVehicle(id, data),
    onSuccess: (data, variables, ...rest) => {
      qc.invalidateQueries({ queryKey: ["vehicles"] })
      qc.invalidateQueries({ queryKey: ["admin", "zones"] })
      qc.invalidateQueries({ queryKey: ["route-matrix"] })
      qc.invalidateQueries({ queryKey: ["package-matrix"] })
      options.onSuccess?.(data, variables, ...rest)
    },
    ...options,
  })
}

export const useUpdateAdminZonePricingMutation = (options = {}) => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }) => updateAdminZonePricing(id, data),
    onSuccess: (data, variables, ...rest) => {
      qc.invalidateQueries({ queryKey: ["admin", "zones"] })
      qc.invalidateQueries({ queryKey: ["admin", "zones", variables.id] })
      options.onSuccess?.(data, variables, ...rest)
    },
    ...options,
  })
}
