import { vehiclePhotos } from './vehicle-photos'

export type Availability = 'DEMONSTRATION_CATALOG' | 'LOCALLY_AVAILABLE' | 'RESERVED' | 'UNAVAILABLE' | 'VEHICLE_SOURCING_REQUEST'
export type InventoryStatus = 'DEMONSTRATION_CATALOG' | 'LOCALLY_AVAILABLE' | 'RESERVED' | 'UNAVAILABLE' | 'VEHICLE_SOURCING_REQUEST'
export type ListingType = 'CHAD' | 'GLOBAL'
export type VehicleView = 'Front' | 'Rear' | 'Left' | 'Right' | 'Interior'

export type Vehicle = {
  id: number
  brand: string
  model: string
  year: number
  category: string
  bodyType: string
  price: number
  image: string
  accent: string
  power: string
  drive: string
  speed: string
  fuel: string
  transmission: string
  engine: string
  seats: number
  inventory: number
  description: string
  condition: 'New' | 'Used'
  mileage: number
  city: string
  country: 'TD'
  listingType: ListingType
  availability: Availability
  verified: boolean
  seller: string
  demo: boolean
  inventoryStatus: InventoryStatus
  modelYearVerification: 'VERIFIED' | 'AWAITING_VERIFICATION'
  generation: string
  trim: string
  images: string[]
  mediaViews: Partial<Record<VehicleView, string>>
  modelUrl: string | null
}

export const createBrandedVehicleFallback = (brand: string, model: string, year: number) => {
  const escapeXml = (value: string) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  const label = escapeXml(`${brand} ${model}`)
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1400" height="900" viewBox="0 0 1400 900">
    <defs>
      <linearGradient id="background" x2="1" y2="1"><stop stop-color="#292824"/><stop offset="1" stop-color="#101113"/></linearGradient>
    </defs>
    <rect width="1400" height="900" fill="url(#background)"/>
    <path d="M120 210h1160" stroke="#c9a66b" stroke-opacity=".5" stroke-width="2"/>
    <text x="700" y="170" fill="#c9a66b" font-family="Arial,sans-serif" font-size="25" letter-spacing="8" text-anchor="middle">MOTORVERSE</text>
    <text x="700" y="410" fill="#f4f4f1" font-family="Georgia,serif" font-size="64" text-anchor="middle">${label}</text>
    <text x="700" y="475" fill="#b9b5ad" font-family="Arial,sans-serif" font-size="30" text-anchor="middle">${year}</text>
    <path d="M120 535h1160" stroke="#c9a66b" stroke-opacity=".5" stroke-width="2"/>
    <text x="700" y="620" fill="#c9a66b" font-family="Arial,sans-serif" font-size="25" letter-spacing="3" text-anchor="middle">VEHICLE PHOTO UNAVAILABLE</text>
    <text x="700" y="675" fill="#b9b5ad" font-family="Arial,sans-serif" font-size="20" text-anchor="middle">No verified, reusable photograph is available for this model.</text>
  </svg>`
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`
}

const buildVehicleMedia = (brand: string, model: string, year: number, id: number) => {
  const image = vehiclePhotos[id]?.image || createBrandedVehicleFallback(brand, model, year)
  return { image, images: [image], mediaViews: {}, modelUrl: null as string | null }
}

