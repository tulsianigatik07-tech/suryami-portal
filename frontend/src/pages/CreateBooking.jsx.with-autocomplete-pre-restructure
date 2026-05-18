import { useEffect, useMemo, useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { useForm, Controller } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import toast from "react-hot-toast"
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  MapPin,
  Plane,
  User,
  AlertTriangle,
  Plus,
  Users,
} from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { Skeleton } from "@/components/ui/skeleton"
import { Badge } from "@/components/ui/badge"

import {
  useZonesQuery,
  usePackagesQuery,
  useRouteMatrixQuery,
  usePackageMatrixQuery,
  useMatchZoneMutation,
} from "@/api/metadata"
import { useCreateBookingMutation } from "@/api/bookings"
import { useWalletQuery } from "@/api/wallet"
import { useCurrencyStore } from "@/store/currencyStore"
import { formatPrice, formatCurrency, aedToUsd } from "@/lib/currency"
import { cn } from "@/lib/utils"
import CurrencyToggle from "@/components/CurrencyToggle"
import TopupModal from "@/components/TopupModal"
import AddressAutocomplete from "@/components/AddressAutocomplete"
// Local phone: digits only, 7-12 length (country code applied separately)
const LOCAL_PHONE_REGEX = /^\d{7,12}$/

// Countries we operate in
const COUNTRIES = [
  { code: "AE", name: "UAE", dial: "+971", flag: "🇦🇪" },
  { code: "IN", name: "India", dial: "+91", flag: "🇮🇳" },
  { code: "SA", name: "Saudi Arabia", dial: "+966", flag: "🇸🇦" },
  { code: "OM", name: "Oman", dial: "+968", flag: "🇴🇲" },
  { code: "QA", name: "Qatar", dial: "+974", flag: "🇶🇦" },
  { code: "BH", name: "Bahrain", dial: "+973", flag: "🇧🇭" },
  { code: "KW", name: "Kuwait", dial: "+965", flag: "🇰🇼" },
  { code: "GB", name: "UK", dial: "+44", flag: "🇬🇧" },
  { code: "US", name: "USA", dial: "+1", flag: "🇺🇸" },
]
const DEFAULT_COUNTRY_CODE = "AE"

const baseSchema = z.object({
  bookingType: z.enum(["AIRPORT_TRANSFER", "FULL_DAY"]),
  fromZoneId: z.string().optional(),
  toZoneId: z.string().optional(),
  packageId: z.string().optional(),
  vehicleId: z.string().min(1, "Select a vehicle"),
  pickupLocation: z
    .string()
    .min(5, "Pickup address must be at least 5 characters")
    .max(500, "Pickup address must be under 500 characters"),
  dropLocation: z
    .string()
    .min(5, "Drop address must be at least 5 characters")
    .max(500, "Drop address must be under 500 characters"),
  pickupDate: z
    .string()
    .min(1, "Pickup date is required")
    .refine((v) => !Number.isNaN(new Date(v).getTime()), "Invalid date")
    .refine((v) => new Date(v).getTime() > Date.now(), "Pickup must be in the future"),
  passengerName: z
    .string()
    .min(2, "Name must be at least 2 characters")
    .max(100, "Name must be under 100 characters"),
  passengerCountryCode: z
    .string()
    .min(1, "Country required")
    .refine((val) => COUNTRIES.some((c) => c.code === val), {
      message: "Invalid country",
    }),
  passengerPhone: z
    .string()
    .refine((val) => LOCAL_PHONE_REGEX.test(val.replace(/[\s\-()]/g, "").replace(/^0+/, "")), {
      message: "Enter 7-12 digits",
    }),
  passengerCount: z.coerce
    .number({ invalid_type_error: "Passenger count is required" })
    .int()
    .min(1, "At least 1 passenger")
    .max(20, "Max 20 passengers"),
  flightNumber: z.string().max(20, "Flight number too long").optional().or(z.literal("")),
  // ^ conditional required for AIRPORT_TRANSFER (see superRefine below)
  notes: z.string().max(500, "Notes must be under 500 characters").optional().or(z.literal("")),
  hasChildSeat: z.boolean().optional().default(false),
})

