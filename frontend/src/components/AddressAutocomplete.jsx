import { useEffect, useRef, useState } from "react"
import { Loader2, MapPin, AlertTriangle, CheckCircle2 } from "lucide-react"
import { Input } from "@/components/ui/input"
import { useMatchZoneMutation } from "@/api/metadata"
import { cn } from "@/lib/utils"

const MAPBOX_TOKEN = import.meta.env.VITE_MAPBOX_TOKEN

// Bias suggestions toward UAE
const PROXIMITY = "55.2708,25.2048"  // Dubai center
const COUNTRIES = "ae,sa,om,qa,bh,kw"  // GCC countries

export default function AddressAutocomplete({
  value,                    // current address text (controlled)
  onChange,                 // (text) => void  — fires on every keystroke
  onZoneMatched,            // (matchResult) => void  — fires when user picks a suggestion + zone matched
  placeholder = "Search for a place or address...",
  icon: IconComponent = MapPin,
  disabled = false,
}) {
  const [suggestions, setSuggestions] = useState([])
  const [showDropdown, setShowDropdown] = useState(false)
  const [isLoadingSuggestions, setIsLoadingSuggestions] = useState(false)
  const [matchedZone, setMatchedZone] = useState(null)
  const debounceRef = useRef(null)
  const containerRef = useRef(null)
  const matchZone = useMatchZoneMutation()

  // Click outside closes dropdown
  useEffect(() => {
    function handleClickOutside(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setShowDropdown(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  // Fetch suggestions from Mapbox (debounced 300ms)
  const fetchSuggestions = (query) => {
    if (debounceRef.current) clearTimeout(debounceRef.current)
    if (!query || query.length < 3) {
      setSuggestions([])
      setShowDropdown(false)
      return
    }
    debounceRef.current = setTimeout(async () => {
      if (!MAPBOX_TOKEN) {
        console.warn("VITE_MAPBOX_TOKEN missing")
        return
      }
      setIsLoadingSuggestions(true)
      try {
        const url = `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(query)}.json?access_token=${MAPBOX_TOKEN}&proximity=${PROXIMITY}&country=${COUNTRIES}&limit=5&types=poi,address,locality,neighborhood,place`
        const res = await fetch(url)
        const data = await res.json()
        const features = data.features || []
        setSuggestions(features)
        setShowDropdown(features.length > 0)
      } catch (err) {
        console.error("Mapbox search error:", err)
        setSuggestions([])
      } finally {
        setIsLoadingSuggestions(false)
      }
    }, 300)
  }

  const handleInputChange = (e) => {
    const text = e.target.value
    onChange(text)
    setMatchedZone(null)  // clear match when user types again
    fetchSuggestions(text)
  }

  const handleSuggestionClick = async (feature) => {
    const placeName = feature.place_name || feature.text
    const [lng, lat] = feature.center || feature.geometry?.coordinates || [null, null]
    onChange(placeName)
    setShowDropdown(false)
    setSuggestions([])
    if (lat == null || lng == null) return
    try {
      const result = await matchZone.mutateAsync({ lat, lng, placeName })
      setMatchedZone(result)
      onZoneMatched?.({ ...result, lat, lng, placeName })
    } catch (err) {
      console.error("Zone match failed:", err)
      const errResult = { outOfArea: true, message: "Could not match zone" }
      setMatchedZone(errResult)
      onZoneMatched?.({ ...errResult, lat, lng, placeName })
    }
  }

  if (!MAPBOX_TOKEN) {
    return (
      <div className="rounded-md border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
        ⚠️ Mapbox token missing. Set VITE_MAPBOX_TOKEN in frontend/.env
      </div>
    )
  }

  return (
    <div ref={containerRef} className="relative">
      <div className="relative">
        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500">
          <IconComponent className="h-4 w-4" />
        </span>
        <Input
          type="text"
          value={value || ""}
          onChange={handleInputChange}
          onFocus={() => suggestions.length > 0 && setShowDropdown(true)}
          placeholder={placeholder}
          disabled={disabled}
          className="pl-10 pr-9"
          autoComplete="off"
        />
        {(isLoadingSuggestions || matchZone.isPending) && (
          <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin text-slate-400" />
        )}
      </div>

      {showDropdown && suggestions.length > 0 && (
        <div className="absolute left-0 right-0 top-full z-30 mt-1 max-h-80 overflow-y-auto rounded-md border border-slate-200 bg-white shadow-lg">
          {suggestions.map((feature, i) => (
            <button
              key={feature.id || i}
              type="button"
              onClick={() => handleSuggestionClick(feature)}
              className="flex w-full items-start gap-2 border-b border-slate-100 p-3 text-left transition last:border-b-0 hover:bg-slate-50"
            >
              <MapPin className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-slate-400" />
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-medium text-slate-900">
                  {feature.text || feature.place_name}
                </div>
                <div className="truncate text-xs text-slate-500">
                  {feature.place_name || ""}
                </div>
              </div>
            </button>
          ))}
        </div>
      )}

      {matchedZone && !matchedZone.outOfArea && (
        <div className="mt-2 flex items-start gap-2 rounded-md border border-green-200 bg-green-50 px-3 py-2 text-xs">
          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-green-700" />
          <div className="flex-1">
            <div className="text-green-900">
              Detected zone: <strong>{matchedZone.zoneName}</strong>
              {matchedZone.description && <span className="text-green-700"> · {matchedZone.description}</span>}
            </div>
          </div>
        </div>
      )}

      {matchedZone?.specialNotes && !matchedZone.outOfArea && (
        <div className="mt-2 flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs">
          <span className="mt-0.5">📌</span>
          <div className="text-amber-900">{matchedZone.specialNotes}</div>
        </div>
      )}

      {matchedZone?.outOfArea && (
        <div className="mt-2 flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-amber-700" />
          <div className="text-amber-900">
            <strong>Outside our service zones.</strong> This booking will be flagged for admin review.
          </div>
        </div>
      )}
    </div>
  )
}
