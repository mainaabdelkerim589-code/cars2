import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { createBrandedVehicleFallback, demoVehicles, type Vehicle, type VehicleView } from './data/catalog'
import SmartVehicleRequestCard from './components/SmartVehicleRequestCard'
import ar from './i18n/ar.json'
import fr from './i18n/fr.json'
import en from './i18n/en.json'
import { detectInitialMarket, type Language } from './lib/market'
import type { RequestCardDraft, RequestCardField, RequestCardKind } from './lib/request-card'
import './App.css'

const Vehicle3DViewer = lazy(() => import('./components/Vehicle3DViewer'))

const vehicles = demoVehicles
const vehicleImageFallbackLabels: Record<Language, string> = {
  ar: ar.media.illustrative,
  fr: fr.media.illustrative,
  en: en.media.illustrative,
}
const heroImageNotes: Record<Language, { alt: string; note: string }> = {
  ar: {
    alt: 'صورة فوتوغرافية لسيارة تويوتا لاند كروزر في صحراء الإمارات العربية المتحدة؛ الصورة توضيحية وليست من تشاد.',
    note: 'صورة توضيحية من الإمارات العربية المتحدة · ليست صورة من تشاد',
  },
  fr: {
    alt: 'Photographie d’un Toyota Land Cruiser dans un désert des Émirats arabes unis ; image illustrative, non prise au Tchad.',
    note: 'Image illustrative des Émirats arabes unis · pas une photo du Tchad',
  },
  en: {
    alt: 'Photograph of a Toyota Land Cruiser in a desert in the United Arab Emirates; illustrative image, not photographed in Chad.',
    note: 'Illustrative UAE image · not a photograph of Chad',
  },
}

function VehicleImage({ vehicle, language, loading = 'lazy' }: {
  vehicle: Vehicle
  language: Language
  loading?: 'eager' | 'lazy'
}) {
  const [failed, setFailed] = useState(false)
  const isPlaceholder = failed || vehicle.image.startsWith('data:image/svg+xml')
  const image = failed
    ? createBrandedVehicleFallback(vehicle.brand, vehicle.model, vehicle.year)
    : vehicle.image

  return <span className="vehicle-image">
    <img
      src={image}
      alt={`${vehicle.brand} ${vehicle.model} ${vehicle.year}${isPlaceholder ? ` — ${vehicleImageFallbackLabels[language]}` : ''}`}
      loading={loading}
      onError={() => setFailed(true)}
    />
    {isPlaceholder && <span className="vehicle-image-note" aria-hidden="true">{vehicleImageFallbackLabels[language]}</span>}
  </span>
}

export function openWhatsApp(message?: string) {
  const number = '23585797775'
  const language = localStorage.getItem('motorverse-language') || 'ar'
  const defaultMessage = language === 'ar'
    ? 'مرحباً موتورفيرس، أريد الاستفسار عن خدمة سيارات.'
    : language === 'fr'
      ? 'Bonjour MOTORVERSE, je souhaite obtenir des informations sur vos véhicules.'
      : 'Hello MOTORVERSE, I would like information about your vehicles.'
  window.open(`https://wa.me/${number}?text=${encodeURIComponent(message || defaultMessage)}`, '_blank', 'noopener,noreferrer')
}

function usableVehicleValue(value: string | number) {
  const text = String(value).trim()
  return Boolean(text) && !/awaiting|pending|verification required/i.test(text) && text !== '0'
}

function catalogRequestDraft(
  vehicle: Vehicle,
  kind: RequestCardKind,
  returnPage: string,
  dict: any,
  selectedFields: RequestCardField[] = [],
): RequestCardDraft {
  const unverified = !vehicle.verified
  const fields: RequestCardField[] = [
    { label: dict.requestCard.catalogVehicleId, value: `MV-${vehicle.id}` },
    {
      label: `${dict.sourcing.year}${vehicle.modelYearVerification === 'VERIFIED' ? '' : ` · ${dict.requestCard.unverified}`}`,
      value: String(vehicle.year),
    },
  ]

  for (const [label, value] of [
    [dict.sourcing.generation, vehicle.generation],
    [dict.sourcing.trim, vehicle.trim],
    [dict.requestCard.engine, vehicle.engine],
    [dict.sourcing.fuel, vehicle.fuel],
    [dict.sourcing.transmission, vehicle.transmission],
  ] as const) {
    if (usableVehicleValue(value)) {
      const localizedValue = dict.requestCard.fuelTypes[value] || dict.requestCard.transmissions[value] || value
      fields.push({ label: `${label}${unverified ? ` · ${dict.requestCard.unverified}` : ''}`, value: localizedValue })
    }
  }

  if (vehicle.verified && vehicle.price > 0) {
    fields.push({
      label: dict.requestCard.priceXaf,
      value: `${new Intl.NumberFormat('fr-TD').format(vehicle.price)} XAF`,
    })
  }

  return {
    kind,
    vehicleName: `${vehicle.brand} ${vehicle.model}`,
    year: vehicle.year,
    image: vehicle.image.startsWith('data:image/svg+xml') ? null : vehicle.image,
    vehicleId: vehicle.id,
    returnPage,
    fields: [...fields, ...selectedFields],
    summary: '',
  }
}

