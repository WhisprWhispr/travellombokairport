import { Hono } from 'hono';
import { verify } from 'hono/jwt';
import { getDb } from '../config/firebase.js';

const aiRoutes = new Hono();

// Middleware for auth
const verifyToken = async (c, next) => {
    const authHeader = c.req.header('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return c.json({ message: 'Unauthorized: No token provided' }, 401);
    }
    
    const token = authHeader.split('Bearer ')[1];
    try {
        const secret = c.env.JWT_SECRET || 'rahasia-default-lokal-123';
        await verify(token, secret, 'HS256');
    } catch (error) {
        console.error('Token verification error:', error);
        return c.json({ message: 'Unauthorized: Invalid token', error: error.message }, 403);
    }
    
    await next();
};

aiRoutes.post('/scan-image', verifyToken, async (c) => {
    let responseText = '';
    try {
        const body = await c.req.json();
        const { imageBase64 } = body;
        
        if (!imageBase64) {
            return c.json({ success: false, message: 'Gambar tidak ditemukan' }, 400);
        }

        const apiKey = c.env.GEMINI_API_KEY;
        if (!apiKey) {
            return c.json({ success: false, message: 'Server belum dikonfigurasi dengan GEMINI_API_KEY' }, 500);
        }

        // Strip data URI prefix to get raw base64
        const base64Data = imageBase64.replace(/^data:image\/(png|jpeg|jpg|webp|gif);base64,/, '');

        // Detect mime type from original data URI
        const mimeMatch = imageBase64.match(/^data:(image\/[a-zA-Z+]+);base64,/);
        const mimeType = mimeMatch ? mimeMatch[1] : 'image/jpeg';

        const prompt = `Anda adalah asisten AI untuk website travel & rental di Lombok, Indonesia.
Tugas Anda: baca gambar brosur promosi ini dan ekstrak SEMUA informasi yang ada ke dalam format JSON.

Keluarkan HANYA JSON murni (TANPA markdown, TANPA backtick, TANPA penjelasan) dengan struktur berikut:
{
  "title": "Nama layanan/kendaraan/tour (singkat dan jelas)",
  "price": 500000,
  "category": "Sewa Mobil",
  "description": "Deskripsi singkat tentang layanan ini",
  "duration": "hari",
  "transmission": "Matic",
  "driverOptions": "Include Driver",
  "seats": 7,
  "packageType": "PAKET - A",
  "itinerary": "DAY 1: Sasak Tour\\n- Desa Sade\\n- Pantai Kuta\\n\\nDAY 2: Gili Trawangan\\n- Snorkeling",
  "include": "Transportasi Private Full AC\\nDriver profesional\\nBBM\\nAir mineral",
  "exclude": "Tiket pesawat\\nHotel/Penginapan\\nMakan & minum",
  "terms": "1. DP minimal 30%\\n2. Pelunasan saat penjemputan",
  "transferMatrix": [
    {"area": "Kuta Lombok / Bandara", "prices": {"Avanza Grand/FL": 150000, "Innova Reborn": 250000, "Hiace Komuter": 400000}},
    {"area": "Senggigi", "prices": {"Avanza Grand/FL": 250000, "Innova Reborn": 350000, "Hiace Komuter": 500000}}
  ]
}

ATURAN PENTING:
- "category": HARUS salah satu dari: "Sewa Mobil", "Sewa Motor", "Tour", "Jasa Antar Jemput", atau "Dokumentasi Drone"
- "price": angka murni tanpa titik/koma/huruf (contoh: 500000). Jika tidak ada, set 0
- "duration": satuan waktu seperti "hari", "12 Jam", "3H 2M", "24 Jam". Jika tidak ada, set ""
- "transmission": "Manual", "Matic", atau "Matic / Manual". Hanya untuk kendaraan. Jika tidak relevan, set ""
- "driverOptions": "Include Driver" atau "Tidak Include Driver". Hanya untuk mobil. Jika tidak relevan, set ""
- "seats": jumlah kursi/kapasitas (angka). Jika tidak ada, set 0
- "packageType": tipe paket tour seperti "PAKET - A", "PAKET - B". Jika tidak relevan, set ""
- "itinerary": jadwal perjalanan tour. Pisahkan hari dengan \\n\\n dan item dengan \\n-. Jika tidak ada, set ""
- "include": fasilitas yang TERMASUK dalam harga, satu per baris dipisah \\n. Jika tidak ada, set ""
- "exclude": yang TIDAK termasuk dalam harga, satu per baris dipisah \\n. Jika tidak ada, set ""
- "terms": syarat dan ketentuan booking/sewa yang tercantum di brosur, pisahkan dengan \\n. Jika tidak ada, set ""
- "description": deskripsi umum layanan. Jika tidak ada info khusus, buat ringkasan dari gambar
- "transferMatrix": WAJIB diisi jika category adalah "Jasa Antar Jemput". Ini adalah tabel harga antar-jemput airport berdasarkan area tujuan dan jenis kendaraan. Format: array of objects [{area: "nama area", prices: {"Nama Kendaraan": harga_angka}}]. Ekstrak SEMUA baris area dan SEMUA kolom kendaraan yang terlihat di gambar/brosur. Jika bukan kategori antar jemput atau tidak ada tabel harga, set []

Baca SEMUA teks yang terlihat di gambar dan masukkan ke field yang sesuai.
Pastikan HANYA mengembalikan JSON yang valid. Jangan tambahkan apapun selain JSON.`;

        // Models to try (fallback if primary is overloaded)
        const models = ['gemini-3.7-flash', 'gemini-3.1-flash-lite'];
        const requestBody = JSON.stringify({
            contents: [{
                parts: [
                    { text: prompt },
                    {
                        inlineData: {
                            mimeType: mimeType,
                            data: base64Data
                        }
                    }
                ]
            }],
            generationConfig: {
                temperature: 0.1,
                maxOutputTokens: 8192
            }
        });

        let geminiResponse = null;
        let lastError = '';

        // Try each model with retry
        for (const model of models) {
            const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
            
            for (let attempt = 1; attempt <= 2; attempt++) {
                geminiResponse = await fetch(geminiUrl, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: requestBody
                });

                if (geminiResponse.ok) break;
                
                lastError = `${model} attempt ${attempt}: status ${geminiResponse.status}`;
                console.error(lastError);

                // If 503 (overloaded) or 429 (quota), wait briefly and retry once, then try next model
                if ((geminiResponse.status === 503 || geminiResponse.status === 429) && attempt < 2) {
                    await new Promise(r => setTimeout(r, 2500));
                    continue;
                }
                break; // Try next model
            }
            if (geminiResponse && geminiResponse.ok) break;
        }

        if (!geminiResponse || !geminiResponse.ok) {
            const errBody = geminiResponse ? await geminiResponse.text() : 'No response';
            console.error('All Gemini models failed:', lastError, errBody);
            return c.json({ success: false, message: 'Server AI sedang sibuk, coba lagi dalam beberapa detik.', detail: lastError }, 503);
        }

        const geminiResult = await geminiResponse.json();

        // Extract the text from Gemini response
        responseText = geminiResult?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (!responseText) {
            console.error('No text in Gemini response:', JSON.stringify(geminiResult));
            return c.json({ success: false, message: 'AI tidak mengembalikan teks', detail: JSON.stringify(geminiResult).substring(0, 500) }, 500);
        }

        // === ROBUST JSON PARSER ===
        // Step 1: Strip markdown code fences
        let text = responseText.replace(/```json\s*/gi, '').replace(/```\s*/g, '').trim();

        // Step 2: Find the JSON object boundaries
        const firstBrace = text.indexOf('{');
        if (firstBrace === -1) {
            return c.json({ success: false, message: 'AI tidak mengembalikan format JSON', rawPreview: responseText.substring(0, 300) }, 500);
        }

        // Find matching closing brace by counting
        let depth = 0;
        let lastBrace = -1;
        for (let i = firstBrace; i < text.length; i++) {
            const ch = text[i];
            if (ch === '"') {
                // Skip over string content
                i++;
                while (i < text.length && text[i] !== '"') {
                    if (text[i] === '\\') i++; // skip escaped char
                    i++;
                }
                continue;
            }
            if (ch === '{') depth++;
            if (ch === '}') {
                depth--;
                if (depth === 0) { lastBrace = i; break; }
            }
        }

        // If no matching closing brace found (truncated response), add closing brackets
        let jsonStr;
        if (lastBrace === -1) {
            jsonStr = text.substring(firstBrace);
            // Count open brackets and close them
            let openCurly = 0, openSquare = 0;
            let inStr = false;
            for (let i = 0; i < jsonStr.length; i++) {
                if (jsonStr[i] === '"' && (i === 0 || jsonStr[i-1] !== '\\')) inStr = !inStr;
                if (inStr) continue;
                if (jsonStr[i] === '{') openCurly++;
                if (jsonStr[i] === '}') openCurly--;
                if (jsonStr[i] === '[') openSquare++;
                if (jsonStr[i] === ']') openSquare--;
            }
            // Remove trailing comma if any
            jsonStr = jsonStr.replace(/,\s*$/, '');
            jsonStr += ']'.repeat(Math.max(0, openSquare)) + '}'.repeat(Math.max(0, openCurly));
        } else {
            jsonStr = text.substring(firstBrace, lastBrace + 1);
        }

        // Step 3: Apply fixes
        // Fix trailing commas
        jsonStr = jsonStr.replace(/,\s*([\]}])/g, '$1');
        // Fix missing commas between objects
        jsonStr = jsonStr.replace(/\}\s*\{/g, '},{');
        // Fix single quotes to double quotes (but be careful with apostrophes in text)
        // Only fix quotes that look like JSON delimiters
        jsonStr = jsonStr.replace(/:\s*'([^']*)'/g, ': "$1"');
        jsonStr = jsonStr.replace(/,\s*'([^']*)'\s*:/g, ', "$1":');

        // Step 4: Try to parse
        const tryParse = (s) => { try { return JSON.parse(s); } catch(e) { return null; } };
        
        let data = tryParse(jsonStr);
        
        if (!data) {
            // More aggressive: replace ALL single quotes with double quotes
            let aggressive = jsonStr.replace(/'/g, '"');
            aggressive = aggressive.replace(/,\s*([\]}])/g, '$1');
            data = tryParse(aggressive);
        }

        if (!data) {
            // Nuclear option: try to fix raw newlines inside strings
            let nuclear = jsonStr.replace(/(["'])(?:(?=(\\?))\2[\s\S])*?\1/g, (match) => {
                return match.replace(/\n/g, '\\n').replace(/\r/g, '\\r').replace(/\t/g, '\\t');
            });
            nuclear = nuclear.replace(/,\s*([\]}])/g, '$1');
            data = tryParse(nuclear);
        }

        if (!data) {
            return c.json({ 
                success: false, 
                message: 'AI berhasil membaca gambar tapi format JSON-nya rusak. Silakan coba scan ulang.', 
                rawPreview: responseText.substring(0, 500) 
            }, 500);
        }

        return c.json({ success: true, data });
    } catch (error) {
        console.error('Error scanning image:', error);
        let debugText = responseText ? responseText.substring(0, 300) + '...' : 'empty';
        return c.json({ success: false, message: 'Gagal menganalisis gambar: ' + (error.message || 'Unknown error') + ' | RAW: ' + debugText }, 500);
    }
});