const seeds: Array<[string,string,string,string,number,string]> = [
  ['Toyota','Land Cruiser Prado','Luxury 4x4','SUV',2025,'Petrol'],['Toyota','Land Cruiser 70 Series','Luxury 4x4','SUV',2025,'Diesel'],
  ['Toyota','Land Cruiser 100 Series','Luxury 4x4','SUV',2008,'Diesel'],['Toyota','Land Cruiser 200 Series','Luxury 4x4','SUV',2021,'Diesel'],
  ['Toyota','Land Cruiser 300 Series','Luxury 4x4','SUV',2025,'Petrol'],['Toyota','Fortuner','Luxury 4x4','SUV',2024,'Diesel'],
  ['Toyota','Hilux','Pickup','Pickup',2025,'Diesel'],['Toyota','Corolla','Family','Sedan',2025,'Hybrid'],['Toyota','Yaris','Economy','Hatchback',2024,'Petrol'],
  ['Toyota','RAV4','Economy','SUV',2025,'Hybrid'],['Toyota','Camry','Luxury Sedan','Sedan',2025,'Hybrid'],['Toyota','Hiace','Commercial','Van',2025,'Diesel'],
  ['Toyota','Coaster','Commercial','Bus',2024,'Diesel'],['Toyota','Prius','Electric & Hybrid','Hatchback',2025,'Hybrid'],
  ['Lexus','LX','Luxury 4x4','SUV',2025,'Hybrid'],['Lexus','GX','Luxury 4x4','SUV',2025,'Petrol'],['Lexus','RX','Luxury 4x4','SUV',2025,'Hybrid'],
  ['Lexus','LS','Luxury Sedan','Sedan',2025,'Hybrid'],['Lexus','ES','Luxury Sedan','Sedan',2024,'Hybrid'],
  ['Nissan','Patrol','Luxury 4x4','SUV',2025,'Petrol'],['Nissan','X-Trail','Economy','SUV',2024,'Hybrid'],['Nissan','Navara','Pickup','Pickup',2025,'Diesel'],
  ['Mitsubishi','Pajero','Luxury 4x4','SUV',2024,'Diesel'],['Mitsubishi','L200','Pickup','Pickup',2025,'Diesel'],
  ['Range Rover','Vogue','Luxury 4x4','SUV',2025,'Hybrid'],['Range Rover','Sport','Luxury 4x4','SUV',2025,'Hybrid'],
  ['Land Rover','Defender','Luxury 4x4','SUV',2025,'Diesel'],['Ford','Everest','Luxury 4x4','SUV',2025,'Diesel'],
  ['Ford','Ranger','Pickup','Pickup',2025,'Diesel'],['Ford','Transit','Commercial','Van',2025,'Diesel'],
  ['BMW','X5','Luxury 4x4','SUV',2025,'Hybrid'],['BMW','7 Series','Luxury Sedan','Sedan',2025,'Hybrid'],['BMW','5 Series','Luxury Sedan','Sedan',2025,'Petrol'],
  ['BMW','iX','Electric & Hybrid','SUV',2025,'Electric'],['BMW','M4 Competition','Sports','Coupe',2025,'Petrol'],
  ['Mercedes-Benz','G-Class','Luxury 4x4','SUV',2025,'Petrol'],['Mercedes-Benz','S-Class','Luxury Sedan','Sedan',2025,'Hybrid'],
  ['Mercedes-Benz','E-Class','Luxury Sedan','Sedan',2025,'Hybrid'],['Mercedes-Benz','EQS','Electric & Hybrid','Sedan',2025,'Electric'],
  ['Mercedes-Benz','Sprinter','Commercial','Van',2025,'Diesel'],
  ['Audi','A8','Luxury Sedan','Sedan',2025,'Hybrid'],['Audi','A6','Luxury Sedan','Sedan',2025,'Petrol'],
  ['Genesis','G90','Luxury Sedan','Sedan',2025,'Petrol'],['Honda','Civic','Family','Sedan',2025,'Hybrid'],['Honda','Accord','Family','Sedan',2024,'Hybrid'],
  ['Honda','CR-V','Family','SUV',2025,'Hybrid'],['Hyundai','Elantra','Economy','Sedan',2025,'Petrol'],['Hyundai','Sonata','Economy','Sedan',2025,'Hybrid'],
  ['Hyundai','Staria','Commercial','Van',2025,'Diesel'],['Kia','Sportage','Family','SUV',2025,'Hybrid'],['Mazda','CX-5','Family','SUV',2025,'Petrol'],
  ['Volkswagen','Tiguan','Family','SUV',2025,'Petrol'],['Isuzu','D-Max','Pickup','Pickup',2025,'Diesel'],
  ['Chevrolet','Colorado','Pickup','Pickup',2025,'Diesel'],['Porsche','911','Sports','Coupe',2025,'Petrol'],['Porsche','718','Sports','Convertible',2024,'Petrol'],
  ['Porsche','Taycan','Electric & Hybrid','Sedan',2025,'Electric'],['Tesla','Model S','Electric & Hybrid','Sedan',2025,'Electric'],
  ['Tesla','Model 3','Electric & Hybrid','Sedan',2025,'Electric'],['Tesla','Model Y','Electric & Hybrid','SUV',2025,'Electric'],
]

