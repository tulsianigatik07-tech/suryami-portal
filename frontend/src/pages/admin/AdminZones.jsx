import { useEffect, useMemo, useState } from "react"
import { useQueryClient } from "@tanstack/react-query"
import toast from "react-hot-toast"
import { Loader2, MapPin, Save, Eye, EyeOff, Palette } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Skeleton } from "@/components/ui/skeleton"
import MapboxZoneMap from "@/components/admin/MapboxZoneMap"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { COUNTRIES, findCountry, findCity } from "@/lib/countriesCities"
import {
  useAdminZonesQuery,
  useAdminZoneQuery,
  useUpdateAdminZoneMutation,
  useUpdateAdminZonePricingMutation,
  useUpdateAdminVehicleMutation,
} from "@/api/admin"
import { useVehiclesQuery } from "@/api/metadata"

function SectionHeader({ children }) {
  return (
    <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
      {children}
    </div>
  )
}

function buildFormState(zone) {
  return {
    name: zone?.name ?? "",
    description: zone?.description ?? "",
    isActive: zone?.isActive ?? true,
    specialNotes: zone?.specialNotes ?? "",
  }
}

const CIRCLE_COLORS = [
  "#378ADD",
  "#1D9E75",
  "#D85A30",
  "#7F77DD",
  "#EF9F27",
  "#D4537E",
  "#888780",
  "#534AB7",
]

function arrivalPriceFor(zone, vehicleId) {
  if (!zone?.routesTo) return null
  const route = zone.routesTo.find(
    (r) => r.vehicleId === vehicleId && r.fromZone?.isAirport
  )
  return route ? { id: route.id, priceAED: route.priceAED } : null
}