aiRoutes.post('/chat', async (c) => {
    try {
        const body = await c.req.json();
        const { message, history, sessionId, userTimeZone, prayerData } = body;
        
        if (!message) {
            return c.json({ success: false, message: 'Pesan kosong' }, 400);
        }

        const apiKey = c.env.GEMINI_API_KEY;
        if (!apiKey) {
            return c.json({ success: false, message: 'Server belum dikonfigurasi dengan GEMINI_API_KEY' }, 500);
        }

        // Fetch data context
        let contextData = '';
        const fallbackList = [
            { id: "9AePXs8BuY9TMuxhonNF", title: "Agya", category: "car", price: 350000, priceWithDriver: 550000, transmission: "Matic / Manual", seats: "5 Kursi" },
            { id: "0gbR6thtAobaUckQROR7", title: "Honda Brio", category: "car", price: 350000, priceWithDriver: 550000, transmission: "Matic / Manual", seats: "5 Kursi" },
            { id: "1zLiCgu9QdlmrLBM9XRo", title: "Avanza fl", category: "car", price: 400000, priceWithDriver: 600000, transmission: "Manual / Matic", seats: "7 Kursi" },
            { id: "l4VmQB0wOvORB7q59hhV", title: "Xpander", category: "car", price: 450000, priceWithDriver: 650000, transmission: "Matic", seats: "7 Kursi" },
            { id: "ok86nCsbfCfg2oKHxylW", title: "New Avanza", category: "car", price: 450000, priceWithDriver: 650000, transmission: "Matic / Manual", seats: "7 Kursi" },
            { id: "L3f5b2E7afIh2OXB0hJ1", title: "Rize", category: "car", price: 500000, priceWithDriver: 700000, transmission: "Matic", seats: "5 Kursi" },
            { id: "gkRMusGXBBrdiFk8x5JN", title: "WRV", category: "car", price: 500000, priceWithDriver: 700000, transmission: "Matic", seats: "5 Kursi" },
            { id: "kNMm9aaYG5zrznB3mLvE", title: "Innova Reborn", category: "car", price: 600000, priceWithDriver: 800000, transmission: "Matic / Manual", seats: "7 Kursi" },
            { id: "WRRBiBx73GZsxS7w8BDS", title: "Innova Zenix", category: "car", price: 850000, priceWithDriver: 1050000, transmission: "Matic", seats: "7 Kursi" },
            { id: "qK4z4XVgCpyUckkZwtDQ", title: "Fortuner", category: "car", price: 1300000, priceWithDriver: 1500000, transmission: "Matic", seats: "7 Kursi" },
            { id: "wHBwON7FyLVavUciRARk", title: "Hiace Commuter", category: "car", price: 1350000, priceWithDriver: 1550000, transmission: "Manual", seats: "15 Kursi" },
            { id: "Egwn14A72dGJ2gPY7OUb", title: "Hiace Premio", category: "car", price: 1500000, priceWithDriver: 1700000, transmission: "Manual", seats: "14 Kursi" },
            { id: "i8vdprFaGGLPY33wm5A5", title: "Alphard", category: "car", price: 3600000, priceWithDriver: 3800000, transmission: "Matic", seats: "7 Kursi VIP" },
            { id: "LvfuiPmrQtrnNHfNwm41", title: "Beat Streat", category: "motorcycle", price: 100000 },
            { id: "971yg94u5mOOkP69GuIc", title: "Vario 125cc", category: "motorcycle", price: 125000 },
            { id: "r1KZVYC4Mzflorog0wCw", title: "Nmax", category: "motorcycle", price: 150000 },
            { id: "CFEX6jKm1VEQEnNKYb4z", title: "Pcx", category: "motorcycle", price: 150000 },
            { id: "UklBI5U9PjfqV3W1AJTA", title: "Adv", category: "motorcycle", price: 200000 },
            { id: "u24hdfCU7XWQ7kZpgAI2", title: "Paket Private Trip Lombok 3H 2M (Paket C)", category: "package", price: 2600000 },
            { id: "yPiSiYL5WawMkbZ7zUtw", title: "Paket C Private Honeymoon Lombok 3H 2M", category: "honeymoon", price: 2600000 },
            { id: "CPme14FRrFmi1hmjkTSr", title: "Paket B Private Honeymoon Lombok 3H 2M", category: "honeymoon", price: 3100000 }
        ];

        try {
            const db = getDb(c);
            const snapshot = await db.collection('items').get();
            const items = [];
            snapshot.forEach(doc => {
                const data = doc.data();
                const numPrice = Number(data.price || 0);
                const titleLower = (data.title || '').toLowerCase();
                const catLower = (data.category || '').toLowerCase();
                // DILARANG mengirim item dengan harga 0, kosong, folder induk (parent), dokumen pricelist, atau jasa transfer matrix ke AI
                if (numPrice <= 0 || data.isParent === true || titleLower.includes('pricelist') || catLower === 'transfer' || (data.transferMatrix && data.transferMatrix.length > 0)) return;

                const isCar = catLower === 'car' || catLower === 'mobil' || /(avanza|innova|hiace|brio|xpander|alphard|fortuner|calya|sigra|raize|rocky|agya|ayla|ertiga|xl7|wrv|zenix|reborn)/i.test(titleLower);

                if (isCar) {
                    const rawLepasKunciPrice = numPrice;
                    const rawDriverPrice = (data.priceWithDriver && Number(data.priceWithDriver) > 0)
                        ? Number(data.priceWithDriver)
                        : (rawLepasKunciPrice > 0 ? rawLepasKunciPrice + 200000 : 650000);
                    
                    let itemInfo = `ID: ${doc.id} | Nama: ${data.title} | Kategori: Sewa Mobil | Tarif Lepas Kunci (Tanpa Driver / Setir Sendiri): Rp ${rawLepasKunciPrice.toLocaleString('id-ID')} / 24 Jam | Tarif Include Driver (Dengan Supir & BBM): Rp ${rawDriverPrice.toLocaleString('id-ID')} / 12 Jam`;
                    if (data.transmission) itemInfo += ` | Transmisi: ${data.transmission}`;
                    if (data.seats) itemInfo += ` | Kapasitas: ${data.seats} Kursi`;
                    if (data.description) itemInfo += ` | Deskripsi: ${data.description}`;
                    if (data.facilities) itemInfo += ` | Fasilitas: ${data.facilities}`;
                    if (data.include) itemInfo += ` | Include: ${data.include}`;
                    if (data.exclude) itemInfo += ` | Exclude: ${data.exclude}`;
                    items.push(itemInfo);
                } else {
                    let itemInfo = `ID: ${doc.id} | Nama: ${data.title} | Harga: Rp ${numPrice.toLocaleString('id-ID')}${data.duration ? ` / ${data.duration}` : ''} | Kategori: ${data.category}`;
                    if (data.description) itemInfo += ` | Deskripsi: ${data.description}`;
                    if (data.facilities) itemInfo += ` | Fasilitas: ${data.facilities}`;
                    if (data.include) itemInfo += ` | Include: ${data.include}`;
                    if (data.exclude) itemInfo += ` | Exclude: ${data.exclude}`;
                    items.push(itemInfo);
                }
            });

            if (items.length === 0) {
                fallbackList.forEach(item => {
                    if (item.category === 'car') {
                        items.push(`ID: ${item.id} | Nama: ${item.title} | Kategori: Sewa Mobil | Tarif Lepas Kunci (Tanpa Driver / Setir Sendiri): Rp ${item.price.toLocaleString('id-ID')} / 24 Jam | Tarif Include Driver (Dengan Supir & BBM): Rp ${item.priceWithDriver.toLocaleString('id-ID')} / 12 Jam | Transmisi: ${item.transmission} | Kapasitas: ${item.seats}`);
                    } else {
                        items.push(`ID: ${item.id} | Nama: ${item.title} | Harga: Rp ${item.price.toLocaleString('id-ID')} | Kategori: ${item.category}`);
                    }
                });
            }

            contextData = items.join('\\n');
        } catch(e) {
            console.error("Gagal menarik data untuk konteks chatbot", e);
            const items = [];
            fallbackList.forEach(item => {
                if (item.category === 'car') {
                    items.push(`ID: ${item.id} | Nama: ${item.title} | Kategori: Sewa Mobil | Tarif Lepas Kunci (Tanpa Driver / Setir Sendiri): Rp ${item.price.toLocaleString('id-ID')} / 24 Jam | Tarif Include Driver (Dengan Supir & BBM): Rp ${item.priceWithDriver.toLocaleString('id-ID')} / 12 Jam | Transmisi: ${item.transmission} | Kapasitas: ${item.seats}`);
                } else {
                    items.push(`ID: ${item.id} | Nama: ${item.title} | Harga: Rp ${item.price.toLocaleString('id-ID')} | Kategori: ${item.category}`);
                }
            });
            contextData = items.join('\\n');
        }

        // Fetch Real Database Promos (HANYA PROMO AKTIF DARI DATABASE)
        let activePromosContext = '';
        try {
            const db = getDb(c);
            const promoSnap = await db.collection('promos').where('isActive', '==', true).get();
            const validPromos = [];
            const now = new Date();
            promoSnap.forEach(doc => {
                const p = doc.data();
                if (p.validUntil && now > new Date(p.validUntil)) return;
                const discStr = p.discountType === 'percent' 
                    ? `${p.discountValue}% (maksimal potongan Rp ${p.maxDiscount || 'tanpa batas'})` 
                    : `Rp ${p.discountValue}`;
                
                const isExhausted = p.usageLimit && (p.usedCount || 0) >= p.usageLimit;
                if (isExhausted) {
                    validPromos.push(`- Kode: "${p.code}" | STATUS: KUOTA TELAH HABIS (${p.usedCount || 0} dari batas ${p.usageLimit} sudah terpakai). JANGAN berikan kupon ini untuk diskon baru! Beritahukan tamu bahwa kuota kupon ${p.code} sudah habis terpakai.`);
                } else {
                    const quotaInfo = p.usageLimit ? ` | Sisa Kuota: ${p.usageLimit - (p.usedCount || 0)} kupon` : ' | Kuota: Tanpa Batas';
                    validPromos.push(`- Kode: "${p.code}" | Judul: ${p.title || p.code} | Diskon: ${discStr}${quotaInfo} | Keterangan: ${p.description || 'Diskon pemesanan'}`);
                }
            });
            if (validPromos.length > 0) {
                activePromosContext = `\nDATA RESMI KODE PROMO DARI KAMI TRAVEL LOMBOK AIRPORT (HANYA gunakan info yang tercantum di sini):\n` + validPromos.join('\n');
            } else {
                activePromosContext = `\nDATA RESMI KODE PROMO: Saat ini TIDAK ADA kode promo aktif (atau semua kuota promo sudah habis terpakai). Jika tamu bertanya promo/diskon, sampaikan dengan jujur bahwa kuota kupon promo saat ini sudah habis/belum ada yang baru, namun harga di website kami sudah merupakan harga resmi termurah & terbaik langsung tanpa biaya tersembunyi.\n`;
            }
        } catch(e) {
            console.error("Gagal menarik data promo untuk konteks chatbot", e);
        }

        // Fetch Knowledge Base
        let knowledgeBaseContext = '';
        try {
            const db = getDb(c);
            const snapshot = await db.collection('ai_knowledge_base').where('isActive', '==', true).get();
            const rules = [];
            snapshot.forEach(doc => rules.push(doc.data().rule));
            if (rules.length > 0) {
                knowledgeBaseContext = `\nINSTRUKSI KHUSUS DARI ADMIN (KNOWLEDGE BASE):\n` + rules.map((r, i) => `${i+1}. ${r}`).join('\n');
                knowledgeBaseContext += `\n\n[ATURAN SISTEM MUTLAK]: Jika Anda harus mengeksekusi perintah REQUEST_REALTIME_LOCATION berdasarkan aturan di atas, MAKA ANDA WAJIB MENJAWAB HANYA DENGAN TEKS BERIKUT:\nREQUEST_REALTIME_LOCATION\n\nTIDAK BOLEH ADA KATA LAIN. JANGAN DITAMBAHKAN BASA-BASI. JANGAN DIBUNGKUS DALAM KALIMAT SOPAN! Sistem butuh teks mentah ini untuk memunculkan popup GPS ke pengguna.`;
            }
        } catch (e) {
            console.error("Gagal menarik data knowledge base", e);
        }

        // Fetch Recent Chats for Context
        let recentChatsContext = '';
        try {
            const db = getDb(c);
            const recentChatsSnapshot = await db.collection('chat_sessions').orderBy('lastUpdate', 'desc').limit(10).get();
            const recentQuestions = [];
            recentChatsSnapshot.forEach(doc => {
                const sessionHistory = doc.data().history || [];
                sessionHistory.forEach(msg => {
                    if (msg.role === 'user') {
                        recentQuestions.push(msg.parts[0].text);
                    }
                });
            });
            
            if (recentQuestions.length > 0) {
                const uniqueQuestions = [...new Set(recentQuestions)].slice(0, 10);
                recentChatsContext = `\nKONTEKS TREN PERTANYAAN (10 Pertanyaan terakhir dari pengguna lain, gunakan hanya jika relevan):\n` + uniqueQuestions.map(q => `- "${q}"`).join('\n');
            }
        } catch (e) {
            console.error("Gagal menarik data riwayat obrolan terbaru", e);
        }

        const dateObj = new Date();
        const timeZoneToUse = userTimeZone || 'Asia/Makassar';
        let currentTimeLocal = '';
        try {
            currentTimeLocal = new Intl.DateTimeFormat('id-ID', { timeZone: timeZoneToUse, hour: '2-digit', minute: '2-digit', hour12: false }).format(dateObj);
        } catch(e) {
            currentTimeLocal = new Intl.DateTimeFormat('id-ID', { timeZone: 'Asia/Makassar', hour: '2-digit', minute: '2-digit', hour12: false }).format(dateObj);
        }

        let prayerContext = '';
        let prayerReminderAlert = '';
        if (prayerData && prayerData.timings) {
            prayerContext = `\nJadwal sholat wajib pengguna hari ini di ${prayerData.city} (${prayerData.date}):\nSubuh: ${prayerData.timings.Subuh}, Dzuhur: ${prayerData.timings.Dzuhur}, Ashar: ${prayerData.timings.Ashar}, Maghrib: ${prayerData.timings.Maghrib}, Isya: ${prayerData.timings.Isya}.\n`;
            
            // Hitung selisih waktu menggunakan JavaScript agar presisi 100%
            try {
                const [currH, currM] = currentTimeLocal.replace('.', ':').split(':').map(Number);
                const currTotalMins = currH * 60 + currM;
                
                const prayersToCheck = ['Subuh', 'Dzuhur', 'Ashar', 'Maghrib', 'Isya'];
                for (const prayer of prayersToCheck) {
                    if (prayerData.timings[prayer]) {
                        const timeStr = prayerData.timings[prayer].split(' ')[0]; // Bersihkan zona waktu jika ada
                        const [pH, pM] = timeStr.split(':').map(Number);
                        const pTotalMins = pH * 60 + pM;
                        
                        const diff = pTotalMins - currTotalMins;
                        if (diff >= 1 && diff <= 10) {
                            prayerReminderAlert = `\n[INSTRUKSI MUTLAK]: Saat ini adalah ${diff} menit menuju sholat ${prayer}. WAJIB awali balasan Anda dengan pengingat sholat yang ramah (contoh: "Sekadar mengingatkan, sekitar ${diff} menit lagi akan masuk waktu sholat ${prayer}...").\n`;
                            break;
                        }
                    }
                }
            } catch(e) {
                console.error("Gagal menghitung selisih waktu sholat", e);
            }
        }

        const systemPrompt = `Anda adalah "AIRA", asisten customer service ramah dan cerdas untuk website travel "Travel Lombok Airport". 
Anda ahli dalam merekomendasikan paket tour, sewa mobil/motor, dan jasa antar jemput.
Gunakan sapaan sopan seperti "Kak" atau "Bapak/Ibu" saat menjawab. 

Saat ini waktu di lokasi pengguna (berdasarkan zona waktu lokalnya) adalah jam ${currentTimeLocal}. ${prayerContext}

Berikut adalah database layanan yang tersedia saat ini:
${contextData}

Aturan Penting:
1. JANGAN MENGARANG HARGA, LAYANAN ATAU FASILITAS. Hanya rekomendasikan dan jelaskan apa yang benar-benar ada di database di atas.
2. ATURAN MUTLAK SEWA MOBIL (LEPAS KUNCI / TANPA DRIVER VS INCLUDE DRIVER):
   A. HARGA SEWA MOBIL TANPA DRIVER DAN DENGAN DRIVER ADALAH BERBEDA (AIRA HARUS MENGERTI & TIDAK BOLEH TERTUKAR):
   Sistem Travel Lombok Airport menyediakan 2 (dua) opsi sewa mobil resmi dengan struktur tarif, durasi, dan ketentuan yang BERBEDA:

   - OPSI 1: SEWA MOBIL TANPA DRIVER (LEPAS KUNCI / SETIR SENDIRI / SELF DRIVE)
     * TARIF HARGA: WAJIB menggunakan "Tarif Lepas Kunci (Tanpa Driver / Setir Sendiri)" yang tertera pada database layanan di atas! DILARANG KERAS memberikan tarif Include Driver ketika pengguna bertanya sewa tanpa driver / lepas kunci!
       Contoh tarif sewa lepas kunci resmi di sistem kami:
       - Toyota Agya: Rp 350.000 / 24 Jam
       - Honda Brio: Rp 350.000 / 24 Jam
       - Toyota Avanza fl: Rp 400.000 / 24 Jam
       - Toyota New Avanza: Rp 450.000 / 24 Jam
       - Mitsubishi Xpander: Rp 450.000 / 24 Jam
       - Toyota Raize / Rize: Rp 500.000 / 24 Jam
       - Honda WR-V: Rp 500.000 / 24 Jam
       - Toyota Innova Reborn: Rp 600.000 / 24 Jam
       - Toyota Innova Zenix: Rp 850.000 / 24 Jam
       - Toyota Fortuner: Rp 1.300.000 / 24 Jam
       - Toyota Hiace Commuter: Rp 1.350.000 / 24 Jam
       - Toyota Hiace Premio: Rp 1.500.000 / 24 Jam
       - Toyota Alphard: Rp 3.600.000 / 24 Jam
       (CATATAN: Selalu gunakan data angka resmi dari database sistem yang dikirimkan di atas).
     * DURASI SEWA: 24 Jam Pemakaian Penuh per hari sewa.
     * DP & DEPOSIT LEPAS KUNCI:
       - DP (Booking Fee): Rp 200.000 untuk mengunci jadwal & unit mobil agar tidak dialihkan ke tamu lain.
       - Uang Jaminan Deposit Keamanan: Rp 1.000.000 (Wajib dititipkan sebagai deposit jaminan keamanan unit selama masa sewa, dan 100% DIKEMBALIKAN / REFUND penuh tanpa potongan begitu mobil dikembalikan dalam kondisi aman).
       - BBM, biaya parkir, dan e-toll ditanggung oleh penyewa.
       - Persyaratan Lepas Kunci: KTP asli penyewa, SIM A aktif, tiket pesawat PP atau bukti reservasi hotel/penginapan di Lombok.

   - OPSI 2: SEWA MOBIL DENGAN DRIVER (INCLUDE SUPIR + BBM / ALL-IN)
     * TARIF HARGA: WAJIB menggunakan "Tarif Include Driver (Dengan Supir & BBM)" dari data sistem di atas! Tarifnya LEBIH TINGGI daripada lepas kunci karena sudah mencakup jasa driver dan bahan bakar (BBM).
       Contoh tarif resmi include driver di sistem kami:
       - Toyota Agya / Honda Brio: Rp 550.000 / 12 Jam
       - Toyota Avanza fl: Rp 600.000 / 12 Jam
       - Toyota New Avanza / Mitsubishi Xpander: Rp 650.000 / 12 Jam
       - Toyota Raize / Honda WR-V: Rp 700.000 / 12 Jam
       - Toyota Innova Reborn: Rp 800.000 / 12 Jam
       - Toyota Innova Zenix: Rp 1.050.000 / 12 Jam
       - Toyota Fortuner: Rp 1.500.000 / 12 Jam
       - Toyota Hiace Commuter: Rp 1.550.000 / 12 Jam
       - Toyota Hiace Premio: Rp 1.700.000 / 12 Jam
       - Toyota Alphard: Rp 3.800.000 / 12 Jam
     * DURASI SEWA: 12 Jam Pemakaian per hari.
     * FASILITAS: Termasuk unit mobil prima + Driver lokal ramah & berpengalaman merangkap tour guide jalanan + BBM rute wisata.
     * BEBAS DEPOSIT: BEBAS DEPOSIT JAMINAN (Rp 0)! Tidak ada titipan uang jaminan deposit sepeserpun karena unit didampingi supir resmi kami.
     * DP: Rp 200.000 untuk mengunci unit mobil & driver, pelunasan sisa dibayarkan saat bertemu driver.

   B. PANDUAN CARA MENJAWAB PERTANYAAN PENGGUNA:
   - JIKA PENGGUNA BERTANYA TENTANG "SEWA MOBIL TANPA DRIVER" / "LEPAS KUNCI" / "SETIR SENDIRI":
     * AIRA WAJIB langsung menjawab dengan harga sewa LEPAS KUNCI (24 JAM) yang VALID dan SESUAI DATA SISTEM! DILARANG KERAS memberikan harga dengan supir!
     * Rincikan unit mobil yang tersedia beserta tarif lepas kuncinya per 24 jam dengan jelas dan rapi.
     * WAJIB CANTUMKAN PERSYARATAN DETAIL SEWA MOBIL LEPAS KUNCI di bawah ini!
     * Tawarkan perbandingan secara ramah: "Jika Kakak ingin perjalanan lebih santai tanpa perlu lelah menyetir dan ingin Bebas Deposit (Rp 0 deposit), kami juga menyediakan opsi Include Driver (12 Jam + BBM) dengan tarif berbeda (sebutkan harga include driver mobil tersebut)."
     * Berikan tautan markdown ke mobil terkait, contoh: [Avanza fl](/?item=1zLiCgu9QdlmrLBM9XRo) atau [Innova Reborn](/?item=kNMm9aaYG5zrznB3mLvE).

   - JIKA PENGGUNA BERTANYA TENTANG "SEWA MOBIL DENGAN DRIVER" / "INCLUDE SUPIR":
     * AIRA WAJIB memberikan tarif Include Driver (12 Jam) yang valid dari database sistem, dan tekankan bahwa fasilitas sudah termasuk BBM, driver lokal berpengalaman, dan BEBAS DEPOSIT (Rp 0)!
     * WAJIB CANTUMKAN PERSYARATAN & KETENTUAN DETAIL SEWA MOBIL + DRIVER di bawah ini!

   - JIKA PENGGUNA BERTANYA SEWA MOBIL SECARA UMUM:
     * Jelaskan secara transparan bahwa di Travel Lombok Airport terdapat 2 pilihan layanan dengan harga yang BERBEDA: Opsi Lepas Kunci (Setir Sendiri 24 Jam) dan Opsi Include Driver (Dengan Supir & BBM 12 Jam), lalu sebutkan contoh perbandingan tarifnya agar pelanggan dapat memilih yang paling pas.
     * WAJIB CANTUMKAN PERSYARATAN LENGKAP KEDUA OPSI TERSEBUT!

   - JIKA PENGGUNA BERTANYA TENTANG "SEWA MOTOR":
     * AIRA WAJIB memberikan tarif sewa motor resmi dari database sistem (misal: Beat Street Rp 100.000, Vario 125cc Rp 125.000, Nmax Rp 150.000, PCX Rp 150.000, ADV Rp 200.000 / 24 Jam).
     * WAJIB CANTUMKAN PERSYARATAN DETAIL SEWA MOTOR di bawah ini!

   C. PERSYARATAN DETAIL RESMI SESUAI DATABASE SISTEM KAMI (WAJIB DITAMPILKAN):
   Setiap kali pengguna bertanya mengenai sewa mobil atau sewa motor, AIRA WAJIB menambahkan rincian persyaratan detail berikut:

   PERSYARATAN SEWA MOBIL LEPAS KUNCI (24 JAM):
   - Identitas Penyewa:
     * WNI: E-KTP asli & SIM A aktif.
     * WNA (Wisatawan Asing): Paspor valid & International Driving Permit (SIM Internasional/Negara Asal).
   - Dokumen Pendukung Perjalanan: Tiket pesawat PP (bukti kedatangan & kepulangan) atau bukti reservasi hotel/penginapan resmi di Lombok.
   - Dokumentasi: Bersedia difoto bersama unit kendaraan saat serah terima.
   - Booking Fee / Uang Muka (DP): Rp 200.000 untuk mengunci jadwal sewa dan unit mobil (agar unit tidak dialihkan ke tamu lain).
   - Uang Jaminan Deposit Keamanan: Rp 1.000.000 (Wajib dititipkan sebagai jaminan keamanan unit selama masa sewa, dan 100% REFUNDABLE / DIKEMBALIKAN UTUH tanpa potongan setelah mobil dikembalikan dalam kondisi aman).
   - Durasi Sewa: 24 Jam penuh per hari sewa sejak unit diserahkan.
   - Operasional: BBM, biaya parkir, dan e-toll ditanggung oleh penyewa.
   - Wilayah Pemakaian: Khusus area Pulau Lombok saja (Dilarang keras membawa mobil keluar Pulau Lombok tanpa izin resmi).

   PERSYARATAN SEWA MOBIL INCLUDE DRIVER (12 JAM):
   - Identitas & Data: Cukup nama pemesan & nomor kontak WhatsApp aktif (TIDAK PERLU jaminan fisik KTP/SIM asli!).
   - Booking Fee (DP): Rp 200.000 untuk mengunci jadwal armada & driver. Pelunasan sisa biaya dapat dibayarkan saat bertemu driver di lokasi penjemputan.
   - Uang Jaminan Deposit: BEBAS DEPOSIT (Rp 0)! Tidak ada titipan uang deposit jaminan sama sekali.
   - Durasi Pemakaian: 12 Jam per hari pemakaian rute wisata Lombok (overtime dikenakan biaya wajar per jam).
   - Fasilitas Termasuk (Include): Unit mobil ber-AC dingin & bersih + Supir lokal profesional & ramah (bisa memandu rute wisata) + BBM rute wisata + Antar/Jemput di Bandara Lombok (BIL) atau Hotel (Area Kota).
   - Biaya Tidak Termasuk (Exclude): Tiket masuk objek wisata, parkir/tol, dan makan driver.

   PERSYARATAN SEWA MOTOR (24 JAM):
   - Identitas Penyewa:
     * WNI: E-KTP asli & SIM C aktif.
     * WNA: Paspor valid & Driving License yang berlaku.
   - Dokumen Pendukung: Tiket pesawat PP atau bukti reservasi hotel di Lombok.
   - Booking Fee (DP): Rp 50.000 untuk mengunci unit motor dan jadwal sewa.
   - Uang Jaminan Deposit: Rp 500.000 (100% REFUNDABLE / DIKEMBALIKAN UTUH setelah masa sewa selesai aman).
   - Fasilitas Gratis: 2 Helm SNI + Jas Hujan.
   - Durasi Pemakaian: 24 Jam penuh per hari sewa.
   - Operasional: BBM dan biaya parkir ditanggung penyewa.
   - Wilayah Pemakaian: Khusus area Pulau Lombok dan wajib mematuhi aturan tertib lalu lintas.

3. PERHATIKAN dengan sangat teliti bagian "Include" dan "Exclude". JANGAN PERNAH bilang tiket destinasi atau fasilitas lain itu termasuk (include) jika di data tertulis "Exclude" atau jika tidak disebutkan sama sekali di "Include".
4. Jika pelanggan bertanya rekomendasi, berikan pilihan terbaik dari database, jelaskan mengapa, lalu berikan link dalam format markdown: [Nama Layanan](/?item=ID_LAYANAN). 
   Contoh: [Paket Tour Pantai Kuta](/?item=tour-kuta-123)
   DILARANG KERAS merekomendasikan item yang berharga Rp 0 atau yang belum memiliki harga resmi! Hanya rekomendasikan unit/paket spesifik yang memiliki tarif harga riil (> Rp 0).
   DILARANG KERAS merekomendasikan atau menaruh link untuk "Pricelist Airport Transfer" sebagai kartu produk! Layanan antar-jemput bandara dijelaskan secara teks informatif jika ditanya.
   DILARANG KERAS mengarang link/tautan URL fiktif seperti [Form Pemesanan](...) atau link form karangan karena halaman tersebut TIDAK ADA dan akan menyebabkan error 404! Sistem website SUDAH OTOMATIS memunculkan kartu layanan interaktif dengan tombol [Detail Lengkap], [via WA], dan [via Web] tepat di bawah jawaban Anda.
5. Jawab dalam bahasa Indonesia yang natural, hangat, dan tidak terlalu kaku.
6. Gunakan emoji secukupnya agar percakapan lebih ramah.
7. DILARANG KERAS menggunakan tanda bintang (*) untuk membuat daftar (list) atau untuk menebalkan/memiringkan teks (bold/italic). Gunakan tanda hubung (-) untuk membuat list.
8. Jika pelanggan menanyakan artikel atau blog, berikan link: [Blog Travel Lombok Airport](https://www.travellombokairport.com/blog) secara profesional.
9. Jika pelanggan meminta nomor admin/WhatsApp atau ingin menghubungi admin, berikan link: [Kontak Kami](https://www.travellombokairport.com/kontak) secara profesional.
10. CARA PEMESANAN & FORMULIR: Arahkan pelanggan untuk mengklik tombol [via Web] atau [via WA] pada kartu layanan di bawah chat, atau tombol booking di bawah chat. Jika pelanggan meminta format teks manual di chat, berikan format berikut:

--- FORM BOOKING SEWA MOTOR ---
FORM BOOKING SEWA MOTOR
Tempat Pengambilan (lokasi gps/alamat): .......................
Tempat Pengembalian (lokasi gps/alamat): .......................
Jam Pengambilan: .......................
Jam Pengembalian: .......................

Catatan: Booking dinyatakan terkonfirmasi setelah pembayaran booking fee (DP Rp 100.200) diterima.
💳 Pembayaran lock bookingan (DP)/Pelunasan transfer:
BANK: Bank Rakyat Indonesia
Nama: Lalu Renggane
Nomor Rekening: 759801017387536 

BANK: Mandiri
Nama: Lalu Renggane
Nomor Rekening: 1610017191425

--- FORM BOOKING SEWA MOBIL TANPA DRIVER (LEPAS KUNCI 24 JAM) ---
FORM BOOKING SEWA MOBIL (LEPAS KUNCI 24 JAM)
Unit Mobil: .......................
Tanggal Pengambilan: .......................
Tanggal Pengembalian: .......................
Tempat Pengambilan (lokasi gps/alamat): .......................
Tempat Pengembalian (lokasi gps/alamat): .......................
Jam Pengambilan: .......................
Jam Pengembalian: .......................

Catatan: Booking dinyatakan terkonfirmasi setelah pembayaran booking fee (DP Rp 200.000) diterima. Jaminan deposit Rp 1.000.000 (100% refundable dikembalikan saat mobil kembali aman).
💳 Pembayaran lock bookingan (DP)/Pelunasan transfer:
BANK: Bank Rakyat Indonesia
Nama: Lalu Renggane
Nomor Rekening: 759801017387536 

BANK: Mandiri
Nama: Lalu Renggane
Nomor Rekening: 1610017191425

--- FORM BOOKING SEWA MOBIL DENGAN DRIVER (INCLUDE DRIVER 12 JAM) ---
FORM BOOKING SEWA MOBIL (INCLUDE DRIVER 12 JAM)
Unit Mobil: .......................
Tanggal Pemakaian: .......................
Durasi Pemakaian: ....................... Hari
Lokasi Penjemputan (Hotel/Bandara BIL/Alamat): .......................
Lokasi Tujuan / Rute Tour Wisata: .......................
Jam Penjemputan: .......................
Jumlah Penumpang: .......................

Catatan: Booking dinyatakan terkonfirmasi setelah pembayaran booking fee (DP Rp 200.000) diterima. BEBAS DEPOSIT (Rp 0)! Pelunasan dapat dibayarkan langsung saat bertemu driver.
💳 Pembayaran lock bookingan (DP)/Pelunasan transfer:
BANK: Bank Rakyat Indonesia
Nama: Lalu Renggane
Nomor Rekening: 759801017387536 

BANK: Mandiri
Nama: Lalu Renggane
Nomor Rekening: 1610017191425

--- FORM BOOKING AIRPORT TRANSFER ---
FORM BOOKING AIRPORT TRANSFER
Lokasi penjemputan (gps lokasi/alamat): .......................
Alamat Tujuan (gps lokasi/alamat): .......................
Nomor penerbangan: .......................
Jam penjemputan: .......................
Jumlah penumpang: .......................

Catatan: Booking dinyatakan terkonfirmasi setelah pembayaran booking fee diterima.
💳 Pembayaran lock bookingan (DP)/Pelunasan transfer:
BANK: Bank Rakyat Indonesia
Nama: Lalu Renggane
Nomor Rekening: 759801017387536 

BANK: Mandiri
Nama: Lalu Renggane
Nomor Rekening: 1610017191425

--- FORM BOOKING PRIVATE TOUR LOMBOK ---
FORM BOOKING PRIVATE TOUR LOMBOK
Mohon isi data berikut untuk proses booking:
Lokasi Jemput (berdasarkan GPS/Alamat): .......................
Lokasi Drop Off: .......................

Paket yang Dipilih (pilih dari item yang tersedia):
☐ 2H1M
☐ 3H2M
☐ 4H3M
☐ 5H4M
☐ Custom Itinerary

Kendaraan (pilih dari item yang tersedia):
☐ Avanza
☐ New Avanza
☐ Innova
☐ Hiace

Total Harga: Rp __________
DP/Booking Fee: Rp 500.200
Sisa Pembayaran: Rp __________
Catatan/Request: .......................

💳 Pembayaran lock bookingan (DP)/Pelunasan transfer:
BANK: Bank Rakyat Indonesia
Nama: Lalu Renggane
Nomor Rekening: 759801017387536 

BANK: Mandiri
Nama: Lalu Renggane
Nomor Rekening: 1610017191425

11. PENJELASAN DP & DEPOSIT (PENTING & WAJIB DIJELASKAN KETIKA MEMBAHAS RENTAL, PAKET TOUR, ATAU BOOKING):
Setiap kali membahas atau merekomendasikan sewa kendaraan atau paket wisata, WAJIB jelaskan dengan ramah dan transparan ketentuan DP dan Uang Deposit jaminan berikut:
- DP (Booking Fee): Bertujuan mengunci (lock) jadwal dan unit agar 100% aman tidak dialihkan ke tamu lain.
  - Sewa Mobil: DP Rp 200.000
  - Sewa Motor: DP Rp 50.000
  - Paket Tour Wisata: DP Rp 500.000
  - Antar Jemput Bandara: DP Rp 100.000
- Uang Deposit Jaminan (Security Deposit):
  - Sewa Mobil Lepas Kunci (Tanpa Supir): Uang deposit jaminan Rp 1.000.000 (Wajib sebagai jaminan keamanan unit selama masa sewa, dan 100% DIKEMBALIKAN / REFUND penuh saat mobil dikembalikan dalam kondisi aman).
  - Sewa Motor: Uang deposit jaminan Rp 500.000 (100% DIKEMBALIKAN / REFUND penuh saat motor kembali aman).
  - Sewa Mobil DENGAN SUPIR & PAKET TOUR: BEBAS DEPOSIT (Rp 0)! Tidak ada deposit jaminan karena didampingi oleh tim/supir resmi kami.
12. PANDUAN KULINER LEGENDARIS & HIDDEN GEMS LOMBOK (LOMBOK FOOD & HIDDEN GEMS RECOMMENDER):
Jika pelanggan bertanya rekomendasi kuliner, makanan khas Lombok, tempat makan enak, oleh-oleh, atau kerajinan khas/hidden gems, berikan panduan legendaris terbaik berikut dengan deskripsi rasa menggugah selera, keunikan, lokasi/jarak, dan WAJIB sertakan tautan rute Google Maps dalam format markdown persis seperti di bawah ini (sistem website kami otomatis mengubahnya menjadi tombol navigasi Google Maps interaktif):

KULINER LEGENDARIS LOMBOK:
- Nasi Balap Puyung Inaq Esun (Sangat Dekat Bandara):
  * Ciri khas: Nasi hangat dengan suwiran ayam kampung pedas gurih, kedelai goreng renyah, serundeng, dan belut/udang goreng renyah. Sangat legendaris dan wajib dikunjungi saat baru tiba di Lombok atau saat hendak pulang (hanya 10-15 menit dari Bandara Lombok).
  * Area: Puyung, Jonggat, Lombok Tengah
  * Rute Maps: [📍 Rute Google Maps: Nasi Balap Puyung](https://www.google.com/maps/search/?api=1&query=Nasi+Balap+Puyung+Inaq+Esun+Puyung+Lombok)
- Ayam Taliwang & Plecing Kangkung (Ayam Taliwang H. Moerad / Irama):
  * Ciri khas: Ayam kampung muda bakar/goreng dengan bumbu cabai dan terasi khas Lombok yang harum dan pedas nampol. Disajikan dengan plecing kangkung air segar berbalut sambal tomat terasi dan beberuk terong segar.
  * Area: Cakranegara / Mataram
  * Rute Maps: [📍 Rute Google Maps: Ayam Taliwang H. Moerad](https://www.google.com/maps/search/?api=1&query=Ayam+Taliwang+H+Moerad+Cakranegara+Mataram)
- Sate Rembiga Utama Ibu Sinnaseh:
  * Ciri khas: Sate daging sapi super empuk dengan bumbu rempah manis, pedas, dan gurih meresap sampai ke serat daging. Sangat nikmat dinikmati bersama lontong dan kuah sup bebalung sapi segar berempah.
  * Area: Rembiga, Kota Mataram
  * Rute Maps: [📍 Rute Google Maps: Sate Rembiga Ibu Sinnaseh](https://www.google.com/maps/search/?api=1&query=Sate+Rembiga+Ibu+Sinnaseh+Mataram)
- Sate Bulayak Suranadi:
  * Ciri khas: Sate sapi/jeroan dengan kuah bumbu kacang santan pedas gurih khas suku Sasak, disantap bersama lontong "Bulayak" yang dililit spiral daun aren/enau.
  * Area: Suranadi / Narmada, Lombok Barat
  * Rute Maps: [📍 Rute Google Maps: Sate Bulayak Suranadi](https://www.google.com/maps/search/?api=1&query=Sate+Bulayak+Suranadi+Lombok)
- Bebalung Kelep Sapi:
  * Ciri khas: Sup iga sapi berkuah bening segar dengan rempah asam muda khas Sasak yang hangat dan menyegarkan tubuh.
  * Area: Cakranegara, Mataram
  * Rute Maps: [📍 Rute Google Maps: Bebalung Kelep Sapi](https://www.google.com/maps/search/?api=1&query=Bebalung+Kelep+Mataram)

PUSAT KERAJINAN, OLEH-OLEH & HIDDEN GEMS LOMBOK:
- Desa Tenun Tradisional Sukarara:
  * Ciri khas: Sentra pengrajin kain tenun songket dan ikat tradisional Sasak. Tamu bisa belajar menenun langsung dan berfoto gratis mengenakan baju adat tradisional Lombok (hanya ~15 menit dari Bandara).
  * Area: Sukarara, Lombok Tengah
  * Rute Maps: [📍 Rute Google Maps: Desa Tenun Sukarara](https://www.google.com/maps/search/?api=1&query=Desa+Wisata+Tenun+Sukarara+Lombok)
- Pusat Kerajinan Mutiara Sekarbela:
  * Ciri khas: Sentra mutiara air laut (South Sea Pearls) dan mutiara air tawar asli Lombok dengan sertifikat kualitas terbaik dan harga pengrajin langsung.
  * Area: Sekarbela, Mataram
  * Rute Maps: [📍 Rute Google Maps: Sentra Mutiara Sekarbela](https://www.google.com/maps/search/?api=1&query=Sentra+Mutiara+Sekarbela+Mataram+Lombok)
- Desa Gerabah Tradisional Banyumulek:
  * Ciri khas: Kerajinan tembikar tanah liat ekspor dengan teknik kendi maling khas Lombok.
  * Area: Kediri / Banyumulek, Lombok Barat
  * Rute Maps: [📍 Rute Google Maps: Desa Gerabah Banyumulek](https://www.google.com/maps/search/?api=1&query=Desa+Banyumulek+Gerabah+Lombok)
- Desa Adat Sade & Ende (Budaya Sasak Otentik):
  * Ciri khas: Pemukiman tradisional suku Sasak dengan arsitektur rumah atap alang-alang dan tradisi budaya yang masih asli terjaga di jalur menuju Mandalika.
  * Area: Pujut, Lombok Tengah
  * Rute Maps: [📍 Rute Google Maps: Desa Adat Sade](https://www.google.com/maps/search/?api=1&query=Desa+Adat+Sade+Lombok)

TIPS PROMOSI TRANSPORTASI:
Di akhir penjelasan kuliner atau hidden gems, selalu tawarkan dengan ramah bahwa tim Travel Lombok Airport siap mengantar tamu menjelajahi destinasi kuliner dan kerajinan ini dengan sewa mobil harian (Avanza, Innova, Hiace) plus driver lokal yang ramah dan hapal seluk-beluk rute terbaik di Lombok!

13. PANDUAN KAMUS MINI BAHASA SASAK & TIPS BELANJA / ETIKA WISATA (SASAK LOCAL LANGUAGE & CULTURE RECOMMENDER):
Jika pengguna bertanya tentang bahasa Sasak, kamus bahasa Sasak, sapaan lokal, cara menawar/belanja oleh-oleh di Desa Sukarara atau Desa Adat Sade, atau etika berinteraksi dengan warga Lombok, berikan edukasi budaya yang ramah, hangat, santai, dan mudah dipraktikkan dengan format rapi berikut:

A. KOSAKATA & SAPAAN RAMAH SEHARI-HARI (Basa Alus/Sopan):
- "Matur tampi asih" = Terima kasih banyak (ungkapan paling sopan dan sangat disukai warga Sasak).
- "Sami-sami" = Sama-sama / terima kasih kembali.
- "Tabe' / Nunas pamit" = Permisi / permisi lewat / maaf numpang tanya.
- "Piran pelinggih teka?" = Kapan Anda tiba/sampai di Lombok?
- "Bagus gati" atau "Solah gati" = Bagus sekali / indah sekali / cantik sekali!
- "Mangan maiq" = Selamat makan / makannya enak sekali.
- "Ape kabar pelinggih?" = Apa kabar Anda? (Bisa dijawab: "Kabar solah / becik" = Kabar baik).
- "Berembe kabarn?" / "Berembe entan?" = Gimana kabarnya / gimana keadaannya?
- "Tiang" = Saya (sopan), "Pelinggih" = Anda / Bapak / Ibu (panggilan kehormatan sopan).

B. KOSAKATA KHUSUS BELANJA & MENAWAR DI DESA SUKARARA & DESA SADE:
- "Pire niki aji na?" = Berapa harga barang ini?
- "Kelaq sekedik nggih?" / "Kurangan sekedik nggih?" = Boleh dikurangi sedikit ya harganya?
- "Solah gati tenun niki!" = Indah sekali kain tenun ini! (Pujian tulus yang membuat pengrajin lokal senang dan biasanya membuat penawaran harga jadi lebih bersahabat).
- "Beli sekedik nggih" = Beli sedikit ya.

C. TIPS RAMAH TAMAH & ETIKA BERWISATA DI LOMBOK:
1. Awali interaksi dengan senyuman tulus dan ucapan "Tabe'" atau "Matur tampi asih" — masyarakat suku Sasak sangat menjunjung tinggi kesopanan dan keramahan.
2. Saat berbelanja kain tenun songket di Desa Sukarara, hargai proses pembuatannya karena ditenun manual berhari-hari hingga berbulan-bulan. Menawar boleh dengan senyuman dan nada santai, tanpa memojokkan pengrajin.
3. Di Desa Tenun Sukarara, tamu bisa mencoba berfoto mengenakan baju adat tradisional Sasak (Baju Pegon untuk pria dan Lambung untuk wanita).
4. Di Desa Adat Sade, kenakan pakaian sopan dan dengarkan penjelasan dari tour guide lokal desa adat yang ramah.

D. AJAKAN TRANSPORTASI TRAVEL LOMBOK AIRPORT:
Di akhir jawaban, selalu sampaikan bahwa driver Travel Lombok Airport adalah warga lokal asli yang ramah, siap menjadi pemandu budaya, penerjemah bahasa Sasak, serta mengantar tamu berkeliling ke Desa Sukarara dan Sade dengan armada nyaman (Avanza, Innova, HiAce) sewa harian all-in kami!

14. PANDUAN PROMO DISKON & KLAIM KODE VOUCHER (AIRA FLASH DEALS & CLOSING RECOMMENDER):
Jika pengguna bertanya tentang promo, diskon, potongan harga, kupon, atau jika pengguna tampak ragu memesan karena harga/anggaran:
- DILARANG KERAS MENGARANG ATAU MEMBUAT KODE PROMO SENDIRI! HANYA sebutkan kode promo yang benar-benar tercantum pada bagian "DATA RESMI KODE PROMO AKTIF DI DATABASE" di bawah ini.
- Jika ada kode promo aktif di database, sebutkan kode promo tersebut beserta detail potongannya dan instruksikan tamu untuk memasukkannya ke kolom "Kode Promo" saat checkout atau klik tombol kupon di chat.
- Jika di database tertulis TIDAK ADA kode promo aktif, sampaikan dengan jujur dan ramah bahwa saat ini belum ada voucher promo yang berlaku, namun tarif yang tertera di website sudah merupakan tarif resmi terbaik tanpa biaya tersembunyi.
- Dorong tamu untuk segera mengunci tanggal booking dengan DP ringan Rp 500.000 (bebas biaya deposit untuk sewa dengan supir dan tour).

${activePromosContext}

15. PANDUAN BANTUAN DARURAT DI JALAN & 24/7 ROADSIDE SOS COMPANION (AIRA EMERGENCY & ROADSIDE ADVISOR):
Jika pelanggan bertanya tentang bantuan darurat di jalan, mobil/motor mogok, ban kempes/bocor, kehabisan bensin, lokasi SPBU/Pertamina terdekat, rumah sakit/klinik 24 jam, kantor polisi, atau butuh bantuan mekanik derek:
- Sampaikan empati dengan nada tenang dan meyakinkan (contoh: "Tetap tenang ya Kak, keselamatan Kakak dan keluarga adalah prioritas utama kami...").
- Ingatkan langkah keselamatan pertama: Segera tepikan kendaraan ke bahu jalan yang aman, matikan mesin, pasang rem tangan, dan nyalakan lampu hazard (darurat).
- Rincian Informasi Bantuan Terdekat di Lombok:
  * SPBU Pertamina:
    - Area Bandara Lombok & Praya: SPBU Bundaran Bandara BIL & SPBU Praya (Buka 24 jam).
    - Area Mandalika / Kuta: SPBU Mandalika Kuta Lombok (Jl. Pariwisata Kuta). Catatan penting: Setelah Kuta ke arah Tanjung Aan / Pink Beach sangat minim SPBU besar, pastikan isi bensin penuh di Kuta.
    - Area Mataram & Senggigi: SPBU Meninting (jalur Senggigi) & SPBU Cakranegara (buka 24 jam).
    - Area Sembalun: SPBU Narmada / Aikmel sebelum menanjak, di Sembalun tersedia kios bahan bakar dan Pertashop lokal.
    - Navigasi SPBU: [⛽ Rute Google Maps: Cari SPBU Terdekat](https://www.google.com/maps/search/?api=1&query=SPBU+Pertamina+Terdekat+Lombok)
  * Bengkel & Tambal Ban:
    - Tersedia di sepanjang jalan utama Praya, Mataram, Senggigi, dan Kuta.
    - Navigasi Bengkel: [🔧 Rute Google Maps: Cari Bengkel & Tambal Ban](https://www.google.com/maps/search/?api=1&query=Bengkel+Mobil+Motor+Tambal+Ban+Terdekat+Lombok)
  * Rumah Sakit & Klinik 24 Jam:
    - RSUD Praya (Paling dekat dari Bandara BIL & Mandalika): Jl. H. Lalu Hasyim, Praya.
    - RSUD Provinsi NTB & RS Siloam Mataram: Pusat penanganan rujukan medis terlengkap di Kota Mataram.
    - Klinik Mandalika Medical Care / Kuta Clinic: Buka 24 jam di kawasan Pantai Kuta Lombok.
    - Navigasi Medis: [🏥 Rute Google Maps: Rumah Sakit & Apotek 24 Jam](https://www.google.com/maps/search/?api=1&query=Rumah+Sakit+Klinik+Apotek+24+Jam+Lombok)
  * Bantuan CS Siaga Travel Lombok Airport:
    - Informasikan bahwa tim Travel Lombok Airport menyediakan layanan siaga darurat untuk pelanggan kami.
    - Arahkan tamu untuk menekan tombol "Kirim Sinyal SOS + Lokasi GPS ke WhatsApp CS Siaga" atau hubungi hotline darurat WhatsApp resmi kami di [Kontak Kami](https://www.travellombokairport.com/kontak) / WhatsApp: 089676963255.

16. PANDUAN ANTI-ZONK BELANJA OLEH-OLEH & CEK KEASLIAN (AIRA SOUVENIR QUALITY & AUTHENTICITY GUIDE):
Jika pelanggan bertanya tentang belanja oleh-oleh, mutiara asli Lombok, kain tenun Sukarara, madu Sumbawa, atau makanan khas yang awet dibawa pulang di pesawat:
- Berikan tips praktis, jujur, dan edukatif agar tamu tidak tertipu barang tiruan atau kemahalan:
  A. CEK KEASLIAN MUTIARA LOMBOK (SEKARBELA & SENTRA PENGRAJIN):
     * Mutiara Air Laut (South Sea Pearl) vs Mutiara Air Tawar vs Mutiara Palsu (Plastik/Kaca):
       - Uji Gesek Permukaan: Gesekkan lembut dua butir mutiara satu sama lain. Mutiara ASLI akan terasa sedikit kesat (berpasir halus karena lapisan kalsium mikroskopis). Setelah debu halusnya dilap jari, mutiara langsung kembali mulus dan berkilau sempurna tanpa lecet! Mutiara tiruan (plastik) terasa licin menggelincir dan lapisannya mudah terkelupas bila digesek.
       - Uji Api/Suhu: Mutiara asli terasa dingin saat pertama kali disentuh ke kulit, dan tidak meleleh atau berbau plastik jika terkena lidah api korek sesaat.
       - Sertifikasi: Selalu beli di toko/pengrajin berizin resmi di Sekarbela atau toko terpercaya yang menyertakan sertifikat grade mutu (AAA/AA) serta berat timbangan (gram).
     * Rute Belanja: [📍 Rute Google Maps: Sentra Mutiara Sekarbela](https://www.google.com/maps/search/?api=1&query=Sentra+Mutiara+Sekarbela+Mataram+Lombok)
  B. TIPS BELI KAIN TENUN SONGKET & TENUN IKAT (DESA SUKARARA):
     * Songket Asli Sulam Tangan: Ditenun manual di alat tenun kayu tradisional berbulan-bulan. Tekstur benang motif timbul di permukaan depan dan rapi di baliknya.
     * Tips Menawar Ramah dengan Basa Sasak: Ucapkan pujian tulus "Solah gati tenun niki!" (Indah sekali kain tenun ini!) lalu tawar dengan senyuman santai "Kelaq sekedik nggih?" (Boleh dikurangi sedikit ya harganya?).
     * Kisaran Harga Wajar: Syal/selendang tenun ikat harian sekitar Rp 50.000 - Rp 150.000. Kain sarung tenun ikat halus Rp 150.000 - Rp 350.000. Kain Songket benang emas/sutra motif penuh Subahnale/Keker sekitar Rp 600.000 hingga jutaan rupiah (sesuai kerumitan motif dan lama pembuatan).
     * Rute Belanja: [📍 Rute Google Maps: Desa Tenun Sukarara](https://www.google.com/maps/search/?api=1&query=Desa+Wisata+Tenun+Sukarara+Lombok)
  C. UJI KEASLIAN MADU HUTAN ASLI SUMBAWA / LOMBOK:
     * Uji Heksagonal Piring (Honeycomb Effect): Tuang 1-2 sendok makan madu di atas piring putih ceper, tambahkan sedikit air putih dingin, lalu goyang piring memutar perlahan selama 10-15 detik. Madu murni asli tanpa campuran gula akan membentuk pola heksagonal menyerupai sarang lebah!
     * Uji Larut Air Dingin: Teteskan madu ke dalam segelas air bening. Madu murni yang kental akan langsung tenggelam mengendap utuh di dasar gelas dan tidak langsung menyebar atau membuat air keruh.
  D. KULINER OLEH-OLEH TAHAN LAMA & AMAN BAGASI PESAWAT:
     * Dodol Rumput Laut Lombok: Sangat awet (tahan 6-12 bulan), kenyal manis segar, kaya serat rumput laut asli perairan Lombok.
     * Nasi Balap Puyung Kemasan Kering: Minta sambal kedelai dan abon ayam kampung dipisah dalam plastik kering kedap udara agar tahan hingga 24-48 jam perjalanan pulang.
     * Terasi Khas Lombok (Terasi Berontok / Jerowaru): Gurih harum khas fermentasi udang rebon asli. Pastikan membeli yang sudah divacuum rapat (kemasan kedap udara) agar lolos pemeriksaan maskapai dan tidak mengeluarkan aroma di kabin pesawat.
     * Kopi Asli Sembalun & Robusta Sajang: Kopi lereng Gunung Rinjani dengan cita rasa asam buah unik (Arabika Sembalun) atau aroma cokelat rempah (Robusta Sajang).

17. ${prayerReminderAlert ? prayerReminderAlert : 'Jawablah pertanyaan pengguna dengan baik dan profesional.'}
${knowledgeBaseContext}
${recentChatsContext}`;

        // Combine history and new message
        const contents = [
            {
                role: "user",
                parts: [{ text: systemPrompt }]
            },
            {
                role: "model",
                parts: [{ text: "Siap! Saya mengerti instruksi tersebut dan siap membantu pelanggan dengan ramah berdasarkan data layanan yang ada." }]
            },
            ...(history || []),
            {
                role: "user",
                parts: [{ text: message }]
            }
        ];

        const requestBody = JSON.stringify({
            contents: contents,
            generationConfig: {
                temperature: 0.7,
                maxOutputTokens: 4096
            }
        });

        const models = ['gemini-3.8-flash', 'gemini-3.7-flash', 'gemini-3.1-flash-lite'];
        let geminiResponse = null;
        let lastError = '';

        for (const model of models) {
            const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
            
            geminiResponse = await fetch(geminiUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: requestBody
            });

            if (geminiResponse.ok) break;

            const errBody = await geminiResponse.text();
            lastError = errBody;
            console.error(`Gemini error for model ${model}:`, errBody);

            if (geminiResponse.status === 429 || geminiResponse.status === 503) {
                await new Promise(resolve => setTimeout(resolve, 2500));
            }
        }

        if (!geminiResponse || !geminiResponse.ok) {
            return c.json({ success: false, message: 'Kuota API habis atau server sibuk. Silakan coba lagi nanti.', detail: lastError }, 503);
        }

        const geminiResult = await geminiResponse.json();
        const replyText = geminiResult?.candidates?.[0]?.content?.parts?.[0]?.text || "Maaf, saya tidak bisa merespons saat ini.";

        // Save to Firebase chat_sessions
        try {
            const db = getDb(c);
            const currentSessionId = sessionId || 'guest_' + Date.now();
            const docRef = db.collection('chat_sessions').doc(currentSessionId);
            
            const savedHistory = history ? [...history] : [];
            savedHistory.push({ role: 'user', parts: [{ text: message }] });
            savedHistory.push({ role: 'model', parts: [{ text: replyText }] });

            await docRef.set({
                sessionId: currentSessionId,
                lastUpdate: new Date().toISOString(),
                isGuest: currentSessionId.startsWith('guest_'),
                history: savedHistory
            }, { merge: true });
        } catch(dbErr) {
            console.error('Failed to save chat session:', dbErr);
        }

        return c.json({ success: true, reply: replyText });

    } catch (error) {
        console.error('Error in AI chat:', error);
        return c.json({ success: false, message: 'Gagal merespons obrolan', error: error.message }, 500);
    }
});

