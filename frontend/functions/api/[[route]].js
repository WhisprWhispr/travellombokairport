import { Hono } from 'hono';
import { handle } from 'hono/cloudflare-pages';
import { cors } from 'hono/cors';

// Import Routes
import apiRoutes from './routes/api.js';
import bookingsRoutes from './routes/bookings.js';
import paymentRoutes from './routes/payment.js';
import authRoutes from './routes/auth.js';
import driversRoutes from './routes/drivers.js';
import aiRoutes from './routes/ai.js';
import analyticsRoutes from './routes/analytics.js';
import reportsRoutes from './routes/reports.js';
import cronRoutes from './routes/cron.js';
import gmapsSyncRoutes from './routes/gmaps-sync.js';


const app = new Hono().basePath('/api');

// Global Middleware
app.use('*', cors());

// IP-based Rate Limiting Middleware (Anti-Spam & Anti-Flood)
const ipRateBuckets = new Map();
app.use('*', async (c, next) => {
    const ip = c.req.header('cf-connecting-ip') || c.req.header('x-forwarded-for') || 'unknown';
    const path = new URL(c.req.url).pathname;
    const method = c.req.method.toUpperCase();
    const now = Date.now();
    const windowMs = 60 * 1000;

    // Bersihkan cache jika terlalu besar agar memori Worker tetap ringan
    if (ipRateBuckets.size > 2000) {
        for (const [k, v] of ipRateBuckets.entries()) {
            if (now > v.resetAt) ipRateBuckets.delete(k);
        }
    }

    const isStrictEndpoint = method !== 'GET' && (
        path.startsWith('/api/auth') ||
        path.startsWith('/api/bookings') ||
        path.startsWith('/api/reviews') ||
        path.startsWith('/api/ai')
    );
    const bucketKey = `${ip}:${isStrictEndpoint ? 'strict' : 'general'}`;
    const maxReq = isStrictEndpoint ? 25 : (method === 'GET' ? 600 : 120);

    let entry = ipRateBuckets.get(bucketKey);
    if (!entry || now > entry.resetAt) {
        entry = { count: 1, resetAt: now + windowMs };
    } else {
        entry.count += 1;
    }
    ipRateBuckets.set(bucketKey, entry);

    if (entry.count > maxReq) {
        c.header('Retry-After', '60');
        return c.json({
            error: 'Terlalu banyak permintaan dari IP Anda. Silakan tunggu 1 menit.'
        }, 429);
    }

    await next();
});