const bookingSchema = baseSchema.superRefine((data, ctx) => {
  if (data.bookingType === "AIRPORT_TRANSFER") {
    if (!data.fromZoneId) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["fromZoneId"], message: "Pickup zone required" })
    }
    if (!data.toZoneId) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["toZoneId"], message: "Drop zone required" })
    }
    if (data.fromZoneId && data.toZoneId && data.fromZoneId === data.toZoneId) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["toZoneId"], message: "Drop zone must differ from pickup zone" })
    }
    if (!data.flightNumber || !data.flightNumber.trim()) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["flightNumber"], message: "Flight number required" })
    }
  } else if (data.bookingType === "FULL_DAY") {
    if (!data.packageId) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["packageId"], message: "Package required" })
    }
  }
})

function SectionHeader({ icon: Icon, title }) {
  return (
    <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
      {Icon && <Icon className="h-3.5 w-3.5" />}
      {title}
    </div>
  )
}

function FieldError({ message }) {
  if (!message) return null
  return <p className="text-sm text-destructive">{message}</p>
}

function Required() {
  return <span className="text-destructive ml-0.5">*</span>
}

const minDateTime = () => {
  const d = new Date(Date.now() + 5 * 60 * 1000)
  d.setSeconds(0, 0)
  const pad = (n) => String(n).padStart(2, "0")
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function VehicleCard({ option, selected, onClick, displayCurrency }) {
  const { vehicle, priceAED, isPlaceholder } = option
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex flex-col items-start gap-2 rounded-lg border p-4 text-left transition",
        selected
          ? "border-slate-900 bg-slate-50 ring-1 ring-slate-900"
          : "border-slate-200 hover:border-slate-400 hover:bg-slate-50"
      )}
      aria-pressed={selected}
    >
      <div className="flex w-full items-start justify-between gap-2">
        <div>
          <p className="font-semibold leading-tight">{vehicle.name}</p>
          <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
            <Badge variant="outline" className="text-[10px]">{vehicle.category}</Badge>
            <span className="inline-flex items-center gap-1">
              <Users className="h-3 w-3" />
              {vehicle.seatingCapacity}
            </span>
          </div>
        </div>
        {isPlaceholder && (
          <Badge variant="secondary" className="text-[10px]">Estimated</Badge>
        )}
      </div>
      <div className="mt-1">
        <p className="text-lg font-bold tracking-tight">
          {formatPrice(priceAED, displayCurrency)}
        </p>
        <p className="text-[11px] text-muted-foreground">
          {displayCurrency === "USD"
            ? `${formatCurrency(priceAED, "AED")} AED`
            : `≈ ${formatCurrency(aedToUsd(priceAED), "USD")}`}
        </p>
      </div>
    </button>
  )
}