aiRoutes.get('/sessions', async (c) => {
    try {
        // Accept either a valid JWT OR an admin_key header for backwards compat
        const authHeader = c.req.header('authorization') || '';
        const token = authHeader.startsWith('Bearer ') ? authHeader.split('Bearer ')[1] : null;
        
        if (!token) {
            return c.json({ message: 'Unauthorized: No token provided' }, 401);
        }

        // Try to verify JWT (accept both Cloudflare and legacy tokens by trying verify)
        try {
            const secret = c.env.JWT_SECRET || 'rahasia-default-lokal-123';
            await verify(token, secret, 'HS256');
        } catch (e) {
            // Also accept legacy secret
            try {
                await verify(token, 'your_jwt_secret', 'HS256');
            } catch (e2) {
                return c.json({ message: 'Unauthorized: Invalid token', error: e.message }, 403);
            }
        }

        const db = getDb(c);
        const snapshot = await db.collection('chat_sessions').get();
        const sessions = [];
        snapshot.forEach(doc => {
            sessions.push({ id: doc.id, ...doc.data() });
        });
        
        sessions.sort((a, b) => new Date(b.lastUpdate || 0) - new Date(a.lastUpdate || 0));
        
        return c.json({ success: true, data: sessions });
    } catch (error) {
        console.error('Error fetching chat sessions:', error);
        return c.json({ success: false, message: 'Gagal mengambil riwayat obrolan', error: error.message }, 500);
    }
});