const allSeeds = seeds

export const demoVehicles: Vehicle[] = allSeeds.map(([brand, model, category, bodyType, year, fuel], index) => {
  const media = buildVehicleMedia(brand, model, year, index + 1)
  return {
    id: index + 1,
    brand,
    model,
    year,
    category,
    bodyType,
    price: 0,
    ...media,
    accent: '#c9a66b',
    power: 'Specification awaiting verification',
    drive: 'Drivetrain awaiting verification',
    speed: 'Specification pending',
    fuel,
    transmission: index % 3 === 0 ? 'Automatic' : 'Automatic',
    engine: 'Engine awaiting verification',
    seats: 0,
    inventory: 0,
    description: `Demonstration catalog entry for ${brand} ${model}. Specifications and stock require administrator verification.`,
    condition: 'New',
    mileage: 0,
    city: ['N\'Djamena','Moundou','Sarh','Abéché'][index % 4],
    country: 'TD',
    listingType: 'CHAD',
    availability: 'DEMONSTRATION_CATALOG',
    verified: false,
    seller: 'Demonstration showroom',
    demo: true,
    inventoryStatus: 'DEMONSTRATION_CATALOG',
    modelYearVerification: 'AWAITING_VERIFICATION',
    generation: 'Regional generation awaiting verification',
    trim: 'Trim awaiting verification',
  }
})

const mandatoryToyota: Array<[string, string, number, string]> = [
  ['Corolla', 'Family', 2025, 'Petrol'],
  ['Camry', 'Luxury Sedan', 2025, 'Hybrid'],
  ['Veloz', 'Family', 2025, 'Petrol'],
  ['Urban Cruiser', 'Economy', 2025, 'Petrol'],
  ['RAV4', 'Family', 2025, 'Hybrid'],
  ['Land Cruiser', 'Luxury 4x4', 2025, 'Diesel'],
  ['Land Cruiser Prado', 'Luxury 4x4', 2025, 'Petrol'],
]

const existingKeys = new Set(demoVehicles.map(vehicle => `${vehicle.brand}-${vehicle.model}-${vehicle.year}`))
for (const [model, category, year, fuel] of mandatoryToyota) {
  const key = `Toyota-${model}-${year}`
  if (existingKeys.has(key)) continue
  const media = buildVehicleMedia('Toyota', model, year, demoVehicles.length + 1)

  demoVehicles.push({
    id: demoVehicles.length + 1,
    brand: 'Toyota',
    model,
    year,
    category,
    bodyType: category === 'Luxury 4x4' ? 'SUV' : 'Sedan',
    price: 0,
    ...media,
    accent: '#c9a66b',
    power: 'Specification awaiting verification',
    drive: 'Drivetrain awaiting verification',
    speed: 'Specification awaiting verification',
    fuel,
    transmission: 'Transmission awaiting verification',
    engine: 'Engine awaiting verification',
    seats: 0,
    inventory: 0,
    description: `Demonstration catalog entry for Toyota ${model} ${year}. This model-year, generation, trim and specifications require manufacturer and regional verification before publication as inventory.`,
    condition: 'New',
    mileage: 0,
    city: 'N\'Djamena',
    country: 'TD',
    listingType: 'CHAD',
    availability: 'DEMONSTRATION_CATALOG',
    verified: false,
    seller: 'Demonstration showroom',
    demo: true,
    inventoryStatus: 'DEMONSTRATION_CATALOG',
    modelYearVerification: 'AWAITING_VERIFICATION',
    generation: 'Regional generation awaiting verification',
    trim: 'Trim awaiting verification',
  })
  existingKeys.add(key)
}