export default function CreateBooking() {
  const navigate = useNavigate()
  const [topupOpen, setTopupOpen] = useState(false)
  const [pickupMatch, setPickupMatch] = useState(null)
  const [dropMatch, setDropMatch] = useState(null)
  const currency = useCurrencyStore((s) => s.currency)

  const walletQuery = useWalletQuery()
  const zonesQuery = useZonesQuery()
  const packagesQuery = usePackagesQuery()

  const {
    register,
    handleSubmit,
    control,
    watch,
    setValue,
    formState: { errors, isValid },
  } = useForm({
    resolver: zodResolver(bookingSchema),
    mode: "onChange",
    defaultValues: {
      bookingType: "AIRPORT_TRANSFER",
      fromZoneId: "",
      toZoneId: "",
      packageId: "",
      vehicleId: "",
      pickupLocation: "",
      dropLocation: "",
      pickupDate: "",
      passengerName: "",
      passengerCountryCode: DEFAULT_COUNTRY_CODE,
      passengerPhone: "",
      passengerCount: 1,
      flightNumber: "",
      notes: "",
      hasChildSeat: false,
    },
  })

  const bookingType = watch("bookingType")
  const fromZoneId = watch("fromZoneId")
  const toZoneId = watch("toZoneId")
  const packageId = watch("packageId")
  const vehicleId = watch("vehicleId")
  const notes = watch("notes") || ""
  const isAirport = bookingType === "AIRPORT_TRANSFER"

  const zones = zonesQuery.data || []
  const packages = packagesQuery.data || []
  const fromZone = zones.find((z) => z.id === fromZoneId)
  const toZone = zones.find((z) => z.id === toZoneId)
  const selectedPackage = packages.find((p) => p.id === packageId)

  // Direction display
  const airportDirection = useMemo(() => {
    if (!isAirport || !fromZone || !toZone) return null
    if (fromZone.isAirport) return "ARRIVAL"
    if (toZone.isAirport) return "DEPARTURE"
    return "ZONE_TRANSFER"
  }, [isAirport, fromZone, toZone])

  const routeMatrix = useRouteMatrixQuery(
    isAirport ? fromZoneId : null,
    isAirport ? toZoneId : null
  )
  const packageMatrix = usePackageMatrixQuery(!isAirport ? packageId : null)

  const matrixData = isAirport ? routeMatrix.data : packageMatrix.data
  const matrixLoading = isAirport ? routeMatrix.isFetching : packageMatrix.isFetching

  // Reset vehicle selection if route/package changes
  useEffect(() => {
    setValue("vehicleId", "")
  }, [fromZoneId, toZoneId, packageId, bookingType, setValue])

  const selectedOption = useMemo(() => {
    if (!matrixData || !vehicleId) return null
    return matrixData.find((m) => m.vehicle.id === vehicleId) || null
  }, [matrixData, vehicleId])

  const priceAED = selectedOption?.priceAED ?? null
  const balanceAED = walletQuery.data?.balance !== undefined ? Number(walletQuery.data.balance) : 0
  const sufficient = priceAED === null ? null : balanceAED >= priceAED
  const passengerCount = Number(watch("passengerCount") || 1)
  const overCapacity =
    selectedOption && passengerCount > selectedOption.vehicle.seatingCapacity

  const mutation = useCreateBookingMutation({
    onSuccess: (data) => {
      const booking = data?.booking ?? data
      const id = booking?.id
      const shortId = id ? id.slice(-6).toUpperCase() : ""
      toast.success(`Booking confirmed! ID: ${shortId}`)
      if (id) navigate(`/bookings/${id}`)
    },
    onError: (err) => {
      const status = err.response?.status
      const message = err.response?.data?.error || err.response?.data?.message
      if (status === 402) {
        toast.error(message || "Insufficient wallet balance")
      } else {
        toast.error(message || "Failed to create booking")
      }
    },
  })

  const onSubmit = (values) => {
    if (!selectedOption) {
      toast.error("Select a vehicle first")
      return
    }
    if (!sufficient) {
      toast.error("Top up wallet first")
      return
    }
    if (overCapacity) {
      toast.error(`Vehicle seats only ${selectedOption.vehicle.seatingCapacity}`)
      return
    }
    const country = COUNTRIES.find((c) => c.code === values.passengerCountryCode)
    const localDigits = values.passengerPhone.replace(/[\s\-()]/g, "").replace(/^0+/, "")
    const fullPhone = `${country?.dial ?? ""}${localDigits}`
    const payload = {
      bookingType: values.bookingType,
      vehicleId: values.vehicleId,
      pickupLocation: values.pickupLocation,
      dropLocation: values.dropLocation,
      passengerName: values.passengerName,
      passengerPhone: fullPhone,
      passengerCount: Number(values.passengerCount),
      pickupDate: new Date(values.pickupDate).toISOString(),
      addOns: values.hasChildSeat ? ["CHILD_SEAT"] : [],
      currency,
    }
    if (values.bookingType === "AIRPORT_TRANSFER") {
      payload.fromZoneId = values.fromZoneId
      payload.toZoneId = values.toZoneId
      if (values.flightNumber) payload.flightNumber = values.flightNumber
    } else {
      payload.packageId = values.packageId
    }
    if (values.notes) payload.notes = values.notes
    mutation.mutate(payload)
  }

  const submitDisabled =
    !isValid ||
    mutation.isPending ||
    !selectedOption ||
    sufficient === false ||
    overCapacity

  // Sort zones: airport first, then by zoneNumber
  const sortedZones = [...zones].sort((a, b) => {
    if (a.isAirport && !b.isAirport) return -1
    if (!a.isAirport && b.isAirport) return 1
    return (a.zoneNumber ?? 0) - (b.zoneNumber ?? 0)
  })

  return (
    <div className="min-h-screen bg-slate-50 pb-32 md:pb-6">
      <header className="sticky top-0 z-10 border-b bg-white">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <Button asChild variant="ghost" size="sm">
              <Link to="/dashboard">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back
              </Link>
            </Button>
            <div>
              <h1 className="text-lg font-semibold leading-tight">New Booking</h1>
              <p className="text-xs text-muted-foreground leading-tight">
                Book an airport transfer or full-day chauffeur
              </p>
            </div>
          </div>
          <CurrencyToggle />
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-6">
        <form onSubmit={handleSubmit(onSubmit)}>
          <Card>
            <CardContent className="space-y-6 p-6">
              {/* Booking Type */}
              <section className="space-y-3">
                <SectionHeader title="Booking Type" />
                <Controller
                  name="bookingType"
                  control={control}
                  render={({ field }) => (
                    <RadioGroup
                      value={field.value}
                      onValueChange={(v) => {
                        field.onChange(v)
                        setValue("vehicleId", "")
                        setValue("fromZoneId", "")
                        setValue("toZoneId", "")
                        setValue("packageId", "")
                        setValue("flightNumber", "")
                      }}
                      className="grid grid-cols-1 gap-3 md:grid-cols-2"
                    >
                      <Label
                        htmlFor="type-AIRPORT_TRANSFER"
                        className={cn(
                          "flex cursor-pointer items-start gap-3 rounded-md border p-4 transition",
                          field.value === "AIRPORT_TRANSFER"
                            ? "border-slate-900 bg-slate-50 ring-1 ring-slate-900"
                            : "hover:bg-slate-50"
                        )}
                      >
                        <RadioGroupItem id="type-AIRPORT_TRANSFER" value="AIRPORT_TRANSFER" />
                        <div className="flex-1">
                          <div className="flex items-center gap-2 font-medium">
                            <Plane className="h-4 w-4" />
                            Airport Transfer
                          </div>
                          <p className="text-xs text-muted-foreground">DXB / AUH ↔ any zone</p>
                        </div>
                      </Label>
                      <Label
                        htmlFor="type-FULL_DAY"
                        className={cn(
                          "flex cursor-pointer items-start gap-3 rounded-md border p-4 transition",
                          field.value === "FULL_DAY"
                            ? "border-slate-900 bg-slate-50 ring-1 ring-slate-900"
                            : "hover:bg-slate-50"
                        )}
                      >
                        <RadioGroupItem id="type-FULL_DAY" value="FULL_DAY" />
                        <div className="flex-1">
                          <div className="flex items-center gap-2 font-medium">
                            <Clock className="h-4 w-4" />
                            Full Day
                          </div>
                          <p className="text-xs text-muted-foreground">Hourly chauffeur service</p>
                        </div>
                      </Label>
                    </RadioGroup>
                  )}
                />
              </section>

              {/* Route or Package */}
              <Separator />
              {isAirport ? (
                <section className="space-y-3" style={{ display: 'none' }}>
                  <SectionHeader icon={MapPin} title="Route" />
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div className="space-y-2">
                      <Label>From <Required /></Label>
                      <Controller
                        name="fromZoneId"
                        control={control}
                        render={({ field }) => (
                          <Select value={field.value || ""} onValueChange={field.onChange}>
                            <SelectTrigger>
                              <SelectValue placeholder={zonesQuery.isLoading ? "Loading…" : "Choose pickup zone"} />
                            </SelectTrigger>
                            <SelectContent>
                              {sortedZones.map((z) => (
                                <SelectItem key={z.id} value={z.id}>
                                  {z.name}
                                  {z.description ? ` — ${z.description}` : ""}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        )}
                      />
                      <FieldError message={errors.fromZoneId?.message} />
                    </div>
                    <div className="space-y-2">
                      <Label>To <Required /></Label>
                      <Controller
                        name="toZoneId"
                        control={control}
                        render={({ field }) => (
                          <Select value={field.value || ""} onValueChange={field.onChange}>
                            <SelectTrigger>
                              <SelectValue placeholder={zonesQuery.isLoading ? "Loading…" : "Choose drop zone"} />
                            </SelectTrigger>
                            <SelectContent>
                              {sortedZones.filter((z) => z.id !== fromZoneId).map((z) => (
                                <SelectItem key={z.id} value={z.id}>
                                  {z.name}
                                  {z.description ? ` — ${z.description}` : ""}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        )}
                      />
                      <FieldError message={errors.toZoneId?.message} />
                    </div>
                  </div>
                  {airportDirection === "ARRIVAL" && (
                    <p className="rounded-md border border-blue-200 bg-blue-50 px-3 py-2 text-xs text-blue-900">
                      <Plane className="mr-1 inline h-3 w-3" />
                      Airport pickup (ARRIVAL)
                    </p>
                  )}
                  {airportDirection === "DEPARTURE" && (
                    <p className="rounded-md border border-blue-200 bg-blue-50 px-3 py-2 text-xs text-blue-900">
                      <Plane className="mr-1 inline h-3 w-3" />
                      Airport drop-off (DEPARTURE)
                    </p>
                  )}
                  {airportDirection === "ZONE_TRANSFER" && (
                    <p className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                      <AlertTriangle className="mr-1 inline h-3 w-3" />
                      Zone-to-zone transfer (placeholder pricing — confirm with admin)
                    </p>
                  )}
                </section>
              ) : (
                <section className="space-y-3">
                  <SectionHeader icon={Clock} title="Package" />
                  <div className="space-y-2">
                    <Label>Package <Required /></Label>
                    <Controller
                      name="packageId"
                      control={control}
                      render={({ field }) => (
                        <Select value={field.value || ""} onValueChange={field.onChange}>
                          <SelectTrigger>
                            <SelectValue placeholder={packagesQuery.isLoading ? "Loading…" : "Choose package"} />
                          </SelectTrigger>
                          <SelectContent>
                            {packages.map((p) => (
                              <SelectItem key={p.id} value={p.id}>
                                {p.name} ({p.durationHours} hrs)
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    />
                    <FieldError message={errors.packageId?.message} />
                  </div>
                  {selectedPackage?.description && (
                    <p className="text-xs text-muted-foreground">{selectedPackage.description}</p>
                  )}
                </section>
              )}

              {/* Vehicle */}
              <Separator />
              <section className="space-y-3">
                <SectionHeader icon={User} title="Vehicle" />
                {!matrixData && !matrixLoading && (
                  <p className="rounded-md border border-dashed border-slate-300 bg-slate-50 p-4 text-center text-sm text-muted-foreground">
                    {isAirport ? "Please select your route first" : "Please select a package first"}
                  </p>
                )}
                {matrixLoading && (
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
                    {Array.from({ length: 6 }).map((_, i) => (
                      <Skeleton key={i} className="h-28" />
                    ))}
                  </div>
                )}
                {matrixData && matrixData.length === 0 && (
                  <p className="text-sm text-destructive">No vehicles available for this selection.</p>
                )}
                {matrixData && matrixData.length > 0 && (
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
                    {matrixData.map((opt) => (
                      <VehicleCard
                        key={opt.vehicle.id}
                        option={opt}
                        selected={vehicleId === opt.vehicle.id}
                        onClick={() => setValue("vehicleId", opt.vehicle.id, { shouldValidate: true })}
                        displayCurrency={currency}
                      />
                    ))}
                  </div>
                )}
                <FieldError message={errors.vehicleId?.message} />
                {overCapacity && (
                  <p className="rounded-md border border-destructive/40 bg-destructive/5 p-2 text-xs text-destructive">
                    Selected vehicle seats only {selectedOption.vehicle.seatingCapacity}; reduce passenger count or pick a larger vehicle.
                  </p>
                )}
              </section>

              {/* Passenger */}
              <Separator />
              <section className="space-y-3">
                <SectionHeader icon={User} title="Passenger" />
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="passengerName">Passenger Name <Required /></Label>
                    <Input id="passengerName" placeholder="Ahmed Khan" {...register("passengerName")} />
                    <FieldError message={errors.passengerName?.message} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="passengerPhone">Phone Number <Required /></Label>
                    <div className="flex gap-2">
                      <Controller
                        name="passengerCountryCode"
                        control={control}
                        render={({ field }) => (
                          <Select value={field.value || ""} onValueChange={field.onChange}>
                            <SelectTrigger className="w-[140px] shrink-0">
                              <SelectValue placeholder="Country" />
                            </SelectTrigger>
                            <SelectContent>
                              {COUNTRIES.map((c) => (
                                <SelectItem key={c.code} value={c.code}>
                                  <span className="mr-1">{c.flag}</span>
                                  {c.name} {c.dial}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        )}
                      />
                      <Input
                        id="passengerPhone"
                        inputMode="numeric"
                        placeholder="50 123 4567"
                        {...register("passengerPhone")}
                      />
                    </div>
                    <FieldError message={errors.passengerCountryCode?.message} />
                    <FieldError message={errors.passengerPhone?.message} />
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="passengerCount">
                      Passenger Count <Required />
                      {selectedOption && (
                        <span className="ml-2 text-xs text-muted-foreground">
                          (max {selectedOption.vehicle.seatingCapacity})
                        </span>
                      )}
                    </Label>
                    <Input
                      id="passengerCount"
                      type="number"
                      min={1}
                      max={selectedOption?.vehicle.seatingCapacity ?? 20}
                      {...register("passengerCount")}
                    />
                    <FieldError message={errors.passengerCount?.message} />
                  </div>
                  {isAirport && (
                    <div className="space-y-2">
                      <Label htmlFor="flightNumber" className="flex items-center gap-1.5">
                        <Plane className="h-3.5 w-3.5" />
                        Flight Number <Required />
                      </Label>
                      <Input id="flightNumber" placeholder="e.g. EK202" {...register("flightNumber")} />
                      <FieldError message={errors.flightNumber?.message} />
                    </div>
                  )}
                </div>
              </section>

              {/* Trip Details */}
              <Separator />
              <section className="space-y-3">
                <SectionHeader icon={Calendar} title="Trip Details" />
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="pickupDate">Pickup Date &amp; Time <Required /></Label>
                    <Input
                      id="pickupDate"
                      type="datetime-local"
                      min={minDateTime()}
                      {...register("pickupDate")}
                    />
                    <FieldError message={errors.pickupDate?.message} />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="pickupLocation">Pickup Location <Required /></Label>
                  <AddressAutocomplete
                    value={watch("pickupLocation")}
                    onChange={(text) => setValue("pickupLocation", text, { shouldValidate: true })}
                    onZoneMatched={(match) => {
                      setPickupMatch(match)
                      if (!match.outOfArea && match.zoneId) {
                        setValue("fromZoneId", match.zoneId, { shouldValidate: true })
                      }
                    }}
                    placeholder="e.g. Terminal 3 Arrivals Hall, Dubai International Airport"
                  />
                  <FieldError message={errors.pickupLocation?.message} />
                </div>
                  <div className="space-y-2">
                  <Label htmlFor="dropLocation">Drop Location <Required /></Label>
                  <AddressAutocomplete
                    value={watch("dropLocation")}
                    onChange={(text) => setValue("dropLocation", text, { shouldValidate: true })}
                    onZoneMatched={(match) => {
                      setDropMatch(match)
                      if (!match.outOfArea && match.zoneId) {
                        setValue("toZoneId", match.zoneId, { shouldValidate: true })
                      }
                    }}
                    placeholder={isAirport ? "e.g. Atlantis The Palm, Crescent Road, Dubai" : "As per itinerary"}
                  />
                  <FieldError message={errors.dropLocation?.message} />
                </div>
                <div className="space-y-2">
                  <Controller
                    name="hasChildSeat"
                    control={control}
                    render={({ field }) => (
                      <div className="flex items-start gap-2 mb-3">
                        <input
                          type="checkbox"
                          id="child-seat"
                          checked={!!field.value}
                          onChange={(e) => field.onChange(e.target.checked)}
                          className="mt-1 accent-primary cursor-pointer"
                        />
                        <label htmlFor="child-seat" className="text-sm cursor-pointer">
                          <span className="font-medium">Child seat needed</span>
                          <span className="block text-xs text-muted-foreground mt-0.5">
                            We'll arrange a child seat for this booking. Free of charge.
                          </span>
                        </label>
                      </div>
                    )}
                  />
                  <div className="flex items-center justify-between">
                    <Label htmlFor="notes">Special Instructions</Label>
                    <span className="text-xs text-muted-foreground">{notes.length}/500</span>
                  </div>
                  <Textarea
                    id="notes"
                    rows={3}
                    maxLength={500}
                    placeholder="Language preference, etc."
                    {...register("notes")}
                  />
                  <FieldError message={errors.notes?.message} />
                </div>
              </section>
            </CardContent>
          </Card>

          {/* Price Summary */}
          <div className="fixed bottom-0 left-0 right-0 z-20 border-t bg-white shadow-lg md:static md:mt-6 md:rounded-lg md:border md:shadow-md">
            <div className="mx-auto max-w-3xl p-4 md:p-6">
              <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div className="flex-1">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Total Price
                  </p>
                  <div className="mt-1 flex items-baseline gap-2">
                    {priceAED !== null ? (
                      <>
                        <span className="text-3xl font-bold">
                          {formatPrice(priceAED, currency)}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          ≈ {formatPrice(priceAED, currency === "AED" ? "USD" : "AED")}
                        </span>
                      </>
                    ) : (
                      <span className="text-sm text-muted-foreground">Select a vehicle</span>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Wallet balance: {formatCurrency(balanceAED, "AED")}
                    {currency === "USD" && ` (≈ ${formatPrice(balanceAED, "USD")})`}
                  </p>
                  {priceAED !== null && (
                    <div className="mt-2 flex items-center gap-2 text-sm">
                      {sufficient ? (
                        <span className="inline-flex items-center gap-1 text-green-700">
                          <CheckCircle2 className="h-4 w-4" />
                          Sufficient balance
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-destructive">
                          <AlertTriangle className="h-4 w-4" />
                          Insufficient balance
                        </span>
                      )}
                      {!sufficient && (
                        <Button type="button" size="sm" variant="outline" onClick={() => setTopupOpen(true)}>
                          <Plus className="mr-1 h-3 w-3" />
                          Top Up
                        </Button>
                      )}
                    </div>
                  )}
                </div>
                <Button
                  type="submit"
                  size="lg"
                  className="w-full md:w-auto md:min-w-[180px]"
                  disabled={submitDisabled}
                >
                  {mutation.isPending ? "Creating…" : "Confirm Booking"}
                </Button>
              </div>
            </div>
          </div>
        </form>
      </main>

      <TopupModal open={topupOpen} onOpenChange={setTopupOpen} />
    </div>
  )
}