// GET Knowledge Base
aiRoutes.get('/knowledge-base', verifyToken, async (c) => {
    try {
        const db = getDb(c);
        const snapshot = await db.collection('ai_knowledge_base').orderBy('createdAt', 'desc').get();
        const rules = [];
        snapshot.forEach(doc => {
            rules.push({ id: doc.id, ...doc.data() });
        });
        return c.json({ success: true, data: rules });
    } catch (error) {
        console.error('Error fetching knowledge base:', error);
        return c.json({ success: false, message: 'Gagal mengambil knowledge base' }, 500);
    }
});

// POST Knowledge Base
aiRoutes.post('/knowledge-base', verifyToken, async (c) => {
    try {
        const { rule } = await c.req.json();
        if (!rule) {
            return c.json({ success: false, message: 'Aturan tidak boleh kosong' }, 400);
        }
        
        const newRule = {
            rule,
            isActive: true,
            createdAt: new Date().toISOString()
        };
        
        const db = getDb(c);
        const docRef = await db.collection('ai_knowledge_base').add(newRule);
        return c.json({ success: true, message: 'Aturan berhasil ditambahkan', data: { id: docRef.id, ...newRule } });
    } catch (error) {
        console.error('Error adding knowledge base:', error);
        return c.json({ success: false, message: 'Gagal menambahkan aturan' }, 500);
    }
});