function App() {
  const initialMarket = detectInitialMarket()
  const [page, setPage] = useState(location.hash.replace('#/', '') || 'home')
  const [selected, setSelected] = useState<Vehicle>(vehicles[0])
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('All')
  const [language, setLanguage] = useState<Language>(initialMarket.language)
  const dictionaries = { ar, fr, en }
  const dict = dictionaries[language] as any
  const [favorites, setFavorites] = useState<number[]>(() => JSON.parse(localStorage.getItem('motorverse-favorites') || '[]'))
  const [cart, setCart] = useState<number[]>(() => JSON.parse(localStorage.getItem('motorverse-cart') || '[]'))
  const [menu, setMenu] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [toast, setToast] = useState('')
  const [languageMenu, setLanguageMenu] = useState(false)
  const [requestDraft, setRequestDraft] = useState<RequestCardDraft | null>(null)
  const languageMenuRef = useRef<HTMLDivElement>(null)
  const languageButtonRef = useRef<HTMLButtonElement>(null)
  const rtl = language === 'ar'

  useEffect(() => {
    const h = () => {
      const next = location.hash.replace('#/', '') || 'home'
      setPage(next)
      if (next !== 'request-card') setRequestDraft(null)
    }
    window.addEventListener('hashchange', h)
    return () => window.removeEventListener('hashchange', h)
  }, [])
  useEffect(() => {
    const updateScroll = () => setScrolled(window.scrollY > 12)
    updateScroll()
    window.addEventListener('scroll', updateScroll, { passive: true })
    return () => window.removeEventListener('scroll', updateScroll)
  }, [])
  useEffect(() => {
    if (!menu) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') setMenu(false) }
    window.addEventListener('keydown', closeOnEscape)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', closeOnEscape)
    }
  }, [menu])
  useEffect(() => {
    if (!languageMenu) return
    const closeOnOutsidePointer = (event: PointerEvent) => {
      if (event.target instanceof Node && !languageMenuRef.current?.contains(event.target)) setLanguageMenu(false)
    }
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setLanguageMenu(false)
        languageButtonRef.current?.focus()
      }
    }
    window.addEventListener('pointerdown', closeOnOutsidePointer)
    window.addEventListener('keydown', closeOnEscape)
    return () => {
      window.removeEventListener('pointerdown', closeOnOutsidePointer)
      window.removeEventListener('keydown', closeOnEscape)
    }
  }, [languageMenu])
  useEffect(() => localStorage.setItem('motorverse-favorites', JSON.stringify(favorites)), [favorites])
  useEffect(() => localStorage.setItem('motorverse-cart', JSON.stringify(cart)), [cart])
  useEffect(() => { document.documentElement.dir = rtl ? 'rtl' : 'ltr'; document.documentElement.lang = language }, [rtl, language])
  const setMarketLanguage = (next: Language) => {
    setLanguage(next); localStorage.setItem('motorverse-language', next)
  }

  const navigate = (next: string) => { if (next !== 'request-card') setRequestDraft(null); location.hash = `/${next}`; setPage(next); setMenu(false); setLanguageMenu(false); window.scrollTo({ top: 0, behavior: 'smooth' }) }
  const openRequestCard = (draft: RequestCardDraft) => {
    setRequestDraft(draft)
    navigate('request-card')
  }
  const requestCatalogVehicle = (vehicle: Vehicle, kind: RequestCardKind = 'purchase') => {
    openRequestCard(catalogRequestDraft(vehicle, kind, page, dict))
  }
  const notify = (message: string) => { setToast(message); window.setTimeout(() => setToast(''), 2600) }
  const toggleFavorite = (id: number) => setFavorites(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id])
  const addToCart = (vehicle: Vehicle) => {
    if (cart.includes(vehicle.id)) return notify(`${vehicle.model} is already in your collection`)
    setCart(prev => [...prev, vehicle.id]); notify(`${vehicle.model} added to your collection`)
  }

  const filtered = useMemo(() => vehicles.filter(v =>
    (category === 'All' || v.category === category) &&
    `${v.brand} ${v.model} ${v.category}`.toLowerCase().includes(search.toLowerCase())
  ), [search, category])

  const carCount = cart.length

  return (
    <div className="app" dir={rtl ? 'rtl' : 'ltr'}>
      <header className={`nav ${scrolled ? 'is-scrolled' : ''}`}>
        <button className="brand" onClick={() => navigate('home')} aria-label="Motorverse home">
          <span className="brand-mark">M</span><span>MOTORVERSE</span>
        </button>
        <nav className="nav-links" aria-label={dict.nav.primary}>
          {[
            ['home', dict.nav.home],
            ['catalog', dict.nav.vehicles],
            ['find-car', dict.nav.buyCar],
            ['about', dict.nav.about],
            ['contact', dict.nav.contact],
          ].map(([destination, label]) => <button key={destination} className={page === destination || (destination === 'catalog' && ['vehicle', 'details'].includes(page)) ? 'active' : ''} onClick={() => navigate(destination)}>{label}</button>)}
        </nav>
        <div className="nav-actions">
          <div className="language-menu">
            <button
              ref={languageButtonRef}
              className="icon-button globe"
              onClick={() => setLanguageMenu(!languageMenu)}
              title={dict.nav.language}
              aria-label={dict.nav.language}
              aria-expanded={languageMenu}
              aria-controls="language-options"
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="9" />
                <path d="M3.5 12h17M12 3c2.4 2.4 3.6 5.4 3.6 9s-1.2 6.6-3.6 9m0-18C9.6 5.4 8.4 8.4 8.4 12s1.2 6.6 3.6 9" />
              </svg>
            </button>
            {languageMenu && <div id="language-options" ref={languageMenuRef} className="language-options" role="group" aria-label={dict.nav.language}>
              {([['ar','العربية'],['fr','Français'],['en','English']] as const).map(([code,label]) => <button key={code} className={language === code ? 'active' : ''} onClick={() => { setMarketLanguage(code); setLanguageMenu(false) }}>{label}</button>)}
            </div>}
            <span className="language-code">{language.toUpperCase()}</span>
          </div>
          <button className="requests-button" onClick={() => navigate('my-requests')}>{dict.nav.requests}</button>
          <button className="whatsapp-button" onClick={() => navigate('contact')}>{dict.nav.contact}</button>
          <button className="menu-button" onClick={() => setMenu(!menu)} aria-label={menu ? dict.common.close : dict.nav.menu} aria-expanded={menu} aria-controls="mobile-navigation">{menu ? '×' : '☰'}</button>
        </div>
      </header>
      {menu && <div className="mobile-menu-backdrop" onClick={() => setMenu(false)}>
        <nav id="mobile-navigation" className="mobile-menu-panel" aria-label={dict.nav.mobile} onClick={event => event.stopPropagation()}>
          <div className="mobile-menu-heading"><span className="eyebrow">{dict.nav.menu}</span><button className="mobile-menu-close" onClick={() => setMenu(false)} aria-label={dict.common.close}>×</button></div>
          {[
            ['home', dict.nav.home],
            ['catalog', dict.nav.vehicles],
            ['find-car', dict.nav.buyCar],
            ['about', dict.nav.about],
            ['contact', dict.nav.contact],
            ['showroom', dict.nav.showroom],
            ['configurator', dict.nav.configure],
            ['compare', dict.nav.compare],
            ['my-requests', dict.nav.requests],
            ['favorites', dict.nav.favorites],
          ].map(([destination, label]) => <button key={destination} className={page === destination ? 'active' : ''} onClick={() => navigate(destination)}>{label}<span aria-hidden="true">→</span></button>)}
          <div className="mobile-language">
            <span>{dict.nav.language}</span>
            <div>{([['ar','العربية'],['fr','Français'],['en','English']] as const).map(([code,label]) => <button key={code} className={language === code ? 'active' : ''} onClick={() => setMarketLanguage(code)}>{label}</button>)}</div>
          </div>
          <button className="mobile-contact-action" onClick={() => navigate('contact')}>{dict.nav.consultation}<span>↗</span></button>
        </nav>
      </div>}

      {page === 'home' && <Home navigate={navigate} setSelected={setSelected} addToCart={addToCart} toggleFavorite={toggleFavorite} favorites={favorites} dict={dict} language={language} onRequestCard={requestCatalogVehicle} />}
      {page === 'catalog' && <Catalog vehicles={filtered} search={search} setSearch={setSearch} category={category} setCategory={setCategory} dict={dict} language={language} navigate={navigate} setSelected={setSelected} toggleFavorite={toggleFavorite} favorites={favorites} onRequestCard={requestCatalogVehicle} />}
      {page === 'brands' && <Brands navigate={navigate} />}
      {(page === 'vehicle' || page === 'details') && <Details vehicle={selected} navigate={navigate} addToCart={addToCart} toggleFavorite={toggleFavorite} favorite={favorites.includes(selected.id)} dict={dict} language={language} onRequestCard={requestCatalogVehicle} />}
      {page === 'showroom' && <Showroom key={selected.id} selected={selected} setSelected={setSelected} navigate={navigate} addToCart={addToCart} dict={dict} language={language} />}
      {page === 'configurator' && <Configurator key={selected.id} selected={selected} setSelected={setSelected} dict={dict} language={language} onRequestCard={openRequestCard} />}
      {page === 'finder' && <Finder navigate={navigate} setSelected={setSelected} language={language} />}
      {page === 'find-car' && <FindMyCar navigate={navigate} dict={dict} onRequestCard={openRequestCard} />}
      {page === 'appointment' && <Appointment navigate={navigate} dict={dict} />}
      {page === 'my-requests' && <MyRequests navigate={navigate} dict={dict} />}
      {page === 'compare' && <Compare navigate={navigate} setSelected={setSelected} dict={dict} language={language} />}
      {page === 'favorites' && <Favorites vehicles={vehicles.filter(v => favorites.includes(v.id))} navigate={navigate} setSelected={setSelected} toggleFavorite={toggleFavorite} onRequestCard={requestCatalogVehicle} dict={dict} language={language} />}
      {page === 'success' && <Success navigate={navigate} />}
      {page === 'tracking' && <Tracking navigate={navigate} />}
      {page === 'account' && <Account navigate={navigate} />}
      {page === 'cart' && <Cart ids={cart} setCart={setCart} navigate={navigate} language={language} />}
      {page === 'checkout' && <Checkout ids={cart} setCart={setCart} navigate={navigate} />}
      {page === 'import' && <ImportInquiry vehicle={selected} navigate={navigate} />}
      {page === 'admin' && <Admin navigate={navigate} />}
      {page === 'about' && <About dict={dict} navigate={navigate} />}
      {page === 'contact' && <Contact dict={dict} navigate={navigate} />}
      {page === 'request-card' && requestDraft && <SmartVehicleRequestCard draft={requestDraft} language={language} rtl={rtl} copy={dict.requestCard} onBack={() => navigate(requestDraft.returnPage)} />}

      <Footer navigate={navigate} dict={dict} />
      <button className="floating-whatsapp" onClick={() => openWhatsApp()} aria-label="Contact MOTORVERSE on WhatsApp">☏<span>WhatsApp</span></button>
      {toast && <div className="toast">{toast}</div>}
    </div>
  )
}

function localAvailabilityLabel(vehicle: Vehicle, dict: any) {
  const verified = JSON.parse(localStorage.getItem('motorverse-verified') || '[]') as string[]
  if (vehicle.inventoryStatus === 'LOCALLY_AVAILABLE' && verified.includes(String(vehicle.id))) return dict.market.availableChad
  if (vehicle.inventoryStatus === 'RESERVED') return 'Reserved'
  if (vehicle.inventoryStatus === 'UNAVAILABLE') return 'Unavailable'
  if (vehicle.inventoryStatus === 'VEHICLE_SOURCING_REQUEST') return dict.market.import
  return 'Demonstration catalog — awaiting local verification'
}