export default function AdminZones() {
  const qc = useQueryClient()
  const zonesQuery = useAdminZonesQuery()
  const vehiclesQuery = useVehiclesQuery()

  const zones = zonesQuery.data ?? []
  const vehicles = vehiclesQuery.data ?? []

  const [circleDrafts, setCircleDrafts] = useState({})
  const [hiddenPolygonIds, setHiddenPolygonIds] = useState(() => new Set())

  const mergedZones = useMemo(
    () =>
      zones.map((z) => {
        const draft = circleDrafts[z.id]
        const polygonHidden = hiddenPolygonIds.has(z.id)
        if (!draft && !polygonHidden) return z
        const next = { ...z }
        if (draft?.circleRadius != null) next.circleRadius = draft.circleRadius
        if (draft?.circleHidden != null) next.circleHidden = draft.circleHidden
        if (polygonHidden) next.polygon = null
        return next
      }),
    [zones, circleDrafts, hiddenPolygonIds]
  )

  const [selectedZoneId, setSelectedZoneId] = useState(null)
  const zoneDetailQuery = useAdminZoneQuery(selectedZoneId)
  const selectedZone = zoneDetailQuery.data

  const mergedSelectedZone = useMemo(() => {
    if (!selectedZone) return null
    const draft = circleDrafts[selectedZone.id]
    if (!draft) return selectedZone
    const next = { ...selectedZone }
    if (draft.circleRadius != null) next.circleRadius = draft.circleRadius
    if (draft.circleHidden != null) next.circleHidden = draft.circleHidden
    return next
  }, [selectedZone, circleDrafts])

  const hiddenZones = useMemo(
    () => mergedZones.filter((z) => z.circleHidden),
    [mergedZones]
  )
  const [hiddenPanelOpen, setHiddenPanelOpen] = useState(false)

  const [hiddenPolygonPanelOpen, setHiddenPolygonPanelOpen] = useState(false)
  const [deletePolygonZoneId, setDeletePolygonZoneId] = useState(null)

  const hiddenPolygonZones = useMemo(
    () => zones.filter((z) => hiddenPolygonIds.has(z.id)),
    [zones, hiddenPolygonIds]
  )

  const [form, setForm] = useState(buildFormState(null))
  const [priceDrafts, setPriceDrafts] = useState({})
  const [nameDrafts, setNameDrafts] = useState({})
  const [countryCode, setCountryCode] = useState("")
  const [cityId, setCityId] = useState("")
  const [flyTo, setFlyTo] = useState(null)
  const [polygonColor, setPolygonColor] = useState(CIRCLE_COLORS[1])

  const selectedCountry = countryCode ? findCountry(countryCode) : null
  const cityOptions = selectedCountry?.cities ?? []

  const handleCountryChange = (code) => {
    setCountryCode(code)
    setCityId("")
    const country = findCountry(code)
    if (country) {
      setFlyTo({ ...country.center, key: `country-${code}-${Date.now()}` })
    }
  }

  const handleCityChange = (id) => {
    setCityId(id)
    const city = findCity(countryCode, id)
    if (city) {
      setFlyTo({
        lng: city.lng,
        lat: city.lat,
        zoom: city.zoom,
        key: `city-${id}-${Date.now()}`,
      })
    }
  }

  useEffect(() => {
    setForm(buildFormState(selectedZone))
    setPriceDrafts({})
  }, [selectedZone?.id])

  const updateZone = useUpdateAdminZoneMutation({
    onSuccess: () => toast.success("Zone updated"),
    onError: (err) =>
      toast.error(err?.response?.data?.error || "Failed to update zone"),
  })

  const updatePricing = useUpdateAdminZonePricingMutation({
    onSuccess: () => toast.success("Price updated"),
    onError: (err) =>
      toast.error(err?.response?.data?.error || "Failed to update price"),
  })

  const updateVehicle = useUpdateAdminVehicleMutation({
    onSuccess: (data, variables) => {
      toast.success("Vehicle name updated")
      setNameDrafts((d) => {
        const next = { ...d }
        delete next[variables.id]
        return next
      })
    },
    onError: (err) =>
      toast.error(err?.response?.data?.error || "Failed to update vehicle"),
  })

  const polygonStatus = useMemo(() => {
    const poly = selectedZone?.polygon
    if (!poly) return "Not drawn"
    try {
      const ring = Array.isArray(poly[0]) && Array.isArray(poly[0][0]) ? poly[0] : poly
      return `${ring.length} points`
    } catch {
      return "Invalid"
    }
  }, [selectedZone?.polygon])

  const handleSave = () => {
    if (!selectedZoneId) return
    const payload = {}
    if (form.name !== (selectedZone?.name ?? "")) payload.name = form.name
    if (form.description !== (selectedZone?.description ?? ""))
      payload.description = form.description
    if (form.isActive !== (selectedZone?.isActive ?? true))
      payload.isActive = form.isActive
    if (form.specialNotes !== (selectedZone?.specialNotes ?? ""))
      payload.specialNotes = form.specialNotes
    if (Object.keys(payload).length === 0) {
      toast("No changes to save", { icon: "ℹ️" })
      return
    }
    updateZone.mutate({ id: selectedZoneId, data: payload })
  }

  const handlePolygonDrawn = (zoneId, coordinates) => {
    if (!zoneId) return
    const color = polygonColor
    const patch = { polygon: coordinates, polygonColor: color }
    const prevList = qc.getQueryData(["admin", "zones"])
    const prevDetail = qc.getQueryData(["admin", "zones", zoneId])
    qc.setQueryData(["admin", "zones"], (old) =>
      Array.isArray(old)
        ? old.map((z) => (z.id === zoneId ? { ...z, ...patch } : z))
        : old
    )
    qc.setQueryData(["admin", "zones", zoneId], (old) =>
      old ? { ...old, ...patch } : old
    )
    updateZone.mutate(
      { id: zoneId, data: patch },
      {
        onSuccess: (data) => {
          qc.setQueryData(["admin", "zones"], (old) =>
            Array.isArray(old)
              ? old.map((z) => (z.id === zoneId ? { ...z, ...patch, ...(data || {}) } : z))
              : old
          )
          qc.setQueryData(["admin", "zones", zoneId], (old) =>
            old ? { ...old, ...patch, ...(data || {}) } : old
          )
          toast.success("Polygon saved")
        },
        onError: (err) => {
          qc.setQueryData(["admin", "zones"], prevList)
          qc.setQueryData(["admin", "zones", zoneId], prevDetail)
          toast.error(err?.response?.data?.error || "Failed to save polygon")
        },
      }
    )
  }

  const handleDeletePolygonRequest = (zoneId) => {
    if (!zoneId) return
    setDeletePolygonZoneId(zoneId)
  }

  const confirmDeletePolygonYes = () => {
    const zoneId = deletePolygonZoneId
    if (!zoneId) return
    const patch = { polygon: null, polygonColor: null }
    const prevList = qc.getQueryData(["admin", "zones"])
    const prevDetail = qc.getQueryData(["admin", "zones", zoneId])
    qc.setQueryData(["admin", "zones"], (old) =>
      Array.isArray(old)
        ? old.map((z) => (z.id === zoneId ? { ...z, ...patch } : z))
        : old
    )
    qc.setQueryData(["admin", "zones", zoneId], (old) =>
      old ? { ...old, ...patch } : old
    )
    setDeletePolygonZoneId(null)
    updateZone.mutate(
      { id: zoneId, data: patch },
      {
        onSuccess: (data) => {
          qc.setQueryData(["admin", "zones"], (old) =>
            Array.isArray(old)
              ? old.map((z) => (z.id === zoneId ? { ...z, ...patch, ...(data || {}) } : z))
              : old
          )
          qc.setQueryData(["admin", "zones", zoneId], (old) =>
            old ? { ...old, ...patch, ...(data || {}) } : old
          )
          toast.success("Polygon deleted")
        },
        onError: (err) => {
          qc.setQueryData(["admin", "zones"], prevList)
          qc.setQueryData(["admin", "zones", zoneId], prevDetail)
          toast.error(err?.response?.data?.error || "Failed to delete polygon")
        },
      }
    )
  }

  const confirmDeletePolygonNo = () => {
    const zoneId = deletePolygonZoneId
    if (!zoneId) return
    setHiddenPolygonIds((s) => {
      const next = new Set(s)
      next.add(zoneId)
      return next
    })
    setDeletePolygonZoneId(null)
  }

  const restorePolygon = (zoneId) => {
    setHiddenPolygonIds((s) => {
      const next = new Set(s)
      next.delete(zoneId)
      return next
    })
  }

  const handleNameBlur = (vehicle) => {
    const draft = nameDrafts[vehicle.id]
    if (draft === undefined) return
    const next = draft.trim()
    if (!next || next === vehicle.name) {
      setNameDrafts((d) => {
        const copy = { ...d }
        delete copy[vehicle.id]
        return copy
      })
      return
    }
    updateVehicle.mutate({ id: vehicle.id, data: { name: next } })
  }

  const handleCircleUpdate = (zoneId, partial) => {
    if (!zoneId) return
    if (partial.circleHidden != null) {
      setCircleDrafts((d) => ({
        ...d,
        [zoneId]: { ...d[zoneId], circleHidden: partial.circleHidden },
      }))
    }
    updateZone.mutate(
      { id: zoneId, data: partial },
      {
        onSuccess: (data) => {
          qc.setQueryData(["admin", "zones"], (old) => {
            if (!Array.isArray(old)) return old
            return old.map((z) => (z.id === zoneId ? { ...z, ...partial, ...(data || {}) } : z))
          })
          qc.setQueryData(["admin", "zones", zoneId], (old) =>
            old ? { ...old, ...partial, ...(data || {}) } : old
          )
          setCircleDrafts((d) => {
            const next = { ...d }
            delete next[zoneId]
            return next
          })
          toast.success("Circle updated")
        },
        onError: (err) => {
          setCircleDrafts((d) => {
            const next = { ...d }
            delete next[zoneId]
            return next
          })
          toast.error(err?.response?.data?.error || "Failed to update circle")
        },
      }
    )
  }

  const handlePriceBlur = (vehicleId) => {
    const draft = priceDrafts[vehicleId]
    if (draft === undefined || draft === "") return
    const numeric = Number(draft)
    if (!Number.isFinite(numeric) || numeric < 0) {
      toast.error("Invalid price")
      return
    }
    const current = arrivalPriceFor(selectedZone, vehicleId)
    if (current && current.priceAED === numeric) return
    updatePricing.mutate({
      id: selectedZoneId,
      data: { vehicleId, priceAED: numeric, direction: "ARRIVAL" },
    })
  }

  return (
    <div className="space-y-4 p-4 md:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Manage Service Zones</h1>
          <p className="text-sm text-muted-foreground">
            Click a zone marker on the map to edit its details and pricing.
          </p>
        </div>
        <Badge variant="outline" className="self-start text-sm">
          {zonesQuery.isLoading ? "Loading…" : `${zones.length} zones`}
        </Badge>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_360px]">
        {/* Map */}
        <Card className="overflow-hidden">
          <CardContent className="space-y-3 p-3">
            <div className="grid gap-2 sm:grid-cols-2">
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-600">
                  Country
                </label>
                <Select value={countryCode || undefined} onValueChange={handleCountryChange}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select country">
                      {selectedCountry ? (
                        <span className="flex items-center gap-2">
                          <span className="text-base leading-none">
                            {selectedCountry.flag}
                          </span>
                          <span>{selectedCountry.name}</span>
                        </span>
                      ) : null}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {COUNTRIES.map((c) => (
                      <SelectItem key={c.code} value={c.code}>
                        <span className="flex items-center gap-2">
                          <span className="text-base leading-none">{c.flag}</span>
                          <span>{c.name}</span>
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-600">City</label>
                <Select
                  value={cityId || undefined}
                  onValueChange={handleCityChange}
                  disabled={!countryCode}
                >
                  <SelectTrigger>
                    <SelectValue
                      placeholder={
                        countryCode ? "Select city" : "Select country first"
                      }
                    />
                  </SelectTrigger>
                  <SelectContent>
                    {cityOptions.map((city) => (
                      <SelectItem key={city.id} value={city.id}>
                        {city.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="relative h-[500px] w-full">
              {zonesQuery.isLoading ? (
                <Skeleton className="h-full w-full" />
              ) : (
                <>
                  <MapboxZoneMap
                    zones={mergedZones}
                    selectedZoneId={selectedZoneId}
                    onZoneClick={setSelectedZoneId}
                    onPolygonDrawn={handlePolygonDrawn}
                    onDeletePolygonRequest={handleDeletePolygonRequest}
                    flyTo={flyTo}
                    polygonColor={polygonColor}
                    dataUpdatedAt={zonesQuery.dataUpdatedAt}
                  />

                  <div className="pointer-events-auto absolute left-[60px] top-2 z-10 flex flex-col gap-1.5 rounded-md border border-slate-200 bg-white/95 p-2 shadow-sm backdrop-blur">
                    <div className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                      <Palette className="h-3 w-3" />
                      Polygon color
                    </div>
                    <div className="flex gap-1">
                      {CIRCLE_COLORS.map((color) => (
                        <button
                          key={color}
                          type="button"
                          onClick={() => setPolygonColor(color)}
                          className={`h-5 w-5 rounded-md border transition ${
                            polygonColor === color
                              ? "border-slate-900 ring-2 ring-slate-900 ring-offset-1"
                              : "border-slate-300 hover:border-slate-500"
                          }`}
                          style={{ backgroundColor: color }}
                          aria-label={`Select polygon color ${color}`}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="pointer-events-auto absolute left-[60px] top-[88px] z-10 flex flex-col gap-1.5">
                    <button
                      type="button"
                      onClick={() => setHiddenPanelOpen((o) => !o)}
                      className="flex items-center gap-1.5 rounded-md border border-slate-200 bg-white/95 px-2 py-1.5 text-xs font-medium text-slate-700 shadow-sm backdrop-blur hover:bg-slate-50"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Hidden ({hiddenZones.length})
                    </button>
                    {hiddenPanelOpen && (
                      <div className="max-h-[280px] w-[220px] overflow-y-auto rounded-md border border-slate-200 bg-white/95 p-2 shadow-md backdrop-blur">
                        <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                          Hidden zones
                        </div>
                        {hiddenZones.length === 0 ? (
                          <p className="px-1 py-2 text-xs text-slate-500">
                            No hidden zones.
                          </p>
                        ) : (
                          <ul className="space-y-1">
                            {hiddenZones.map((z) => (
                              <li
                                key={z.id}
                                className="flex items-center justify-between gap-2 rounded border border-slate-100 px-2 py-1"
                              >
                                <span className="truncate text-xs text-slate-800">
                                  {z.name}
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleCircleUpdate(z.id, { circleHidden: false })
                                  }
                                  className="flex items-center gap-1 rounded border border-slate-300 px-1.5 py-0.5 text-[11px] text-slate-700 hover:bg-slate-50"
                                >
                                  <Eye className="h-3 w-3" />
                                  Show
                                </button>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => setHiddenPolygonPanelOpen((o) => !o)}
                      className="flex items-center gap-1.5 rounded-md border border-slate-200 bg-white/95 px-2 py-1.5 text-xs font-medium text-slate-700 shadow-sm backdrop-blur hover:bg-slate-50"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Hidden polygons ({hiddenPolygonZones.length})
                    </button>
                    {hiddenPolygonPanelOpen && (
                      <div className="max-h-[280px] w-[220px] overflow-y-auto rounded-md border border-slate-200 bg-white/95 p-2 shadow-md backdrop-blur">
                        <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                          Hidden polygons
                        </div>
                        {hiddenPolygonZones.length === 0 ? (
                          <p className="px-1 py-2 text-xs text-slate-500">
                            No hidden polygons.
                          </p>
                        ) : (
                          <ul className="space-y-1">
                            {hiddenPolygonZones.map((z) => (
                              <li
                                key={z.id}
                                className="flex items-center justify-between gap-2 rounded border border-slate-100 px-2 py-1"
                              >
                                <span className="truncate text-xs text-slate-800">
                                  {z.name}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => restorePolygon(z.id)}
                                  className="flex items-center gap-1 rounded border border-slate-300 px-1.5 py-0.5 text-[11px] text-slate-700 hover:bg-slate-50"
                                >
                                  <Eye className="h-3 w-3" />
                                  Show
                                </button>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    )}
                  </div>

                  {selectedZone && (
                    <div className="pointer-events-auto absolute right-2 top-2 z-10 flex w-[210px] flex-col gap-2 rounded-md border border-slate-200 bg-white/95 p-3 shadow-sm backdrop-blur">
                      <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                        Selected: {selectedZone.name}
                      </div>

                      <div className="space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-slate-600">Circle size</span>
                          <span className="text-xs font-medium text-slate-900">
                            {circleDrafts[selectedZone.id]?.circleRadius ?? selectedZone.circleRadius ?? 13}px
                          </span>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              const current = circleDrafts[selectedZone.id]?.circleRadius ?? selectedZone.circleRadius ?? 13
                              const next = Math.max(8, current - 1)
                              handleCircleUpdate(selectedZone.id, { circleRadius: next })
                            }}
                            className="flex h-6 w-6 items-center justify-center rounded border border-slate-300 text-slate-700 hover:bg-slate-50"
                            aria-label="Decrease circle size"
                          >
                            −
                          </button>
                          <input
                            type="range"
                            min="8"
                            max="36"
                            step="1"
                            value={circleDrafts[selectedZone.id]?.circleRadius ?? selectedZone.circleRadius ?? 13}
                            onChange={(e) => {
                              const next = Number(e.target.value)
                              setCircleDrafts((d) => ({
                                ...d,
                                [selectedZone.id]: { ...d[selectedZone.id], circleRadius: next },
                              }))
                            }}
                            onMouseUp={(e) => {
                              const next = Number(e.target.value)
                              handleCircleUpdate(selectedZone.id, { circleRadius: next })
                            }}
                            onTouchEnd={(e) => {
                              const next = Number(e.target.value)
                              handleCircleUpdate(selectedZone.id, { circleRadius: next })
                            }}
                            className="h-1 flex-1 cursor-pointer accent-slate-900"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const current = circleDrafts[selectedZone.id]?.circleRadius ?? selectedZone.circleRadius ?? 13
                              const next = Math.min(36, current + 1)
                              handleCircleUpdate(selectedZone.id, { circleRadius: next })
                            }}
                            className="flex h-6 w-6 items-center justify-center rounded border border-slate-300 text-slate-700 hover:bg-slate-50"
                            aria-label="Increase circle size"
                          >
                            +
                          </button>
                        </div>
                      </div>

                      <div className="space-y-1">
                        <span className="text-xs text-slate-600">Circle color</span>
                        <div className="flex flex-wrap gap-1">
                          {CIRCLE_COLORS.map((color) => (
                            <button
                              key={color}
                              type="button"
                              onClick={() =>
                                handleCircleUpdate(selectedZone.id, { circleColor: color })
                              }
                              className={`h-5 w-5 rounded-full border-2 border-white transition ${
                                selectedZone.circleColor === color
                                  ? "ring-2 ring-slate-900 ring-offset-1"
                                  : "ring-1 ring-slate-300 hover:ring-slate-500"
                              }`}
                              style={{ backgroundColor: color }}
                              aria-label={`Set circle color ${color}`}
                            />
                          ))}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          handleCircleUpdate(selectedZone.id, {
                            circleHidden: !mergedSelectedZone.circleHidden,
                          })
                        }
                        className="mt-1 flex items-center justify-center gap-1.5 rounded-md border border-slate-300 px-2 py-1 text-xs text-slate-700 hover:bg-slate-50"
                      >
                        {mergedSelectedZone.circleHidden ? (
                          <>
                            <Eye className="h-3 w-3" />
                            Show circle on map
                          </>
                        ) : (
                          <>
                            <EyeOff className="h-3 w-3" />
                            Hide circle on map
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Side panel */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              {selectedZone ? selectedZone.name : "Zone details"}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            {!selectedZoneId && (
              <div className="flex h-64 flex-col items-center justify-center gap-2 rounded-md border border-dashed border-slate-200 text-center text-sm text-slate-500">
                <MapPin className="h-6 w-6 text-slate-400" />
                <p>Click a zone on the map to view details</p>
              </div>
            )}

            {selectedZoneId && zoneDetailQuery.isLoading && (
              <div className="space-y-3">
                <Skeleton className="h-9 w-full" />
                <Skeleton className="h-9 w-full" />
                <Skeleton className="h-24 w-full" />
              </div>
            )}

            {selectedZone && (
              <>
                <div className="space-y-3">
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-slate-600">
                      Name
                    </label>
                    <Input
                      value={form.name}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, name: e.target.value }))
                      }
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-slate-600">
                      Description
                    </label>
                    <Input
                      value={form.description}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, description: e.target.value }))
                      }
                    />
                  </div>
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      className="h-4 w-4 rounded border-slate-300"
                      checked={form.isActive}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, isActive: e.target.checked }))
                      }
                    />
                    Zone is active
                  </label>
                </div>

                <div className="space-y-2">
                  <SectionHeader>Geometry</SectionHeader>
                  <div className="rounded-md border border-slate-200 bg-slate-50/50 p-3 text-sm">
                    <p>
                      <span className="text-slate-500">Center: </span>
                      {Number.isFinite(selectedZone.centerLat) &&
                      Number.isFinite(selectedZone.centerLng)
                        ? `${selectedZone.centerLat.toFixed(2)}, ${selectedZone.centerLng.toFixed(2)}`
                        : "—"}
                    </p>
                    <p>
                      <span className="text-slate-500">Polygon: </span>
                      {polygonStatus}
                    </p>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled
                      className="mt-2"
                    >
                      Draw polygon →
                    </Button>
                  </div>
                </div>

                <div className="space-y-2">
                  <SectionHeader>Pricing (DXB → this zone)</SectionHeader>
                  {selectedZone.isAirport ? (
                    <p className="text-sm text-slate-500">
                      — (cannot price airport-to-airport)
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {vehicles.length === 0 && (
                        <p className="text-sm text-slate-500">No vehicles configured.</p>
                      )}
                      {vehicles.map((v) => {
                        const current = arrivalPriceFor(selectedZone, v.id)
                        const draft = priceDrafts[v.id]
                        const display =
                          draft !== undefined ? draft : current?.priceAED ?? ""
                        const nameDraft = nameDrafts[v.id]
                        const nameDisplay = nameDraft !== undefined ? nameDraft : v.name
                        return (
                          <div
                            key={v.id}
                            className="flex items-center gap-2 rounded-md border border-slate-200 p-2"
                          >
                            <Input
                              type="text"
                              value={nameDisplay}
                              onChange={(e) =>
                                setNameDrafts((d) => ({
                                  ...d,
                                  [v.id]: e.target.value,
                                }))
                              }
                              onBlur={() => handleNameBlur(v)}
                              className="h-8 flex-1 text-sm font-medium"
                              placeholder="Vehicle name"
                            />
                            <span className="text-xs text-slate-500">AED</span>
                            <Input
                              type="number"
                              min="0"
                              step="1"
                              value={display}
                              onChange={(e) =>
                                setPriceDrafts((d) => ({
                                  ...d,
                                  [v.id]: e.target.value,
                                }))
                              }
                              onBlur={() => handlePriceBlur(v.id)}
                              className="h-8 w-24"
                            />
                          </div>
                        )
                      })}
                    </div>
                  )}
                </div>

                <div className="space-y-1">
                  <SectionHeader>Special instructions</SectionHeader>
                  <Textarea
                    rows={3}
                    value={form.specialNotes}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, specialNotes: e.target.value }))
                    }
                  />
                </div>

                <Button
                  onClick={handleSave}
                  disabled={updateZone.isPending}
                  className="w-full"
                >
                  {updateZone.isPending ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Saving…
                    </>
                  ) : (
                    <>
                      <Save className="mr-2 h-4 w-4" />
                      Save changes
                    </>
                  )}
                </Button>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {deletePolygonZoneId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-lg bg-white p-5 shadow-xl">
            <h3 className="text-base font-semibold text-slate-900">
              Delete polygon?
            </h3>
            <p className="mt-2 text-sm text-slate-600">
              Are you sure you want to delete the polygon for{" "}
              <span className="font-medium text-slate-900">
                {zones.find((z) => z.id === deletePolygonZoneId)?.name ||
                  "this zone"}
              </span>
              ? Yes will delete it from the backend. No will only hide it from
              the map.
            </p>
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={confirmDeletePolygonYes}
                className="flex-1 rounded-md bg-red-600 px-3 py-2 text-sm font-medium text-white hover:bg-red-700"
              >
                Yes, delete
              </button>
              <button
                type="button"
                onClick={confirmDeletePolygonNo}
                className="flex-1 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                No, hide only
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
