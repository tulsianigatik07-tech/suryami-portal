export const COUNTRIES = [
  {
    code: "AE",
    name: "United Arab Emirates",
    flag: "🇦🇪",
    center: { lng: 54.3773, lat: 24.4539, zoom: 6.5 },
    cities: [
      { id: "ae-dxb", name: "Dubai", lng: 55.2708, lat: 25.2048, zoom: 11 },
      { id: "ae-auh", name: "Abu Dhabi", lng: 54.3773, lat: 24.4539, zoom: 11 },
      { id: "ae-shj", name: "Sharjah", lng: 55.4033, lat: 25.3463, zoom: 11 },
      { id: "ae-ajm", name: "Ajman", lng: 55.5136, lat: 25.4052, zoom: 12 },
      { id: "ae-rak", name: "Ras Al Khaimah", lng: 55.9432, lat: 25.7895, zoom: 11 },
      { id: "ae-fuj", name: "Fujairah", lng: 56.3265, lat: 25.1288, zoom: 11 },
      { id: "ae-uaq", name: "Umm Al Quwain", lng: 55.5533, lat: 25.5647, zoom: 12 },
      { id: "ae-aan", name: "Al Ain", lng: 55.7447, lat: 24.1302, zoom: 11 },
    ],
  },
  {
    code: "CN",
    name: "China",
    flag: "🇨🇳",
    center: { lng: 104.1954, lat: 35.8617, zoom: 4 },
    cities: [
      { id: "cn-bjs", name: "Beijing", lng: 116.4074, lat: 39.9042, zoom: 10 },
      { id: "cn-sha", name: "Shanghai", lng: 121.4737, lat: 31.2304, zoom: 10 },
      { id: "cn-can", name: "Guangzhou", lng: 113.2644, lat: 23.1291, zoom: 10 },
      { id: "cn-szx", name: "Shenzhen", lng: 114.0579, lat: 22.5431, zoom: 10 },
      { id: "cn-ctu", name: "Chengdu", lng: 104.0668, lat: 30.5728, zoom: 10 },
      { id: "cn-hgh", name: "Hangzhou", lng: 120.1551, lat: 30.2741, zoom: 10 },
      { id: "cn-sia", name: "Xi'an", lng: 108.9398, lat: 34.3416, zoom: 10 },
      { id: "cn-hkg", name: "Hong Kong", lng: 114.1694, lat: 22.3193, zoom: 10 },
    ],
  },
]

export function findCountry(code) {
  return COUNTRIES.find((c) => c.code === code) || null
}

export function findCity(countryCode, cityId) {
  const country = findCountry(countryCode)
  if (!country) return null
  return country.cities.find((c) => c.id === cityId) || null
}