function Home({ navigate, setSelected, addToCart, toggleFavorite, favorites, dict, language, onRequestCard }: any) {
  return (
    <>
      <main className="hero">
        <div className="hero-bg" role="img" aria-label={heroImageNotes[language].alt} />
        <div className="hero-overlay" />
        <div className="hero-copy">
          <p className="eyebrow">{dict.market.chadCollection} <span>{dict.market.notVerified}</span></p>
          <h1>{dict.home.title}</h1>
          <p className="hero-lead">{dict.home.subtitle}</p>
          <div className="hero-actions">
            <button className="primary" onClick={() => navigate('catalog')}>{dict.home.explore} <span>→</span></button>
            <button className="text-link" onClick={() => navigate('find-car')}>{dict.nav.finder} <span>◯</span></button>
          </div>
        </div>
        <div className="hero-spec">
          <div><strong>4x4</strong><small></small><span>Local capability</span></div>
          <div><strong>Chad</strong><small></small><span>Primary market</span></div>
          <div><strong>Pro</strong><small></small><span>Inspection service</span></div>
        </div>
        <span className="hero-image-note">{heroImageNotes[language].note}</span>
        <div className="scroll-cue"><span />Discover</div>
      </main>

      <section className="section featured">
        <div className="section-heading">
          <div><p className="eyebrow">{dict.market.chadCollection}</p><h2>{dict.home.featured}</h2></div>
          <button className="text-link dark" onClick={() => navigate('catalog')}>{dict.home.viewAll} <span>→</span></button>
        </div>
        <div className="vehicle-grid">
          {vehicles.slice(0, 3).map(v => (
            <article className="vehicle-card" key={v.id}>
              <button className={`favorite ${favorites.includes(v.id) ? 'active' : ''}`} onClick={() => toggleFavorite(v.id)}>♡</button>
              <button className="card-image" onClick={() => { setSelected(v); navigate('vehicle') }}><VehicleImage vehicle={v} language={language} /></button>
              <div className="card-body">
                <p>{v.brand} · {v.year}</p>
                <h3>{v.model}</h3>
                <div className="card-meta"><span>{v.category}</span><span>{dict.market.demo}</span></div>
                <button className="card-action" onClick={() => onRequestCard(v)}>{dict.common.requestPrice} <span>→</span></button>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="service-section" aria-labelledby="services-title">
        <div className="section-heading">
          <div><p className="eyebrow">{dict.home.servicesEyebrow}</p><h2 id="services-title">{dict.home.servicesTitle}</h2></div>
        </div>
        <div className="service-grid">
          {[
            { key: 'cars', destination: 'catalog', vehicle: vehicles[0] },
            { key: 'showroom', destination: 'showroom', vehicle: vehicles[6] },
            { key: 'customization', destination: 'configurator', vehicle: vehicles[7] },
            { key: 'comparison', destination: 'compare', vehicle: vehicles[9] },
          ].map(({ key, destination, vehicle }) => <button className={`service-card service-${key}`} key={key} onClick={() => navigate(destination)}>
            <VehicleImage vehicle={vehicle} language={language} />
            <span className="service-card-content">
              <span className="service-card-index">{dict.home.services[key].index}</span>
              <strong>{dict.home.services[key].title}</strong>
              <span>{key === 'showroom' ? dict.showroom.fallback : dict.home.services[key].description}</span>
              <span className="service-card-action">{dict.home.services[key].action}<b aria-hidden="true">↗</b></span>
            </span>
          </button>)}
        </div>
      </section>

      <section className="experience">
        <div className="experience-bg" />
        <div className="experience-content">
          <p className="eyebrow">{dict.home.experienceEyebrow}</p>
          <h2>{dict.home.experienceTitle}</h2>
          <p>{dict.home.experienceDescription}</p>
          <button className="primary" onClick={() => navigate('showroom')}>{dict.home.experienceAction} <span>→</span></button>
        </div>
      </section>

      <section className="section toyota-section">
        <div className="section-heading">
          <div><p className="eyebrow">TOYOTA</p><h2>{dict.home.toyotaTitle || 'Toyota, selected for Chad.'}</h2></div>
          <button className="text-link dark" onClick={() => navigate('catalog')}>{dict.home.exploreToyota} <span>→</span></button>
        </div>
        <div className="toyota-grid">
          {['Corolla','Camry','Veloz','Urban Cruiser','RAV4','Land Cruiser','Land Cruiser Prado'].map(model => (
            <button key={model} onClick={() => navigate('catalog')}><span>Toyota</span><strong>{model}</strong><small>{dict.market.demo}</small></button>
          ))}
        </div>
      </section>
    </>
  )
}

function Catalog({ vehicles, search, setSearch, category, setCategory, dict, language, navigate, setSelected, toggleFavorite, favorites, onRequestCard }: any) {
  const [sort, setSort] = useState('featured')
  const [manufacturer, setManufacturer] = useState('All')
  const [condition, setCondition] = useState('All')
  const [year, setYear] = useState('All')
  const [fuel, setFuel] = useState('All')
  const [transmission, setTransmission] = useState('All')
  const [availability, setAvailability] = useState('All')
  const base = vehicles.filter(v =>
    (manufacturer === 'All' || v.brand === manufacturer) &&
    (condition === 'All' || v.condition === condition) &&
    (year === 'All' || String(v.year) === year) &&
    (fuel === 'All' || v.fuel === fuel) &&
    (transmission === 'All' || v.transmission === transmission) &&
    (availability === 'All' || v.inventoryStatus === availability)
  )
  const ordered = useMemo(() => {
    const copy = [...base]
    if (sort === 'name') return copy.sort((a, b) => a.model.localeCompare(b.model))
    if (sort === 'newest') return copy.sort((a, b) => b.year - a.year)
    return copy
  }, [base, sort])
  return (
    <main className="inner-page">
      <div className="page-head"><p className="eyebrow">{dict.market.chadCollection}</p><h1>{dict.catalog.title}</h1></div>
      <div className="catalog-tools">
        <label className="search"><span>⌕</span><input value={search} onChange={e => setSearch(e.target.value)} placeholder={dict.catalog.search} /></label>
        <div className="filters">{['All', 'Sports', 'Supercar', 'Luxury 4x4', 'Luxury Sedan', 'Family', 'Pickup', 'Electric & Hybrid', 'Commercial'].map(c => <button className={category === c ? 'active' : ''} onClick={() => setCategory(c)} key={c}>{c}</button>)}</div>
        <div className="advanced-filters">
          <select value={manufacturer} onChange={e => setManufacturer(e.target.value)} aria-label="Manufacturer"><option value="All">All manufacturers</option>{[...new Set(base.map(v => v.brand))].sort().map(v => <option key={v}>{v}</option>)}</select>
          <select value={condition} onChange={e => setCondition(e.target.value)} aria-label="Condition"><option value="All">All conditions</option><option>New</option><option>Used</option></select>
          <select value={year} onChange={e => setYear(e.target.value)} aria-label="Model year"><option value="All">All years</option>{[...new Set(base.map(v => v.year))].sort((a,b)=>b-a).map(v => <option key={v} value={v}>{v}</option>)}</select>
          <select value={fuel} onChange={e => setFuel(e.target.value)} aria-label="Fuel type"><option value="All">All fuel types</option>{[...new Set(base.map(v => v.fuel))].sort().map(v => <option key={v}>{v}</option>)}</select>
          <select value={transmission} onChange={e => setTransmission(e.target.value)} aria-label="Transmission"><option value="All">All transmissions</option>{[...new Set(base.map(v => v.transmission))].sort().map(v => <option key={v}>{v}</option>)}</select>
          <select value={availability} onChange={e => setAvailability(e.target.value)} aria-label="Inventory status"><option value="All">All availability states</option>{['DEMONSTRATION_CATALOG','LOCALLY_AVAILABLE','RESERVED','UNAVAILABLE','VEHICLE_SOURCING_REQUEST'].map(v => <option key={v} value={v}>{v.replaceAll('_',' ').toLowerCase()}</option>)}</select>
        </div>
        <select className="catalog-sort" value={sort} onChange={e => setSort(e.target.value)} aria-label="Sort vehicles">
          <option value="featured">Featured</option>
          <option value="newest">Newest model year</option>
          <option value="name">Model name</option>
        </select>
      </div>
      <p className="result-count">{ordered.length} vehicles found</p>
      <div className="vehicle-grid catalog-grid">
        {ordered.map((v: Vehicle) => (
          <article className="vehicle-card" key={v.id}>
            <button className={`favorite ${favorites.includes(v.id) ? 'active' : ''}`} onClick={() => toggleFavorite(v.id)}>♡</button>
            <button className="card-image" onClick={() => { setSelected(v); navigate('vehicle') }}><VehicleImage vehicle={v} language={language} /></button>
            <div className="card-body"><p>{v.brand} · {v.year} · {v.demo ? dict.market.demo : ''}</p><h3>{v.model}</h3><div className="availability-label">{localAvailabilityLabel(v, dict)}</div><div className="card-meta"><span>{v.category}</span><span>{dict.common.requestPrice}</span></div><button className="card-action" onClick={() => onRequestCard(v)}>{dict.common.requestPrice} <span>→</span></button></div>
          </article>
        ))}
      </div>
    </main>
  )
}

function Brands({ navigate }: any) {
  const brands = ['Mercedes-Benz', 'BMW', 'Porsche', 'Ferrari', 'Lamborghini', 'Audi', 'Bentley', 'Rolls-Royce', 'Toyota', 'Tesla', 'Range Rover', 'McLaren']
  return <main className="inner-page"><div className="page-head"><p className="eyebrow">WORLD OF AUTOMOTIVE</p><h1>Explore brands.</h1></div><div className="brand-grid">{brands.map((brand, i) => <button key={brand} onClick={() => navigate('catalog')}><span>0{i + 1}</span><strong>{brand}</strong><small>Explore collection →</small></button>)}</div></main>
}

function Details({ vehicle, navigate, toggleFavorite, favorite, dict, language, onRequestCard }: any) {
  const localVerified = JSON.parse(localStorage.getItem('motorverse-verified') || '[]').includes(String(vehicle.id))
  return <main className="detail-page">
    <button className="back" onClick={() => navigate('catalog')}>← {dict.common.back}</button>
    <div className="detail-hero" style={{ backgroundImage: `linear-gradient(90deg, rgba(8,9,11,.92), rgba(8,9,11,.1)), url(${vehicle.image})` }}>
      <div>
        <p className="eyebrow">{vehicle.brand} · {vehicle.year} · {vehicle.demo ? 'Demonstration listing' : ''}</p>
        <h1>{vehicle.model}</h1>
        <p className="detail-desc">{vehicle.description}</p>
        <div className="detail-market"><strong className="detail-price">{dict.common.requestPrice}</strong></div>
        {vehicle.listingType === 'CHAD' && <p className="availability-label">{localVerified ? dict.common.verifiedListing : dict.common.demoListing}</p>}
        <div className="detail-actions">
          <button className="primary" onClick={() => onRequestCard(vehicle)}>
            {dict.common.requestPrice} <span>→</span>
          </button>
          <button className="outline" onClick={() => toggleFavorite(vehicle.id)}>{favorite ? 'Saved' : 'Save vehicle'} ♡</button>
        </div>
        {vehicle.image.startsWith('data:image/svg+xml') && <span className="vehicle-image-note detail-media-note">{vehicleImageFallbackLabels[language]}</span>}
      </div>
    </div>
    <div className="spec-strip">{[['Power', vehicle.power], ['Drivetrain', vehicle.drive], ['Top speed', vehicle.speed], ['Fuel', vehicle.fuel], ['Seats', vehicle.seats], ['Condition', vehicle.condition], ['City', vehicle.city], ['Mileage', vehicle.mileage === 0 ? '0 km' : `${vehicle.mileage} km`]].map(([a,b]) => <div key={a}><span>{a}</span><strong>{b}</strong></div>)}</div>
  </main>
}

function Showroom({ selected, setSelected, navigate, addToCart, dict, language }: any) {
  const [quality, setQuality] = useState('BALANCED')
  const [view, setView] = useState<'Exterior' | 'Side' | VehicleView>('Exterior')
  const [zoom, setZoom] = useState(100)
  const [autoRotate, setAutoRotate] = useState(false)
  const [environment, setEnvironment] = useState('N\'Djamena')
  const [lighting, setLighting] = useState('Studio')
  const dragStart = useRef<number | null>(null)
  const imageViews = useMemo(
    () => (['Front', 'Rear', 'Left', 'Right', 'Interior'] as const).filter(mode => selected.mediaViews?.[mode]),
    [selected.mediaViews],
  )
  const hasRotation = Boolean(selected.modelUrl) || imageViews.length > 1
  const activeImage = view === 'Exterior'
    ? selected.image
    : view === 'Side'
      ? selected.mediaViews?.Left || selected.mediaViews?.Right || selected.image
      : selected.mediaViews?.[view] || selected.image
  const rotateVehicle = () => {
    if (selected.modelUrl) {
      setAutoRotate(value => !value)
      return
    }
    if (imageViews.length > 1) {
      setView(current => {
        const index = imageViews.indexOf(current as VehicleView)
        return imageViews[(index + 1 + imageViews.length) % imageViews.length]
      })
    }
  }
  useEffect(() => {
    if (!autoRotate || selected.modelUrl || imageViews.length < 2) return
    const timer = window.setInterval(() => {
      setView(current => {
        const index = imageViews.indexOf(current as VehicleView)
        return imageViews[(index + 1 + imageViews.length) % imageViews.length]
      })
    }, 1800)
    return () => window.clearInterval(timer)
  }, [autoRotate, selected.modelUrl, imageViews])
  const resetCamera = () => { setView('Exterior'); setZoom(100); setAutoRotate(false); setEnvironment('N\'Djamena'); setLighting('Studio') }
  const toggleFullscreen = () => {
    const stage = document.querySelector('.showroom-stage')
    if (!document.fullscreenElement) stage?.requestFullscreen?.()
    else document.exitFullscreen?.()
  }
  return <main className="showroom">
    <div
      className={`showroom-stage ${selected.modelUrl ? 'is-3d' : 'is-fallback'}`}
      style={selected.modelUrl ? undefined : {
        backgroundImage: `linear-gradient(100deg, rgba(8,9,11,.9), transparent 60%), url(${activeImage})`,
        backgroundSize: `${zoom}%`,
      }}
      onWheel={selected.modelUrl ? undefined : event => setZoom(z => Math.max(80, Math.min(180, z + (event.deltaY < 0 ? 10 : -10))))}
      onPointerDown={selected.modelUrl || imageViews.length < 2 ? undefined : event => { dragStart.current = event.clientX }}
      onPointerUp={selected.modelUrl || imageViews.length < 2 ? undefined : event => {
        const start = dragStart.current
        dragStart.current = null
        if (start === null || Math.abs(event.clientX - start) < 30) return
        const direction = event.clientX < start ? 1 : -1
        setView(current => {
          const index = imageViews.indexOf(current as VehicleView)
          if (index < 0) return imageViews[direction > 0 ? 0 : imageViews.length - 1]
          return imageViews[(index + direction + imageViews.length) % imageViews.length]
        })
      }}
      onPointerCancel={() => { dragStart.current = null }}
    >
      {selected.modelUrl && (
        <Suspense fallback={<div className="showroom-loader">{dict.showroom.loading || 'Loading 3D model...'}</div>}>
          <Vehicle3DViewer
            modelUrl={selected.modelUrl}
            view={view}
            zoom={zoom}
            autoRotate={autoRotate}
            loadingLabel={dict.showroom.loading || 'Loading 3D model...'}
            errorLabel={dict.showroom.noWebgl || dict.showroom.error || 'The 3D model could not be loaded.'}
          />
        </Suspense>
      )}
      <div className="showroom-info"><p className="eyebrow">{dict.showroom.title} · {dict.showroom.fallback}</p><h1>{selected.brand}<br /><em>{selected.model}</em></h1><p>{selected.description}</p><button className="primary" onClick={() => navigate('configurator')}>{dict.nav.configure} <span>→</span></button></div>
      {selected.image.startsWith('data:image/svg+xml') && <span className="vehicle-image-note showroom-media-note">{vehicleImageFallbackLabels[language]}</span>}
      <div className="showroom-controls" aria-label="Showroom controls">
        <button onClick={rotateVehicle} title={dict.showroom.rotate} disabled={!hasRotation}>{selected.modelUrl ? `${dict.showroom.autoRotate}: ${autoRotate ? 'ON' : 'OFF'}` : dict.showroom.rotate}</button>
        <button onClick={() => setZoom(z => Math.min(180, z + 10))} title={dict.showroom.zoomIn}>＋</button>
        <button onClick={() => setZoom(z => Math.max(80, z - 10))} title={dict.showroom.zoomOut}>−</button>
        {[
          ['Front', dict.showroom.front],
          ['Side', dict.showroom.side],
          ['Rear', dict.showroom.rear],
          ['Left', dict.showroom.left || 'Left'],
          ['Right', dict.showroom.right || 'Right'],
          ['Interior', dict.showroom.interior],
          ['Exterior', dict.showroom.title],
        ].map(([preset,label]) => <button key={preset} className={view === preset ? 'active' : ''} onClick={() => {
          if (preset === 'Side') setView(selected.mediaViews?.Left ? 'Left' : 'Right')
          else setView(preset as typeof view)
        }} disabled={!selected.modelUrl && (preset === 'Exterior' ? false : preset === 'Side' ? !selected.mediaViews?.Left && !selected.mediaViews?.Right : !selected.mediaViews?.[preset as VehicleView])}>{label}</button>)}
        <button onClick={toggleFullscreen} title={dict.showroom.fullscreen}>{dict.showroom.fullscreen}</button>
        <button onClick={resetCamera} title={dict.showroom.reset}>{dict.showroom.reset}</button>
      </div>
      <div className="showroom-settings"><label>{dict.showroom.environment}<select value={environment} onChange={e => setEnvironment(e.target.value)}><option>N'Djamena</option><option>{dict.showroom.title}</option><option>{dict.showroom.road}</option></select></label><label>{dict.showroom.lighting}<select value={lighting} onChange={e => setLighting(e.target.value)}><option>{dict.showroom.studio}</option><option>{dict.showroom.daylight}</option><option>{dict.showroom.evening}</option></select></label></div>
      <div className="quality"><span>QUALITY</span>{['HIGH','BALANCED','LITE'].map(q => <button key={q} className={quality === q ? 'active' : ''} onClick={() => setQuality(q)}>{q}</button>)}</div>
    </div>
    <div className="showroom-picker" dir={document.documentElement.dir || 'ltr'}>
      {vehicles.map(v => (
        <button key={v.id} className={selected.id === v.id ? 'active' : ''} onClick={() => setSelected(v)}>
          <VehicleImage vehicle={v} language={language} />
          <span>{v.brand}<strong>{v.model}</strong><small>{v.year}</small></span>
        </button>
      ))}
    </div>
  </main>
}

function Configurator({ selected, setSelected, dict, language, onRequestCard }: any) {
  const [color, setColor] = useState('#17191d')
  const [wheel, setWheel] = useState('Sport 20')
  const [interior, setInterior] = useState('Black leather')

  const save = () => {
    const previous = JSON.parse(localStorage.getItem('motorverse-configurations') || '[]')
    const configuration = { id: `MVC-${Date.now().toString().slice(-8)}`, vehicleId: selected.id, vehicle: `${selected.brand} ${selected.model} ${selected.year}`, color, wheel, interior, createdAt: new Date().toISOString() }
    localStorage.setItem('motorverse-configurations', JSON.stringify([configuration, ...previous]))
    localStorage.setItem('motorverse-configurator', JSON.stringify(configuration))
    return configuration
  }
  const wheelLabels: Record<string, string> = { 'Forged 21': dict.configurator.forged21, 'Sport 20': dict.configurator.sport20, 'Aero 22': dict.configurator.aero22 }
  const interiorLabels: Record<string, string> = { 'Saddle leather': dict.configurator.saddle, 'Black leather': dict.configurator.blackLeather, 'White Nappa': dict.configurator.whiteNappa }
  const colorLabels: Record<string, string> = { '#aa2626':dict.configurator.red, '#c9a66b':dict.configurator.gold, '#4a9eff':dict.configurator.blue, '#f4f4f1':dict.configurator.white, '#17191d':dict.configurator.black }
  return (
    <main className="configurator">
      <div className="config-stage" style={{ backgroundImage: `linear-gradient(90deg, rgba(8,9,11,.32), transparent 58%), url(${selected.image})` }}>
        {selected.image.startsWith('data:image/svg+xml') && <span className="vehicle-image-note config-media-note">{vehicleImageFallbackLabels[language]}</span>}
        <button className="vehicle-switch" onClick={() => setSelected(vehicles[(vehicles.indexOf(selected) + 1) % vehicles.length])}>Next vehicle →</button>
        <span className="paint-preview" style={{ background: color }} />
        <span className={`wheel-preview ${wheel === 'Aero 22' ? 'premium' : wheel === 'Forged 21' ? 'sport' : 'standard'}`}>{wheelLabels[wheel]}</span>
        <span className="interior-preview" style={{ background: interior.includes('White') ? '#eee7d8' : interior.includes('Saddle') ? '#9a6745' : '#17191d' }}>{interiorLabels[interior]}</span>
      </div>
      <aside className="config-panel">
        <p className="eyebrow">{dict.configurator.title}</p>
        <h1>{selected.brand}<br /><em>{selected.model}</em></h1>
        <fieldset><legend>{dict.configurator.exterior}</legend><div className="swatches">{
          [['#aa2626',dict.configurator.red],['#c9a66b',dict.configurator.gold],['#4a9eff',dict.configurator.blue],['#f4f4f1',dict.configurator.white],['#17191d',dict.configurator.black]].map(([hex,label]) =>
            <button key={hex} title={label} aria-label={`${dict.configurator.exterior}: ${label}`} className={color === hex ? 'active' : ''} style={{ background:hex }} onClick={() => setColor(hex)} />
          )
        }</div></fieldset>
        <fieldset><legend>{dict.configurator.wheels}</legend><div className="option-list">{[['Forged 21',dict.configurator.forged21],['Sport 20',dict.configurator.sport20],['Aero 22',dict.configurator.aero22]].map(([value,label]) => <button key={value} className={wheel === value ? 'active' : ''} onClick={() => setWheel(value)}>{label}</button>)}</div></fieldset>
        <fieldset><legend>{dict.configurator.interior}</legend><div className="option-list">{[['Saddle leather',dict.configurator.saddle],['Black leather',dict.configurator.blackLeather],['White Nappa',dict.configurator.whiteNappa]].map(([value,label]) => <button key={value} className={interior === value ? 'active' : ''} onClick={() => setInterior(value)}>{label}</button>)}</div></fieldset>
        <p className="config-asset-note">{dict.configurator.visualUnavailable}</p>
        <div className="config-total config-summary">
          <span>{dict.configurator.summary}</span>
          <strong>{wheelLabels[wheel]} · {interiorLabels[interior]}</strong>
          <small>{dict.configurator.exterior}: <b style={{ color }}>{colorLabels[color]}</b></small>
        </div>
        <button className="primary" onClick={() => {
          save()
          const selectedFields = [
            { label: dict.configurator.exterior, value: colorLabels[color] },
            { label: dict.configurator.interior, value: interiorLabels[interior] },
            { label: dict.configurator.wheels, value: wheelLabels[wheel] },
          ]
          onRequestCard(catalogRequestDraft(selected, 'customization', 'configurator', dict, selectedFields))
        }}>{dict.configurator.saveRequest} <span>→</span></button>
        <button className="config-reset" onClick={() => { setColor('#17191d'); setWheel('Sport 20'); setInterior('Black leather') }}>{dict.configurator.reset}</button>
      </aside>
    </main>
  )
}

function FindMyCar({ dict, onRequestCard }: any) {
  const [formError, setFormError] = useState('')
  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    const value = (key: string) => String(data.get(key) || '').trim()
    const imageFile = data.get('referenceImage')
    let image: string | null = null
    setFormError('')

    if (imageFile instanceof File && imageFile.size > 0) {
      if (!/^image\/(png|jpeg|webp|gif)$/.test(imageFile.type)) {
        setFormError(dict.requestCard.invalidImage)
        return
      }
      if (imageFile.size > 5 * 1024 * 1024) {
        setFormError(dict.requestCard.imageTooLarge)
        return
      }
      try {
        image = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader()
          reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('Invalid image'))
          reader.onerror = () => reject(new Error('Image could not be read'))
          reader.readAsDataURL(imageFile)
        })
      } catch {
        setFormError(dict.requestCard.invalidImage)
        return
      }
    }

    const fields = [
      [dict.sourcing.generation, value('generation')],
      [dict.sourcing.trim, value('trim')],
      [dict.sourcing.exterior, value('exteriorColor')],
      [dict.sourcing.interior, value('interiorColor')],
      [dict.requestCard.engine, value('engine')],
      [dict.sourcing.fuel, dict.requestCard.fuelTypes[value('fuel')] || value('fuel')],
      [dict.sourcing.transmission, dict.requestCard.transmissions[value('transmission')] || value('transmission')],
      [dict.sourcing.features, value('features')],
      [dict.sourcing.city, value('city')],
      [dict.sourcing.notes, value('notes')],
    ].filter(([, fieldValue]) => fieldValue) as [string, string][]
    onRequestCard({
      kind: 'sourcing',
      vehicleName: `${value('manufacturer')} ${value('model')}`.trim(),
      year: value('year') || undefined,
      image,
      returnPage: 'find-car',
      fields: [
        ...(value('year') ? [{ label: dict.requestCard.desiredYear, value: value('year') }] : []),
        ...(image ? [{ label: dict.requestCard.referenceImage, value: dict.requestCard.customerProvided }] : []),
        ...fields.map(([label, fieldValue]) => ({ label, value: fieldValue })),
      ],
      summary: '',
    })
  }
  return <main className="inner-page find-car"><div className="page-head"><p className="eyebrow">{dict.sourcing.title}</p><h1>{dict.sourcing.title}</h1></div><form className="request-layout" onSubmit={submit}><section><h3>{dict.sourcing.title}</h3><div className="form-grid"><label>{dict.sourcing.manufacturer}<input name="manufacturer" maxLength={60} required /></label><label>{dict.sourcing.model}<input name="model" maxLength={80} required /></label><label>{dict.sourcing.year}<input name="year" type="number" min="1990" max="2030" /></label><label>{dict.sourcing.generation}<input name="generation" maxLength={80} /></label><label>{dict.sourcing.trim}<input name="trim" maxLength={80} /></label><label>{dict.sourcing.exterior}<input name="exteriorColor" maxLength={60} /></label><label>{dict.sourcing.interior}<input name="interiorColor" maxLength={60} /></label><label>{dict.requestCard.engine}<input name="engine" maxLength={80} /></label><label>{dict.sourcing.fuel}<select name="fuel"><option value="">{dict.requestCard.noPreference}</option><option value="Petrol">{dict.requestCard.fuelTypes.Petrol}</option><option value="Diesel">{dict.requestCard.fuelTypes.Diesel}</option><option value="Hybrid">{dict.requestCard.fuelTypes.Hybrid}</option><option value="Electric">{dict.requestCard.fuelTypes.Electric}</option></select></label><label>{dict.sourcing.transmission}<select name="transmission"><option value="">{dict.requestCard.noPreference}</option><option value="Automatic">{dict.requestCard.transmissions.Automatic}</option><option value="Manual">{dict.requestCard.transmissions.Manual}</option></select></label><label className="wide">{dict.sourcing.features}<textarea name="features" rows={3} maxLength={400} /></label><label>{dict.sourcing.city}<select name="city"><option value="">{dict.requestCard.noPreference}</option><option>N'Djamena</option><option>Moundou</option><option>Sarh</option><option>Abéché</option></select></label><label>{dict.requestCard.referenceImage}<input name="referenceImage" type="file" accept="image/png,image/jpeg,image/webp,image/gif" /></label><label className="wide">{dict.sourcing.notes}<textarea name="notes" rows={4} maxLength={400} /></label></div>{formError && <p className="request-card-error" role="alert">{formError}</p>}<button className="primary" type="submit">{dict.sourcing.submit} <span>→</span></button></section><aside className="summary"><h3>{dict.sourcing.noPromise}</h3><p>{dict.sourcing.noPromise}.</p><p>{dict.requestCard.localReferenceNote}</p></aside></form></main>
}

