import express from 'express'
import helmet from 'helmet'
import cors from 'cors'
import rateLimit from 'express-rate-limit'
import cookieParser from 'cookie-parser'
import bcrypt from 'bcryptjs'
import crypto from 'node:crypto'
import { z } from 'zod'

const app = express()
const port = Number(process.env.PORT || 4000)
const allowedOrigins = new Set(['http://127.0.0.1:5173', 'http://localhost:5173'])

app.disable('x-powered-by')
app.use(helmet())
app.use(cors({ origin: (origin, callback) => callback(null, !origin || allowedOrigins.has(origin)), credentials: true }))
app.use(express.json({ limit: '1mb' }))
app.use(cookieParser())
app.use('/api', rateLimit({ windowMs: 15 * 60 * 1000, limit: 300, standardHeaders: true, legacyHeaders: false }))

const users = new Map()
const sessions = new Map()
const importInquiries = []
const stock = new Map([[1, 3], [2, 1], [3, 2], [4, 4], [5, 3], [6, 2]])
const orders = []
const sourcingRequests = []
const appointments = []

const authCookie = 'motorverse_session'
function getSession(req) {
  const id = req.cookies[authCookie]
  return id ? sessions.get(id) : null
}
function requireCustomer(req, res, next) {
  const session = getSession(req)
  if (!session) return res.status(401).json({ error: 'Authentication required' })
  req.user = session
  next()
}
function requireAdmin(req, res, next) {
  const session = getSession(req)
  if (!session || session.role !== 'admin') return res.status(403).json({ error: 'Administrator access required' })
  req.user = session
  next()
}
function setSession(res, sessionId) {
  res.cookie(authCookie, sessionId, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 24 * 60 * 60 * 1000,
  })
}

app.get('/api/health', (_req, res) => res.json({ status: 'ok', database: 'memory-development-fallback' }))

const registerSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(254),
  password: z.string().min(10).max(128),
})
app.post('/api/auth/register', async (req, res) => {
  const parsed = registerSchema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: 'Invalid registration details', fields: parsed.error.flatten().fieldErrors })
  const email = parsed.data.email.toLowerCase()
  if (users.has(email)) return res.status(409).json({ error: 'An account already exists with this email' })
  const passwordHash = await bcrypt.hash(parsed.data.password, 12)
  const user = { id: crypto.randomUUID(), name: parsed.data.name, email, passwordHash, role: 'customer' }
  users.set(email, user)
  const sessionId = crypto.randomUUID()
  sessions.set(sessionId, { id: user.id, name: user.name, email: user.email, role: user.role })
  setSession(res, sessionId)
  res.status(201).json({ user: { id: user.id, name: user.name, email: user.email, role: user.role } })
})

const loginSchema = z.object({ email: z.string().email(), password: z.string().min(1) })
app.post('/api/auth/login', async (req, res) => {
  const parsed = loginSchema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: 'Invalid login details' })
  const user = users.get(parsed.data.email.toLowerCase())
  if (!user || !(await bcrypt.compare(parsed.data.password, user.passwordHash))) return res.status(401).json({ error: 'Invalid email or password' })
  const sessionId = crypto.randomUUID()
  sessions.set(sessionId, { id: user.id, name: user.name, email: user.email, role: user.role })
  setSession(res, sessionId)
  res.json({ user: { id: user.id, name: user.name, email: user.email, role: user.role } })
})

app.post('/api/auth/logout', (req, res) => {
  if (req.cookies[authCookie]) sessions.delete(req.cookies[authCookie])
  res.clearCookie(authCookie)
  res.json({ status: 'logged_out' })
})
app.get('/api/auth/me', requireCustomer, (req, res) => res.json({ user: req.user }))

const checkoutSchema = z.object({
  items: z.array(z.object({ vehicleId: z.number().int().positive(), quantity: z.literal(1) })).min(1),
  customer: z.object({
    name: z.string().trim().min(2).max(100),
    email: z.string().email(),
    phone: z.string().trim().min(6).max(40),
    country: z.string().trim().min(2).max(80),
    city: z.string().trim().min(2).max(80),
    address: z.string().trim().min(5).max(300),
  }),
  paymentMethod: z.enum(['SHOWROOM', 'BANK_TRANSFER', 'CASH_ON_DELIVERY']),
  currency: z.enum(['XAF', 'USD', 'EUR']),
})