// Anti-SQLi, Anti-XSS & Scanner Honeypot Decoy Middleware
app.use('*', async (c, next) => {
    const ua = (c.req.header('user-agent') || '').toLowerCase();
    const scannerAgents = ['sqlmap', 'nikto', 'nmap', 'masscan', 'dirbuster', 'gobuster', 'wpscan', 'nuclei', 'acunetix', 'nessus'];
    if (scannerAgents.some(bot => ua.includes(bot))) {
        return c.json({
            status: 'decoy_response',
            engine: 'MySQL-5.1-Mock',
            rows: [{ id: 1, note: 'Honeypot active - scanner blocked' }]
        }, 403);
    }

    const reqUrl = new URL(c.req.url);
    const path = reqUrl.pathname;
    const hasAuthHeader = Boolean(c.req.header('authorization'));

    // Lewati pemeriksaan payload regex untuk upload file & endpoint AI gambar (base64 besar) atau request admin terotentikasi
    if (path.endsWith('/upload') || path.includes('/ai/scan-image') || path.includes('/ai/analyze-theme') || (hasAuthHeader && path.startsWith('/api/settings'))) {
        await next();
        return;
    }

    const decodedQuery = (() => {
        try { return decodeURIComponent(reqUrl.search || ''); } catch { return reqUrl.search || ''; }
    })();

    let bodySample = '';
    const method = c.req.method.toUpperCase();
    const contentType = (c.req.header('content-type') || '').toLowerCase();
    if ((method === 'POST' || method === 'PUT' || method === 'PATCH') && contentType.includes('application/json')) {
        try {
            const rawText = await c.req.raw.clone().text();
            bodySample = rawText.length > 50000 ? rawText.slice(0, 50000) : rawText;
        } catch (_) {}
    }

    const combined = `${decodedQuery} ${bodySample}`;
    const sqliPattern = /(\bUNION\b\s+(?:\bALL\b\s+)?\bSELECT\b|\bDROP\b\s+\bTABLE\b|\bTRUNCATE\b\s+\bTABLE\b|['"]\s*OR\s+['"]?\d+['"]?\s*=\s*['"]?\d+|['"]\s*OR\s+['"]?[a-z]+['"]?\s*=\s*['"]?[a-z]+|\bSLEEP\s*\(\s*\d+\s*\)|\bBENCHMARK\s*\(|\bWAITFOR\s+DELAY\b|\.\.\/\.\.\/)/i;
    const xssPattern = /(<script[\s>]|javascript:\s*(?:alert|confirm|prompt)\s*\(|on(?:error|load|mouseover)\s*=\s*['"]?\s*(?:alert|fetch|eval))/i;

    const isAdminBlogWrite = path.startsWith('/api/blogs') && Boolean(c.req.header('authorization'));

    if (sqliPattern.test(combined) || (!isAdminBlogWrite && xssPattern.test(combined))) {
        return c.json({
            error: 'Invalid request payload',
            decoy: true,
            sqlState: '42000',
            message: 'Simulated decoy response: suspicious payload intercepted.'
        }, 403);
    }

    await next();
});

// Base Route
app.get('/', (c) => c.text('Travel Lombok Airport API is running (Cloudflare Serverless)'));

// Mount Routes
app.route('/items', apiRoutes);
app.route('/stats', apiRoutes); // apiRoutes handles /items, /stats, /gallery, /withdrawals
app.route('/gallery', apiRoutes);
app.route('/withdrawals', apiRoutes);
app.route('/reviews', apiRoutes);

// For cleanly mounting the rest
app.route('/bookings', bookingsRoutes);
app.route('/payment', paymentRoutes);
app.route('/auth', authRoutes);
app.route('/drivers', driversRoutes);
app.route('/ai', aiRoutes);
app.route('/analytics', analyticsRoutes);
app.route('/reports', reportsRoutes);
app.route('/cron', cronRoutes);
app.route('/gmaps-sync', gmapsSyncRoutes);

app.get('/cron-test', (c) => c.json({ status: 'ok', message: 'Hono router is working' }));

app.post('/upload', async (c) => {
    try {
        const body = await c.req.parseBody();
        const file = body['file'];

        if (!file) {
            return c.json({ error: 'No file uploaded' }, 400);
        }

        const cloudName = 'mvhjuh83';
        const apiKey = '636819913243949';
        const apiSecret = 'Klov4BCszxgMpPmr_PUD9GFvgJw';
        
        const timestamp = Math.round((new Date).getTime() / 1000);
        const strToSign = `timestamp=${timestamp}${apiSecret}`;

        const encoder = new TextEncoder();
        const data = encoder.encode(strToSign);
        const hashBuffer = await crypto.subtle.digest('SHA-1', data);
        const hashArray = Array.from(new Uint8Array(hashBuffer));
        const signature = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');

        const cloudinaryFormData = new FormData();
        cloudinaryFormData.append('file', file);
        cloudinaryFormData.append('api_key', apiKey);
        cloudinaryFormData.append('timestamp', timestamp);
        cloudinaryFormData.append('signature', signature);
        
        let resourceType = 'auto';
        if (file && file.type) {
            if (file.type.startsWith('video/')) resourceType = 'video';
            else if (file.type.startsWith('image/')) resourceType = 'image';
        }

        const cloudinaryRes = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/upload`, {
            method: 'POST',
            body: cloudinaryFormData
        });

        if (!cloudinaryRes.ok) {
            const errResult = await cloudinaryRes.text();
            return c.json({ error: 'Failed to upload to Cloudinary', details: errResult }, 500);
        }

        const result = await cloudinaryRes.json();
        
        return c.json({
            success: true,
            url: result.secure_url,
            public_id: result.public_id
        });

    } catch (error) {
        return c.json({ error: 'Internal Server Error', message: error.message }, 500);
    }
});

// GET /api/upload-signature - Generate Cloudinary signature for direct browser upload (video/large files)
app.get('/upload-signature', async (c) => {
    try {
        const cloudName = 'mvhjuh83';
        const apiKey = '636819913243949';
        const apiSecret = 'Klov4BCszxgMpPmr_PUD9GFvgJw';
        
        const timestamp = Math.round((new Date).getTime() / 1000);
        const strToSign = `timestamp=${timestamp}${apiSecret}`;

        const encoder = new TextEncoder();
        const data = encoder.encode(strToSign);
        const hashBuffer = await crypto.subtle.digest('SHA-1', data);
        const hashArray = Array.from(new Uint8Array(hashBuffer));
        const signature = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');

        return c.json({
            cloudName,
            apiKey,
            timestamp,
            signature
        });
    } catch (error) {
        return c.json({ error: 'Internal Server Error', message: error.message }, 500);
    }
});

// For fallback in api.js
app.route('/', apiRoutes);

export const onRequest = handle(app);