function Appointment({ navigate, dict }: any) {
  const [sent, setSent] = useState(false)
  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const record = Object.fromEntries(form.entries()) as Record<string, string>
    const appointments = JSON.parse(localStorage.getItem('motorverse-appointments') || '[]')
    localStorage.setItem('motorverse-appointments', JSON.stringify([{ ...record, status: 'Pending administrator approval', reference: `MV-A-${Date.now().toString().slice(-7)}`, createdAt: new Date().toISOString() }, ...appointments]))
    fetch('http://127.0.0.1:4000/api/appointments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(record),
    }).catch(() => undefined)
    setSent(true)
  }
  if (sent) return <main className="success"><p className="eyebrow">{dict.appointment.title}</p><div className="success-mark">✓</div><h1>{dict.appointment.submit}</h1><p>{dict.appointment.pending}</p><button className="primary" onClick={() => navigate('my-requests')}>{dict.requests.title}</button></main>
  return <main className="inner-page appointment"><div className="page-head"><p className="eyebrow">{dict.appointment.title}</p><h1>{dict.appointment.title}</h1></div><form className="request-layout" onSubmit={submit}><section><h3>{dict.appointment.title}</h3><div className="form-grid"><label>{dict.appointment.name}<input name="name" required /></label><label>{dict.appointment.phone}<input name="phone" required /></label><label>{dict.appointment.vehicle}<input name="vehicle" /></label><label>{dict.appointment.type}<select name="type"><option>Vehicle inspection</option><option>Showroom visit</option><option>Consultation</option><option>Test drive if approved</option></select></label><label>{dict.appointment.date}<input name="date" type="date" required /></label><label>{dict.appointment.time}<input name="time" type="time" required /></label><label>{dict.appointment.city}<select name="city"><option>N'Djamena</option><option>Moundou</option><option>Sarh</option><option>Abéché</option></select></label><label className="wide">{dict.appointment.notes}<textarea name="notes" rows={4} /></label></div><button className="primary" type="submit">{dict.appointment.submit} <span>→</span></button></section></form></main>
}