app.post('/api/orders', requireCustomer, (req, res) => {
  const parsed = checkoutSchema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: 'Invalid checkout details', fields: parsed.error.flatten().fieldErrors })
  for (const item of parsed.data.items) {
    const remaining = stock.get(item.vehicleId)
    if (remaining === undefined) return res.status(404).json({ error: `Vehicle ${item.vehicleId} was not found` })
    if (remaining < 1) return res.status(409).json({ error: `Vehicle ${item.vehicleId} is no longer available` })
  }
  parsed.data.items.forEach(item => stock.set(item.vehicleId, stock.get(item.vehicleId) - 1))
  const order = {
    id: crypto.randomUUID(),
    number: `MV-${Math.floor(100000 + Math.random() * 900000)}`,
    status: 'Pending',
    paymentStatus: 'Awaiting Confirmation',
    currency: parsed.data.currency,
    customer: parsed.data.customer,
    items: parsed.data.items,
    createdAt: new Date().toISOString(),
  }
  orders.unshift(order)
  res.status(201).json({ order })
})

app.get('/api/orders', requireCustomer, (req, res) => {
  res.json({ orders: orders.filter(order => order.customer.email.toLower()).filter(() => true) })
})

const inquirySchema = z.object({
  vehicleId: z.number().int().positive(),
  name: z.string().trim().min(2).max(100),
  email: z.string().email(),
  phone: z.string().trim().min(6).max(40),
  city: z.string().trim().min(2).max(80),
  requirements: z.string().trim().max(1000).optional(),
})
app.post('/api/import-inquiries', (req, res) => {
  const parsed = inquirySchema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: 'Invalid import inquiry', fields: parsed.error.flatten().fieldErrors })
  const inquiry = { id: crypto.randomUUID(), status: 'Pending', createdAt: new Date().toISOString(), ...parsed.data }
  importInquiries.unshift(inquiry)
  res.status(201).json({ inquiry })
})

app.get('/api/admin/import-inquiries', requireAdmin, (_req, res) => res.json({ inquiries: importInquiries }))

const sourcingSchema = z.object({
  manufacturer: z.string().trim().min(2).max(100),
  model: z.string().trim().min(1).max(100),
  year: z.coerce.number().int().min(1990).max(2030).optional(),
  trim: z.string().trim().max(100).optional(),
  exteriorColor: z.string().trim().max(100).optional(),
  interiorColor: z.string().trim().max(100).optional(),
  fuel: z.enum(['Petrol', 'Diesel', 'Hybrid', 'Electric']).optional(),
  transmission: z.enum(['Automatic', 'Manual']).optional(),
  condition: z.enum(['New', 'Used', 'Either']).optional(),
  features: z.string().trim().max(500).optional(),
  name: z.string().trim().min(2).max(100),
  phone: z.string().trim().min(6).max(40),
  city: z.string().trim().min(2).max(80),
  notes: z.string().trim().max(1000).optional(),
})
app.post('/api/sourcing-requests', (req, res) => {
  const parsed = sourcingSchema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: 'Invalid sourcing request', fields: parsed.error.flatten().fieldErrors })
  const request = { id: crypto.randomUUID(), reference: `MV-R-${Date.now().toString().slice(-8)}`, status: 'Received', updates: [], createdAt: new Date().toISOString(), ...parsed.data }
  sourcingRequests.unshift(request)
  res.status(201).json({ request })
})
app.post('/api/sourcing-requests/track', (req, res) => {
  const parsed = z.object({ reference: z.string().trim().regex(/^MV-R-[A-Z0-9-]+$/i), phone: z.string().trim().min(6).max(40) }).safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: 'Reference and phone verification required' })
  const request = sourcingRequests.find(item => item.reference === parsed.data.reference && item.phone === parsed.data.phone)
  if (!request) return res.status(404).json({ error: 'Request reference not found' })
  res.json({ request: { reference: request.reference, status: request.status, updates: request.updates, estimatedAvailability: request.estimatedAvailability || null, confirmedAvailability: request.confirmedAvailability || null, createdAt: request.createdAt } })
})
app.get('/api/admin/sourcing-requests', requireAdmin, (_req, res) => res.json({ requests: sourcingRequests }))
app.patch('/api/admin/sourcing-requests/:reference', requireAdmin, (req, res) => {
  const statusOptions = z.enum(['Received','Under Review','Searching','Vehicle Found','Awaiting Customer Approval','Availability Confirmed','Preparing Delivery','Ready for Collection','Completed','Cancelled','Unable to Source'])
  const parsed = z.object({
    status: statusOptions.optional(),
    internalNote: z.string().trim().max(2000).optional(),
    customerUpdate: z.string().trim().max(2000).optional(),
    estimatedAvailability: z.string().trim().max(100).optional(),
    confirmedAvailability: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  }).safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: 'Invalid sourcing update', fields: parsed.error.flatten().fieldErrors })
  const request = sourcingRequests.find(item => item.reference === req.params.reference)
  if (!request) return res.status(404).json({ error: 'Request reference not found' })
  if (parsed.data.status) request.status = parsed.data.status
  if (parsed.data.internalNote) request.internalNotes = [...(request.internalNotes || []), parsed.data.internalNote]
  if (parsed.data.customerUpdate) request.updates = [...request.updates, { message: parsed.data.customerUpdate, createdAt: new Date().toISOString() }]
  if (parsed.data.estimatedAvailability) request.estimatedAvailability = parsed.data.estimatedAvailability
  if (parsed.data.confirmedAvailability) request.confirmedAvailability = parsed.data.confirmedAvailability
  res.json({ request })
})