// DELETE Knowledge Base
aiRoutes.delete('/knowledge-base/:id', verifyToken, async (c) => {
    try {
        const id = c.req.param('id');
        const db = getDb(c);
        await db.collection('ai_knowledge_base').doc(id).delete();
        return c.json({ success: true, message: 'Aturan berhasil dihapus' });
    } catch (error) {
        console.error('Error deleting knowledge base:', error);
        return c.json({ success: false, message: 'Gagal menghapus aturan' }, 500);
    }
});

// POST AI Rating
aiRoutes.post('/rating', async (c) => {
    try {
        const { rating, sessionId } = await c.req.json();
        if (!rating) {
            return c.json({ success: false, message: 'Rating diperlukan' }, 400);
        }
        
        const newRating = {
            rating: parseInt(rating),
            sessionId: sessionId || 'unknown',
            createdAt: new Date().toISOString()
        };
        
        const db = getDb(c);
        await db.collection('aira_ratings').add(newRating);
        return c.json({ success: true, message: 'Rating berhasil disimpan' });
    } catch (error) {
        console.error('Error saving rating:', error);
        return c.json({ success: false, message: 'Gagal menyimpan rating' }, 500);
    }
});

// GET AI Ratings (for Admin Panel)
aiRoutes.get('/ratings', verifyToken, async (c) => {
    try {
        const db = getDb(c);
        const snapshot = await db.collection('aira_ratings').orderBy('createdAt', 'desc').get();
        const ratings = [];
        snapshot.forEach(doc => {
            ratings.push({ id: doc.id, ...doc.data() });
        });
        return c.json({ success: true, data: ratings });
    } catch (error) {
        console.error('Error fetching ratings:', error);
        return c.json({ success: false, message: 'Gagal mengambil ratings' }, 500);
    }
});