function MyRequests({ navigate, dict }: any) {
  const sourcing = JSON.parse(localStorage.getItem('motorverse-sourcing') || '[]')
  const appointments = JSON.parse(localStorage.getItem('motorverse-appointments') || '[]')
  const [trackingRef, setTrackingRef] = useState('')
  const [trackingPhone, setTrackingPhone] = useState('')
  const [trackingResult, setTrackingResult] = useState<any>(null)
  const track = async () => {
    const response = await fetch('http://127.0.0.1:4000/api/sourcing-requests/track', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ reference: trackingRef, phone: trackingPhone }) })
    if (!response.ok) { setTrackingResult({ error: 'Reference or phone number did not match.' }); return }
    setTrackingResult(await response.json())
  }
  return <main className="inner-page"><div className="page-head"><p className="eyebrow">{dict.requests.title}</p><h1>{dict.requests.title}</h1></div><section className="request-dashboard"><h3>{dict.requests.track}</h3><div className="tracking-form"><input value={trackingRef} onChange={e => setTrackingRef(e.target.value)} placeholder={`${dict.requests.reference} (MV-R-...)`} /><input value={trackingPhone} onChange={e => setTrackingPhone(e.target.value)} placeholder={dict.appointment.phone} /><button onClick={track}>{dict.requests.track}</button></div>{trackingResult?.request && <div><p>{dict.requests.status}: <strong>{trackingResult.request.status}</strong></p>{trackingResult.request.estimatedAvailability && <p>{dict.requests.estimated}: {trackingResult.request.estimatedAvailability}</p>}{trackingResult.request.confirmedAvailability && <p>{dict.requests.confirmedAvailability}: {trackingResult.request.confirmedAvailability}</p>}</div>}{trackingResult?.error && <p>{trackingResult.error}</p>}</section><section className="request-dashboard"><h3>{dict.requests.vehicleSourcing}</h3>{sourcing.length ? sourcing.map((item: any) => <article key={item.reference}><div><strong>{item.reference}</strong><span>{item.manufacturer} {item.model}</span></div><b>{item.status}</b><button onClick={() => openWhatsApp(`MOTORVERSE ${dict.requests.reference}: ${item.reference}. ${dict.requests.status}: ${item.status}.`)}>WhatsApp</button></article>) : <p>{dict.requests.emptySourcing}</p>}</section><section className="request-dashboard"><h3>{dict.requests.appointments}</h3>{appointments.length ? appointments.map((item: any) => <article key={item.reference}><div><strong>{item.reference}</strong><span>{item.type} · {item.date} · {item.time}</span></div><b>{item.status}</b></article>) : <p>{dict.requests.emptyAppointments}</p>}</section><button className="primary" onClick={() => navigate('find-car')}>{dict.requests.another}</button></main>
}