const additionalDemonstrationModels: Array<[string, string, string, string, number, string]> = [
  ['Toyota','Fortuner','Luxury 4x4','SUV',2025,'Diesel'],
  ['Toyota','Yaris','Economy','Hatchback',2025,'Petrol'],
  ['Toyota','Corolla Cross','Family','SUV',2025,'Hybrid'],
  ['Toyota','C-HR','Economy','SUV',2025,'Hybrid'],
  ['Toyota','4Runner','Luxury 4x4','SUV',2025,'Petrol'],
  ['Toyota','Sequoia','Luxury 4x4','SUV',2025,'Hybrid'],
  ['Toyota','Tundra','Pickup','Pickup',2025,'Petrol'],
  ['Toyota','Tacoma','Pickup','Pickup',2025,'Petrol'],
  ['Toyota','Sienna','Commercial','Van',2025,'Hybrid'],
  ['Toyota','Avanza','Family','Van',2025,'Petrol'],
  ['Lexus','LX570','Luxury 4x4','SUV',2025,'Petrol'],
  ['Lexus','LX600','Luxury 4x4','SUV',2025,'Petrol'],
  ['Mercedes-Benz','GLS','Luxury 4x4','SUV',2025,'Hybrid'],
  ['Mercedes-Benz','GLE','Luxury 4x4','SUV',2025,'Hybrid'],
  ['Mercedes-Benz','GLC','Luxury 4x4','SUV',2025,'Hybrid'],
  ['Mercedes-Benz','C-Class','Luxury Sedan','Sedan',2025,'Hybrid'],
  ['BMW','X6','Luxury 4x4','SUV',2025,'Hybrid'],
  ['BMW','X7','Luxury 4x4','SUV',2025,'Hybrid'],
  ['BMW','3 Series','Luxury Sedan','Sedan',2025,'Petrol'],
  ['Range Rover','Velar','Luxury 4x4','SUV',2025,'Hybrid'],
  ['Range Rover','Evoque','Luxury 4x4','SUV',2025,'Hybrid'],
  ['Range Rover','Discovery','Luxury 4x4','SUV',2025,'Hybrid'],
  ['Nissan','Patrol Safari','Luxury 4x4','SUV',2025,'Petrol'],
  ['Nissan','Pathfinder','Family','SUV',2025,'Hybrid'],
  ['Mitsubishi','Pajero Sport','Luxury 4x4','SUV',2025,'Diesel'],
]

for (const [brand, model, category, bodyType, year, fuel] of additionalDemonstrationModels) {
  const key = `${brand}-${model}-${year}`
  if (existingKeys.has(key)) continue
  const media = buildVehicleMedia(brand, model, year, demoVehicles.length + 1)
  demoVehicles.push({
    id: demoVehicles.length + 1,
    brand,
    model,
    year,
    category,
    bodyType,
    price: 0,
    ...media,
    accent: '#c9a66b',
    power: 'Specification awaiting verification',
    drive: 'Drivetrain awaiting verification',
    speed: 'Specification awaiting verification',
    fuel,
    transmission: 'Transmission awaiting verification',
    engine: 'Engine awaiting verification',
    seats: 0,
    inventory: 0,
    description: `Demonstration catalog entry for ${brand} ${model}. Specifications and stock require administrator verification.`,
    condition: 'New',
    mileage: 0,
    city: 'N\'Djamena',
    country: 'TD',
    listingType: 'CHAD',
    availability: 'DEMONSTRATION_CATALOG',
    verified: false,
    seller: 'Demonstration showroom',
    demo: true,
    inventoryStatus: 'DEMONSTRATION_CATALOG',
    modelYearVerification: 'AWAITING_VERIFICATION',
    generation: 'Regional generation awaiting verification',
    trim: 'Trim awaiting verification',
  })
  existingKeys.add(key)
}
