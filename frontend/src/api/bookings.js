import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import api from "@/lib/axios"

export const getBookings = (params) =>
  api.get("/bookings", { params }).then((r) => r.data)

// Loop pages with max limit to grab all matching bookings for the current agent.
export async function fetchAllUserBookings(filters = {}) {
  const limit = 100
  let page = 1
  const all = []
  // hard cap to avoid infinite loops on misbehaving backends
  while (page <= 200) {
    const data = await getBookings({ ...filters, page, limit })
    const list = data?.bookings ?? []
    all.push(...list)
    const totalPages = data?.pagination?.totalPages ?? 1
    if (page >= totalPages) break
    page += 1
  }
  return all
}

export const getBookingById = (id) =>
  api.get(`/bookings/${id}`).then((r) => r.data)

export const createBooking = (data) =>
  api.post("/bookings", data).then((r) => r.data)

export const cancelBooking = ({ id, reason }) =>
  api.post(`/bookings/${id}/cancel`, { reason }).then((r) => r.data)

export const fileComplaint = ({ id, reason, suggestedAmount }) =>
  api
    .post(`/bookings/${id}/complaint`, { reason, suggestedAmount })
    .then((r) => r.data)

export const useBookingsQuery = (params = {}, options = {}) =>
  useQuery({
    queryKey: ["bookings", params],
    queryFn: () => getBookings(params),
    ...options,
  })

export const useBookingQuery = (id, options = {}) =>
  useQuery({
    queryKey: ["bookings", id],
    queryFn: () => getBookingById(id),
    enabled: !!id,
    ...options,
  })

export const useCreateBookingMutation = (options = {}) => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: createBooking,
    onSuccess: (...args) => {
      qc.invalidateQueries({ queryKey: ["bookings"] })
      qc.invalidateQueries({ queryKey: ["wallet"] })
      options.onSuccess?.(...args)
    },
    ...options,
  })
}

export const useCancelBookingMutation = (options = {}) => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: cancelBooking,
    onSuccess: (data, variables, ...rest) => {
      qc.invalidateQueries({ queryKey: ["bookings"] })
      qc.invalidateQueries({ queryKey: ["bookings", variables.id] })
      qc.invalidateQueries({ queryKey: ["wallet"] })
      options.onSuccess?.(data, variables, ...rest)
    },
    ...options,
  })
}

export const useComplaintMutation = (options = {}) => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: fileComplaint,
    onSuccess: (data, variables, ...rest) => {
      qc.invalidateQueries({ queryKey: ["bookings"] })
      qc.invalidateQueries({ queryKey: ["bookings", variables.id] })
      qc.invalidateQueries({ queryKey: ["wallet"] })
      options.onSuccess?.(data, variables, ...rest)
    },
    ...options,
  })
}