function Finder({ navigate, setSelected, language }: any) {
  const [type, setType] = useState('Sports')
  const matches = vehicles.filter(v => type === 'Any' || v.category === type)
  return <main className="inner-page finder"><div className="page-head"><p className="eyebrow">FIND MY CAR · اطلب سيارتك</p><h1>Choose by intent.</h1></div><div className="finder-grid"><aside><button className="primary" onClick={() => navigate('find-car')}>Submit a vehicle request</button></aside><section><p className="result-count">{matches.length} matching local demonstrations</p>{matches.map(v => <button className="match" key={v.id} onClick={() => { setSelected(v); navigate('vehicle') }}><VehicleImage vehicle={v} language={language} /><span><small>{v.brand}</small><strong>{v.model}</strong></span><b>Request Price →</b></button>)}</section></div></main>
}

function Compare({ navigate, setSelected, dict, language }: any) {
  const [ids, setIds] = useState([1, 2, 3])
  const setId = (index: number, id: number) => setIds(prev => prev.includes(id) ? prev : prev.map((x,i) => i === index ? id : x))
  const selected = ids.map(id => vehicles.find(v => v.id === id)!).filter(Boolean)
  return <main className="inner-page"><div className="page-head"><p className="eyebrow">{dict.common.compare}</p><h1>{dict.common.compare}</h1></div><div className="compare-select">{[0,1,2].map(i => <select key={i} value={ids[i]} onChange={e => setId(i, +e.target.value)}>{vehicles.map(v => <option value={v.id} key={v.id} disabled={ids.includes(v.id) && ids[i] !== v.id}>{v.brand} {v.model} · {v.year}</option>)}</select>)}</div><div className="compare-table">{selected.map(v => <button className="compare-card" key={v.id} onClick={() => { setSelected(v); navigate('vehicle') }}><VehicleImage vehicle={v} language={language} /><p>{v.brand}</p><h3>{v.model} · {v.year}</h3><dl><div><dt>{dict.market.verified}</dt><dd>{localAvailabilityLabel(v, dict)}</dd></div><div><dt>Power</dt><dd>{v.power}</dd></div><div><dt>Drivetrain</dt><dd>{v.drive}</dd></div><div><dt>{dict.sourcing.fuel}</dt><dd>{v.fuel}</dd></div><div><dt>{dict.sourcing.transmission}</dt><dd>{v.transmission}</dd></div><div><dt>Seats</dt><dd>{v.seats || 'Awaiting verification'}</dd></div><div><dt>{dict.sourcing.trim}</dt><dd>{v.trim}</dd></div><div><dt>Generation</dt><dd>{v.generation}</dd></div></dl></button>)}</div></main>
}