const appointmentSchema = z.object({
  name: z.string().trim().min(2).max(100),
  phone: z.string().trim().min(6).max(40),
  vehicle: z.string().trim().max(150).optional(),
  type: z.enum(['Vehicle inspection', 'Showroom visit', 'Consultation', 'Test drive if approved']),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  time: z.string().regex(/^\d{2}:\d{2}$/),
  city: z.string().trim().min(2).max(80),
  notes: z.string().trim().max(1000).optional(),
})
app.post('/api/appointments', (req, res) => {
  const parsed = appointmentSchema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: 'Invalid appointment request', fields: parsed.error.flatten().fieldErrors })
  const appointment = { id: crypto.randomUUID(), reference: `MV-A-${Date.now().toString().slice(-7)}`, status: 'Pending administrator approval', createdAt: new Date().toISOString(), ...parsed.data }
  appointments.unshift(appointment)
  res.status(201).json({ appointment })
})
app.get('/api/admin/appointments', requireAdmin, (_req, res) => res.json({ appointments }))
app.patch('/api/admin/appointments/:reference', requireAdmin, (req, res) => {
  const parsed = z.object({ status: z.enum(['Pending administrator approval','Confirmed','Rescheduled','Cancelled','Completed']).optional(), date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(), time: z.string().regex(/^\d{2}:\d{2}$/).optional(), note: z.string().trim().max(1000).optional() }).safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: 'Invalid appointment update' })
  const appointment = appointments.find(item => item.reference === req.params.reference)
  if (!appointment) return res.status(404).json({ error: 'Appointment not found' })
  if (parsed.data.status) appointment.status = parsed.data.status
  if (parsed.data.date) appointment.date = parsed.data.date
  if (parsed.data.time) appointment.time = parsed.data.time
  if (parsed.data.note) appointment.notes = parsed.data.note
  res.json({ appointment })
})

app.get('/api/stock/:vehicleId', (req, res) => {
  const vehicleId = Number(req.params.vehicleId)
  if (!Number.isInteger(vehicleId)) return res.status(400).json({ error: 'Invalid vehicle identifier' })
  if (!stock.has(vehicleId)) return res.status(404).json({ error: 'Vehicle not found' })
  res.json({ vehicleId, available: stock.get(vehicleId) })
})

app.use((err, _req, res, _next) => {
  console.error(err)
  res.status(500).json({ error: 'Internal server error' })
})

app.listen(port, () => console.log(`MOTORVERSE API listening on http://127.0.0.1:${port}`))
