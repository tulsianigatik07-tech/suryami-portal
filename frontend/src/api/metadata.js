import { useMutation, useQuery } from "@tanstack/react-query"
import api from "@/lib/axios"

const META_STALE_MS = 1000 * 60 * 30

export function useZonesQuery() {
  return useQuery({
    queryKey: ["zones"],
    queryFn: () => api.get("/zones").then((r) => r.data),
    staleTime: META_STALE_MS,
  })
}

export function useVehiclesQuery() {
  return useQuery({
    queryKey: ["vehicles"],
    queryFn: () => api.get("/vehicles").then((r) => r.data),
    staleTime: META_STALE_MS,
  })
}

export function usePackagesQuery() {
  return useQuery({
    queryKey: ["packages"],
    queryFn: () => api.get("/packages").then((r) => r.data),
    staleTime: META_STALE_MS,
  })
}

export function useRouteMatrixQuery(fromZoneId, toZoneId) {
  return useQuery({
    queryKey: ["route-matrix", fromZoneId, toZoneId],
    queryFn: () =>
      api
        .get("/pricing/route-matrix", { params: { fromZoneId, toZoneId } })
        .then((r) => r.data),
    enabled: !!(fromZoneId && toZoneId && fromZoneId !== toZoneId),
    staleTime: 1000 * 60 * 5,
  })
}

export function usePackageMatrixQuery(packageId) {
  return useQuery({
    queryKey: ["package-matrix", packageId],
    queryFn: () =>
      api
        .get("/pricing/package-matrix", { params: { packageId } })
        .then((r) => r.data),
    enabled: !!packageId,
    staleTime: 1000 * 60 * 5,
  })
}
export function useMatchZoneMutation() {
  return useMutation({
    mutationFn: ({ lat, lng, placeName }) =>
      api
        .post("/zones/match", { lat, lng, placeName })
        .then((r) => r.data),
  })
}