function Favorites({ vehicles, navigate, setSelected, toggleFavorite, onRequestCard, dict, language }: any) {
  return <main className="inner-page"><div className="page-head"><p className="eyebrow">YOUR SELECTION</p><h1>Saved vehicles.</h1></div>{vehicles.length ? <div className="vehicle-grid">{vehicles.map((v: Vehicle) => <article className="vehicle-card" key={v.id}><button className="favorite active" onClick={() => toggleFavorite(v.id)}>♡</button><button className="card-image" onClick={() => { setSelected(v); navigate('vehicle') }}><VehicleImage vehicle={v} language={language} /></button><div className="card-body"><p>{v.brand}</p><h3>{v.model}</h3><button className="card-action" onClick={() => onRequestCard(v)}>{dict.common.requestPrice}</button></div></article>)}</div> : <div className="empty"><strong>Your collection is empty.</strong><button className="primary" onClick={() => navigate('catalog')}>Explore vehicles</button></div>}</main>
}

function Footer({ navigate, dict }: { navigate: (page: string) => void; dict: any }) {
  return <footer className="footer">
    <div className="footer-brand"><span className="brand-mark">M</span><strong>MOTORVERSE</strong><p>{dict.footer.about}</p></div>
    <div><h3>{dict.footer.navigation}</h3><button onClick={() => navigate('home')}>{dict.nav.home}</button><button onClick={() => navigate('catalog')}>{dict.nav.vehicles}</button><button onClick={() => navigate('about')}>{dict.nav.about}</button></div>
    <div><h3>{dict.footer.services}</h3><button onClick={() => navigate('find-car')}>{dict.nav.buyCar}</button><button onClick={() => navigate('showroom')}>{dict.nav.showroom}</button><button onClick={() => navigate('configurator')}>{dict.nav.configure}</button><button onClick={() => navigate('compare')}>{dict.nav.compare}</button></div>
    <div><h3>{dict.nav.contact}</h3><button onClick={() => navigate('appointment')}>{dict.appointment.title}</button><button onClick={() => openWhatsApp()}>{dict.common.whatsapp}</button><button onClick={() => navigate('my-requests')}>{dict.requests.title}</button><p>{dict.footer.location}</p></div>
    <div className="footer-bottom"><span>© 2026 MOTORVERSE. {dict.footer.rights}</span><span>{dict.footer.privacy} · {dict.footer.terms}</span><strong className="developer-credit">{dict.footer.credit}</strong></div>
  </footer>
}

function About({ dict, navigate }: { dict: any; navigate: (page: string) => void }) {
  return <main className="inner-page editorial-page">
    <div className="page-head"><p className="eyebrow">{dict.about.eyebrow}</p><h1>{dict.about.title}</h1></div>
    <div className="editorial-copy"><p>{dict.about.description}</p><div className="editorial-values">
      {dict.about.values.map((value: { title: string; description: string }) => <article key={value.title}><span className="eyebrow">MOTORVERSE</span><h2>{value.title}</h2><p>{value.description}</p></article>)}
    </div><button className="primary" onClick={() => navigate('contact')}>{dict.about.action}<span>→</span></button></div>
  </main>
}

function Contact({ dict, navigate }: { dict: any; navigate: (page: string) => void }) {
  return <main className="inner-page contact-page">
    <div className="page-head"><p className="eyebrow">{dict.contact.eyebrow}</p><h1>{dict.contact.title}</h1></div>
    <p className="contact-intro">{dict.contact.description}</p>
    <div className="contact-options">
      <article><span className="eyebrow">{dict.contact.locationLabel}</span><h2>{dict.footer.location}</h2><p>{dict.contact.locationDescription}</p></article>
      <article><span className="eyebrow">{dict.contact.directLabel}</span><h2>{dict.contact.whatsappNumber}</h2><p>{dict.contact.responseDescription}</p></article>
    </div>
    <div className="contact-actions"><button className="primary" onClick={() => openWhatsApp()}>{dict.contact.whatsappAction}<span>↗</span></button><button className="outline contact-outline" onClick={() => navigate('appointment')}>{dict.contact.appointmentAction}</button></div>
  </main>
}

function Cart({ ids, setCart, navigate, language }: any) {
  const items = ids.map((id: number) => vehicles.find(v => v.id === id)).filter(Boolean) as Vehicle[]
  const subtotal = items.reduce((sum, v) => sum + v.price, 0)
  return <main className="inner-page cart-page"><div className="page-head"><p className="eyebrow">YOUR SELECTION</p><h1>Vehicle bag.</h1></div>{items.length ? <div className="cart-layout"><section>{items.map(v => <article className="cart-item" key={v.id}><VehicleImage vehicle={v} language={language} /><div><p>{v.brand} · {v.year}</p><h3>{v.model}</h3><span>Demonstration catalog — not local stock</span></div><span>Request Price</span><button onClick={() => setCart((prev: number[]) => prev.filter(id => id !== v.id))}>Remove</button></article>)}</section><aside className="summary"><h3>Vehicle inquiry</h3><div><span>Selected vehicles</span><strong>{items.length}</strong></div><hr/><button className="primary" onClick={() => navigate('checkout')}>Continue to inquiry <span>→</span></button></aside></div> : <div className="empty"><strong>Your bag is empty.</strong><button className="primary" onClick={() => navigate('catalog')}>Explore vehicles</button></div>}</main>
}

function Checkout({ ids, setCart, navigate }: any) {
  const [submitted, setSubmitted] = useState(false)
  const [method, setMethod] = useState('Showroom')
  const items = ids.map((id: number) => vehicles.find(v => v.id === id)).filter(Boolean) as Vehicle[]
  const subtotal = items.reduce((sum, v) => sum + v.price, 0)
  const tax = Math.round(subtotal * 0.05)
  const total = subtotal + tax
  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!items.length) return
    const stock = JSON.parse(localStorage.getItem('motorverse-stock') || '{}')
    for (const item of items) {
      const remaining = (stock[item.id] ?? item.inventory) - 1
      if (remaining < 0) return
      stock[item.id] = remaining
    }
    const order = `MV-${Math.floor(100000 + Math.random() * 900000)}`
    const record = { order, total, subtotal, tax, status: 'Pending', paymentMethod: method, items: items.map(v => v.model), createdAt: new Date().toISOString() }
    localStorage.setItem('motorverse-stock', JSON.stringify(stock))
    localStorage.setItem('motorverse-last-order', JSON.stringify(record))
    const history = JSON.parse(localStorage.getItem('motorverse-orders') || '[]')
    localStorage.setItem('motorverse-orders', JSON.stringify([record, ...history]))
    setSubmitted(true); setCart([])
  }
  if (submitted) return <Success navigate={navigate} />
  if (!items.length) return <main className="inner-page"><div className="empty"><strong>Your bag is empty.</strong><button className="primary" onClick={() => navigate('catalog')}>Explore vehicles</button></div></main>
  return <main className="inner-page checkout"><div className="page-head"><p className="eyebrow">VEHICLE INQUIRY</p><h1>Request details.</h1></div><form className="checkout-layout" onSubmit={submit}><section><h3>Customer information</h3><div className="form-grid"><label>Full name<input required name="name" /></label><label>Email<input required type="email" name="email" /></label><label>Phone<input required name="phone" /></label><label>Country<input required name="country" defaultValue="Chad" /></label><label>City<input required name="city" /></label><label className="wide">Address<input required name="address" /></label></div></section><aside className="summary"><h3>Selected vehicles</h3>{items.map(v => <div key={v.id}><span>{v.brand} {v.model}</span><strong>Request Price</strong></div>)}<button className="primary" type="submit">Submit inquiry <span>→</span></button><small>This records an inquiry only. It does not confirm availability or purchase.</small></aside></form></main>
}

function ImportInquiry({ vehicle, navigate }: { vehicle: Vehicle; navigate: (page: string) => void }) {
  const [sent, setSent] = useState(false)
  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    const inquiries = JSON.parse(localStorage.getItem('motorverse-import-inquiries') || '[]')
    localStorage.setItem('motorverse-import-inquiries', JSON.stringify([{ vehicleId: vehicle.id, vehicle: `${vehicle.brand} ${vehicle.model}`, status: 'Pending', createdAt: new Date().toISOString() }, ...inquiries]))
    setSent(true)
  }
  if (sent) return <main className="success"><p className="eyebrow">IMPORT INQUIRY</p><div className="success-mark">✓</div><h1>Inquiry recorded.</h1><p>Import costs, customs, transport, and delivery dates will require separate verification.</p><button className="primary" onClick={() => navigate('catalog')}>Return to collection</button></main>
  return <main className="inner-page import-page"><div className="page-head"><p className="eyebrow">VEHICLE REQUEST</p><h1>{vehicle.brand} {vehicle.model}</h1></div><form className="import-layout" onSubmit={submit}><section><h3>Request sourcing information</h3><p>This is a sourcing request, not a purchase or availability confirmation.</p><div className="form-grid"><label>Full name<input required /></label><label>Email<input required type="email" /></label><label>Phone / WhatsApp<input required /></label><label>City<input required defaultValue="N'Djamena" /></label><label className="wide">Additional requirements<textarea rows={4} /></label></div><button className="primary" type="submit">Submit vehicle request <span>→</span></button></section><aside className="summary"><h3>Selected vehicle</h3><p>{vehicle.year} · {vehicle.category}</p><span>Request Price</span><small>No delivery date or availability is guaranteed.</small></aside></form></main>
}