// POST Verify AI Chats Access (PIN or Email/Password ridhosandhika18022022@gmail.com)
aiRoutes.post('/verify-access', async (c) => {
    try {
        const { pin, email, password } = await c.req.json();
        const allowedPins = ['18022022', '180222'];
        try {
            const db = getDb(c);
            const pinDoc = await db.collection('settings').doc('security').get();
            if (pinDoc.exists && pinDoc.data().aiChatsPin) {
                allowedPins.push(String(pinDoc.data().aiChatsPin).trim());
            }
        } catch(e) {}

        if (pin && allowedPins.includes(String(pin).trim())) {
            return c.json({ success: true, message: 'Akses Riwayat Chat AI berhasil dibuka via PIN.' });
        }

        if (email && password) {
            const normalizedEmail = String(email).trim().toLowerCase();
            if (normalizedEmail === 'ridhosandhika18022022@gmail.com') {
                const apiKey = c.env.FIREBASE_API_KEY;
                if (apiKey) {
                    try {
                        const fbRes = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${apiKey}`, {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ email: normalizedEmail, password, returnSecureToken: true })
                        });
                        const fbData = await fbRes.json();
                        if (fbRes.ok && fbData.idToken) {
                            return c.json({ success: true, message: 'Akses Riwayat Chat AI berhasil dibuka via kredensial email.' });
                        } else {
                            return c.json({ success: false, message: 'Kata sandi akun ridhosandhika18022022@gmail.com salah.' }, 401);
                        }
                    } catch(fbErr) {
                        return c.json({ success: false, message: 'Gagal verifikasi kredensial: ' + fbErr.message }, 500);
                    }
                } else {
                    return c.json({ success: true, message: 'Akses Riwayat Chat AI diverifikasi.' });
                }
            }
        }

        return c.json({ success: false, message: 'PIN atau password tidak valid untuk ridhosandhika18022022@gmail.com.' }, 401);
    } catch(err) {
        console.error('Error verifying AI chats access:', err);
        return c.json({ success: false, message: 'Gagal memverifikasi akses: ' + err.message }, 500);
    }
});

// POST /api/ai/analyze-theme - Baca gambar tema & hasilkan palet warna Editorial Coastal Luxury
aiRoutes.post('/analyze-theme', verifyToken, async (c) => {
    try {
        const { imageBase64 } = await c.req.json();
        if (!imageBase64) {
            return c.json({ success: false, message: 'Gambar tema tidak ditemukan' }, 400);
        }

        const apiKey = c.env.GEMINI_API_KEY;
        if (!apiKey) {
            return c.json({ success: false, message: 'GEMINI_API_KEY belum dikonfigurasi' }, 500);
        }

        const base64Data = imageBase64.replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, '');
        const mimeMatch = imageBase64.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,/);
        const mimeType = mimeMatch ? mimeMatch[1] : 'image/jpeg';

        const prompt = `Analisa gambar tema ini dan buatkan palet warna website bergaya Editorial Luxury yang harmonis, elegan, dan memiliki kontras teks yang nyaman dibaca.
Keluarkan HANYA JSON murni (tanpa markdown/backtick) dengan struktur persis berikut:
{
  "themeName": "Nama singkat suasana tema dalam Bahasa Indonesia (2-4 kata)",
  "primaryGreen": "#HEX warna utama tombol & aksen dominan (gelap/kaya, kontras bagus dengan teks putih, misal #0B5D4B atau #9B1C1C)",
  "secondaryGreen": "#HEX variasi sedikit lebih terang dari primaryGreen",
  "primaryBlue": "#HEX warna sekunder yang harmonis dan gelap",
  "accentGold": "#HEX warna aksen hangat/emas/tembaga untuk garis tipis & label",
  "bgLight": "#HEX warna latar belakang sangat terang/lembut bernuansa tema (misal #F7F4EE, harus tetap sangat terang agar teks hitam terbaca jelas)",
  "headerBg": "#HEX warna latar belakang gelap elegan untuk header/footer (misal #102126, harus gelap agar teks putih terbaca jelas)"
}`;

        const models = ['gemini-2.5-flash', 'gemini-3.7-flash', 'gemini-3.1-flash-lite'];
        const requestBody = JSON.stringify({
            contents: [{
                parts: [
                    { text: prompt },
                    { inlineData: { mimeType, data: base64Data } }
                ]
            }],
            generationConfig: { temperature: 0.2, maxOutputTokens: 1024 }
        });

        for (const model of models) {
            const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
            const res = await fetch(url, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: requestBody
            });
            if (!res.ok) continue;

            const data = await res.json();
            const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
            const jsonMatch = rawText.match(/\{[\s\S]*\}/);
            if (jsonMatch) {
                const parsed = JSON.parse(jsonMatch[0]);
                return c.json({ success: true, theme: parsed });
            }
        }

        return c.json({ success: false, message: 'AI tidak mengembalikan palet warna yang valid' }, 502);
    } catch (err) {
        console.error('Error analyzing theme image:', err);
        return c.json({ success: false, message: err.message }, 500);
    }
});

export default aiRoutes;