function Success({ navigate }: any) {
  const saved = JSON.parse(localStorage.getItem('motorverse-last-order') || '{}')
  return <main className="success"><p className="eyebrow">RESERVATION RECEIVED</p><div className="success-mark">✓</div><h1>Your journey begins here.</h1><p>Order <strong>{saved.order || 'MV-PENDING'}</strong> has been recorded with status <strong>{saved.status || 'Pending'}</strong>.</p><div className="success-actions"><button className="primary" onClick={() => navigate('catalog')}>Continue exploring <span>→</span></button><button className="outline dark-outline" onClick={() => navigate('tracking')}>Track order</button><button className="outline dark-outline" onClick={() => window.print()}>Print confirmation</button></div></main>
}

function Tracking({ navigate }: any) {
  const [orderNumber, setOrderNumber] = useState('')
  const orders = JSON.parse(localStorage.getItem('motorverse-orders') || '[]')
  const last = JSON.parse(localStorage.getItem('motorverse-last-order') || '{}')
  const found = orderNumber ? orders.find((o: any) => o.order.toLowerCase() === orderNumber.toLowerCase()) : last
  const steps = ['Pending','Awaiting Payment','Confirmed','Processing','Ready for Collection','Out for Delivery','Completed']
  const current = found?.status || 'Pending'
  const index = Math.max(0, steps.indexOf(current))
  return <main className="inner-page tracking"><div className="page-head"><p className="eyebrow">ORDER TRACKING</p><h1>Follow your journey.</h1></div><div className="tracking-search"><input value={orderNumber} onChange={e => setOrderNumber(e.target.value)} placeholder="Enter order number, e.g. MV-482916" /><button className="primary" onClick={() => {}}>Track</button></div>{found ? <section className="tracking-result"><div><p>Order</p><h3>{found.order}</h3><span>{found.status}</span></div><div className="tracking-steps">{steps.map((step, i) => <div key={step} className={i <= index ? 'active' : ''}><b>{i + 1}</b><span>{step}</span></div>)}</div><div className="tracking-items">{found.items?.map((item: string) => <p key={item}>{item}</p>)}</div></section> : <div className="empty"><strong>No matching order found.</strong><button className="text-link dark" onClick={() => navigate('catalog')}>Continue shopping</button></div>}</main>
}

function Account({ navigate }: any) {
  const orders = JSON.parse(localStorage.getItem('motorverse-orders') || '[]')
  return <main className="inner-page"><div className="page-head"><p className="eyebrow">CUSTOMER ACCOUNT</p><h1>Welcome to your garage.</h1></div><div className="account-grid"><button onClick={() => navigate('favorites')}><span>♡</span><strong>Saved vehicles</strong><small>View collection</small></button><button onClick={() => navigate('cart')}><span>◇</span><strong>Vehicle bag</strong><small>Continue reservation</small></button><button onClick={() => navigate('tracking')}><span>↗</span><strong>Order history</strong><small>{orders.length} reservation(s)</small></button><button onClick={() => navigate('admin')}><span>◫</span><strong>Admin demo</strong><small>Protected dashboard preview</small></button></div></main>
}

function Admin({ navigate }: any) {
  const [section, setSection] = useState('Overview')
  const [verified, setVerified] = useState<string[]>(() => JSON.parse(localStorage.getItem('motorverse-verified') || '[]'))
  const sourcing = JSON.parse(localStorage.getItem('motorverse-sourcing') || '[]')
  const appointments = JSON.parse(localStorage.getItem('motorverse-appointments') || '[]')
  const verify = (vehicle: Vehicle) => {
    const next = verified.includes(String(vehicle.id)) ? verified.filter(id => id !== String(vehicle.id)) : [...verified, String(vehicle.id)]
    setVerified(next); localStorage.setItem('motorverse-verified', JSON.stringify(next))
  }
  const statuses = ['Received','Under Review','Searching','Vehicle Found','Awaiting Customer Approval','Availability Confirmed','Preparing Delivery','Ready for Collection','Completed','Cancelled','Unable to Source']
  const updateSourcing = (reference: string, status: string) => {
    const next = sourcing.map((item: any) => item.reference === reference ? { ...item, status } : item)
    localStorage.setItem('motorverse-sourcing', JSON.stringify(next))
  }
  const updateAvailability = (reference: string) => {
    const estimatedAvailability = window.prompt('Estimated availability (text, not a promise):', '')
    const confirmedAvailability = window.prompt('Confirmed availability date (YYYY-MM-DD, optional):', '') || ''
    const next = sourcing.map((item: any) => item.reference === reference ? {
      ...item,
      estimatedAvailability: estimatedAvailability || item.estimatedAvailability,
      confirmedAvailability: /^\d{4}-\d{2}-\d{2}$/.test(confirmedAvailability) ? confirmedAvailability : item.confirmedAvailability,
    } : item)
    localStorage.setItem('motorverse-sourcing', JSON.stringify(next))
  }
  const updateAppointment = (reference: string, status: string) => {
    const next = appointments.map((item: any) => item.reference === reference ? { ...item, status } : item)
    localStorage.setItem('motorverse-appointments', JSON.stringify(next))
  }
  return <main className="admin">
    <aside><div className="brand"><span className="brand-mark">M</span><span>MOTORVERSE</span></div><nav>{['Overview','Local vehicles','Sourcing requests','Appointments','Featured vehicle','WhatsApp','Settings'].map(item => <button key={item} className={section === item ? 'active' : ''} onClick={() => setSection(item)}>{item}</button>)}</nav></aside>
    <section>
      <div className="admin-head"><div><p>ADMINISTRATION</p><h1>{section}</h1></div><button onClick={() => navigate('home')}>View website →</button></div>
      {section === 'Overview' && <div className="stats"><div><span>Local demo catalog</span><strong>{vehicles.length}</strong><small>Demonstration models</small></div><div><span>Sourcing requests</span><strong>{sourcing.length}</strong><small>Customer requests</small></div><div><span>Appointments</span><strong>{appointments.length}</strong><small>Pending review</small></div></div>}
      {section === 'Local vehicles' && <div className="admin-panel"><h3>Local inventory verification</h3>{vehicles.map(v => { const isVerified = verified.includes(String(v.id)); return <div className="admin-list-row" key={v.id}><strong>{v.brand} {v.model}</strong><span>{v.city}</span><b>{isVerified ? 'Verified local inventory' : 'Unverified demo'}</b><button onClick={() => verify(v)}>{isVerified ? 'Revoke' : 'Verify & publish'}</button></div> })}</div>}
      {section === 'Sourcing requests' && <div className="admin-panel"><h3>Vehicle sourcing requests</h3>{sourcing.length ? sourcing.map((item: any) => <div className="admin-list-row" key={item.reference}><strong>{item.reference}</strong><span>{item.manufacturer} {item.model}</span><select value={item.status} onChange={e => updateSourcing(item.reference, e.target.value)}>{statuses.map(status => <option key={status}>{status}</option>)}</select><button onClick={() => updateAvailability(item.reference)}>Availability</button></div>) : <p>No sourcing requests.</p>}</div>}
      {section === 'Appointments' && <div className="admin-panel"><h3>Inspection appointments</h3>{appointments.length ? appointments.map((item: any) => <div className="admin-list-row" key={item.reference}><strong>{item.reference}</strong><span>{item.vehicle} · {item.date}</span><select value={item.status} onChange={e => updateAppointment(item.reference, e.target.value)}><option>Pending administrator approval</option><option>Confirmed</option><option>Rescheduled</option><option>Cancelled</option><option>Completed</option></select></div>) : <p>No appointments.</p>}</div>}
      {section === 'Featured vehicle' && <div className="admin-panel"><h3>Weekly featured vehicle</h3>{vehicles.slice(0,12).map(v => <button className="featured-admin-row" key={v.id} onClick={() => localStorage.setItem('motorverse-featured', String(v.id))}>{v.brand} {v.model} · Set as featured</button>)}</div>}
      {section === 'WhatsApp' && <div className="admin-panel"><h3>WhatsApp configuration</h3><p>Public destination: <b>+23585797775</b></p><p>Vehicle and sourcing messages are prefilled automatically in the active language.</p></div>}
      {section === 'Settings' && <div className="admin-panel"><h3>Local market settings</h3><p>Default language: Arabic</p><p>Market: Chad — N'Djamena primary</p><p>Public prices: Hidden</p><p>Public local availability: Requires administrator verification.</p></div>}
    </section>
  </main>
}

export default App
