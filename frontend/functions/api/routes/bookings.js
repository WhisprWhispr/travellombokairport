import { Hono } from 'hono';
import { verify } from 'hono/jwt';
import { getDb } from '../config/firebase.js';

const bookingsRoutes = new Hono();

const autoExpire = (db, col, id, data) => {
    if (data.status === 'PENDING') {
        let isExpired = false;

        const expString = data.expiredAtISO || data.expiredAt;
        if (expString) {
            // Gunakan waktu kadaluarsa asli dari payment provider (atau yang sudah dipaksa 1 jam)
            const expTime = new Date(expString).getTime();
            if (!isNaN(expTime)) {
                if (Date.now() > expTime) isExpired = true;
            } else {
                // Fallback jika expiredAt berupa string bahasa Indonesia (NaN)
                const created = data.createdAt ? new Date(data.createdAt).getTime() : 0;
                if (created > 0) {
                    const method = (data.paymentMethod || '').toLowerCase();
                    const elapsed = Date.now() - created;
                    if (method === 'va' && elapsed > 24 * 60 * 60 * 1000) isExpired = true;
                    if (method !== 'va' && elapsed > 60 * 60 * 1000) isExpired = true;
                }
            }
        } else {
            // Fallback jika expiredAt tidak ada sama sekali
            const created = data.createdAt ? new Date(data.createdAt).getTime() : 0;
            if (created > 0) {
                const method = (data.paymentMethod || '').toLowerCase();
                const elapsed = Date.now() - created;
                if (method === 'va') {
                    if (elapsed > 24 * 60 * 60 * 1000) isExpired = true;
                } else {
                    if (elapsed > 60 * 60 * 1000) isExpired = true;
                }
            }
        }

        if (isExpired) {
            data.status = 'KADALUARSA';
            db.collection(col).doc(id).update({ status: 'KADALUARSA' }).catch(()=>{});
        }
    }
    return data;
};

const buildInvoicePriceRows = (data, isPaid = false) => {
    const rawPrice = Number(data.price || 0);
    const fullPrice = Number(data.fullPrice || 0);
    const isDp = Boolean(data.isDp);
    const promoDiscount = Number(data.promoDiscount || 0);
    const promoCode = data.promoCode || '';
    const deposit = Number(data.deposit || 0);

    // Hitung harga dasar layanan
    let baseServicePrice = 0;
    if (fullPrice > 0) {
        baseServicePrice = fullPrice + promoDiscount;
    } else if (rawPrice > 0) {
        baseServicePrice = Math.max(0, rawPrice - 6500 - deposit);
    }

    // Nominal DP
    let dpNominal = 0;
    if (isDp) {
        if (data.dpAmount && Number(data.dpAmount) > 0) {
            dpNominal = Number(data.dpAmount);
        } else {
            dpNominal = Math.max(0, rawPrice - 6500 - deposit);
        }
    }

    const effectiveTotal = fullPrice > 0 ? fullPrice : (baseServicePrice - promoDiscount);
    const remainingBalance = (isDp && effectiveTotal > dpNominal) ? (effectiveTotal - dpNominal) : 0;

    let html = '';

    // 1. Harga Layanan / Sewa
    if (baseServicePrice > 0) {
        html += `
        <tr style="border-top: 1px dashed #e2e8f0; border-bottom: 1px solid #f1f5f9;">
            <td style="padding: 10px 0; color: #64748b;">Harga Layanan / Sewa</td>
            <td style="padding: 10px 0; font-weight: bold; color: #1e293b;">Rp ${Number(baseServicePrice).toLocaleString('id-ID')}</td>
        </tr>`;
    }

    // 2. Diskon Promo (jika ada)
    if (promoDiscount > 0) {
        html += `
        <tr style="border-bottom: 1px solid #f1f5f9;">
            <td style="padding: 10px 0; color: #16a34a;">Diskon Promo ${promoCode ? `(${promoCode})` : ''}</td>
            <td style="padding: 10px 0; font-weight: bold; color: #16a34a;">-Rp ${Number(promoDiscount).toLocaleString('id-ID')}</td>
        </tr>`;
    }

    // 3. Uang Muka (DP) jika opsi DP aktif
    if (isDp && dpNominal > 0) {
        html += `
        <tr style="border-bottom: 1px solid #f1f5f9;">
            <td style="padding: 10px 0; color: #64748b;">Uang Muka (DP)</td>
            <td style="padding: 10px 0; font-weight: bold; color: #1e293b;">Rp ${Number(dpNominal).toLocaleString('id-ID')}</td>
        </tr>`;
    }

    // 4. Jaminan Deposit jika ada
    if (deposit > 0) {
        html += `
        <tr style="border-bottom: 1px solid #f1f5f9;">
            <td style="padding: 10px 0; color: #64748b;">
                Jaminan Deposit
                <div style="font-size: 11px; color: #94a3b8; font-weight: normal;">(100% Refundable saat pengembalian unit)</div>
            </td>
            <td style="padding: 10px 0; font-weight: bold; color: #1e293b;">Rp ${Number(deposit).toLocaleString('id-ID')}</td>
        </tr>`;
    }

    // 5. Biaya Layanan
    html += `
    <tr style="border-bottom: 1px solid #f1f5f9;">
        <td style="padding: 10px 0; color: #64748b;">Biaya Layanan</td>
        <td style="padding: 10px 0; font-weight: bold; color: #1e293b;">Rp 6.500</td>
    </tr>`;

    // 6. Total Tagihan / Total Dibayar
    const totalLabel = isPaid 
        ? (isDp ? 'Total Dibayar (DP)' : 'Total Dibayar (LUNAS)')
        : (isDp ? 'Total Tagihan DP (Bayar Sekarang)' : 'Total Tagihan');
    const totalColor = isPaid ? '#16a34a' : '#2563eb';

    html += `
    <tr style="border-bottom: 1px solid #e2e8f0; background-color: #f8fafc;">
        <td style="padding: 12px 10px; color: #1e293b; font-weight: bold; border-radius: 6px 0 0 6px;">${totalLabel}</td>
        <td style="padding: 12px 10px; font-weight: bold; color: ${totalColor}; font-size: 16px; border-radius: 0 6px 6px 0;">Rp ${Number(rawPrice).toLocaleString('id-ID')}</td>
    </tr>`;

    // 7. Sisa Pelunasan di Lokasi jika DP
    if (isDp && remainingBalance > 0) {
        html += `
        <tr style="background-color: #fffbeb; border-top: 1px dashed #f59e0b; border-bottom: 1px solid #fde68a;">
            <td style="padding: 10px 8px; color: #92400e; font-weight: 600;">
                Sisa Pelunasan di Lokasi
                <div style="font-size: 11px; color: #b45309; font-weight: normal;">(Dibayarkan saat serah terima / penjemputan)</div>
            </td>
            <td style="padding: 10px 8px; font-weight: bold; color: #b45309; font-size: 15px;">Rp ${Number(remainingBalance).toLocaleString('id-ID')}</td>
        </tr>`;
    }

    return html;
};


// Middleware for auth
const verifyToken = async (c, next) => {
    const authHeader = c.req.header('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return c.json({ message: 'Unauthorized: No token provided' }, 401);
    }
    
    const token = authHeader.split('Bearer ')[1];
    try {
        const secret = c.env.JWT_SECRET || 'rahasia-default-lokal-123';
        const decodedToken = await verify(token, secret, 'HS256');
        c.set('user', decodedToken);
        await next();
    } catch (error) {
        return c.json({ message: 'Unauthorized: Invalid token' }, 403);
    }
};

// GET all bookings (public/admin)
bookingsRoutes.get('/', async (c) => {
    try {
        const db = getDb(c);
        const itemId = c.req.query('itemId');
        const isPublic = c.req.query('public');
        
        let query = db.collection('bookings');
        
        if (itemId) {
            query = query.where('itemId', '==', itemId);
        }
        
        const snapshot = await query.get();
        let bookings = [];
        snapshot.forEach(doc => {
            let data = doc.data();
            data = autoExpire(db, 'bookings', doc.id, data);
            
            if (isPublic === 'true') {
                bookings.push({
                    id: doc.id,
                    itemId: data.itemId || '',
                    itemName: data.itemName || '',
                    startDate: data.startDate || '',
                    endDate: data.endDate || '',
                    travelDate: data.travelDate || '',
                    status: data.status
                });
            } else {
                bookings.push({ id: doc.id, ...data });
            }
        });
        
        return c.json(bookings);
    } catch (error) {
        return c.json({ error: error.message }, 500);
    }
});

// POST new booking
bookingsRoutes.post('/', async (c) => {
    try {
        const db = getDb(c);
        const body = await c.req.json();

        // Verifikasi Cloudflare Turnstile jika token disertakan
        if (body.turnstileToken) {
            const tsSecret = c.env.TURNSTILE_SECRET_KEY || '0x4AAAAAAEY5_u00djGsY0BHHKjNF38ZDs0';
            try {
                const tsResponse = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                    body: `secret=${tsSecret}&response=${body.turnstileToken}`
                });
                const tsData = await tsResponse.json();
                if (!tsData.success) {
                    return c.json({ error: 'Verifikasi keamanan (Cloudflare Turnstile) tidak valid atau kadaluarsa.' }, 400);
                }
            } catch (tsErr) {
                console.warn('Turnstile verification error:', tsErr);
            }
        }

        const isAlreadyPaid = ['PAID', 'COMPLETED', 'confirmed'].includes(body.status);
        const newBooking = {
            ...body,
            promoQuotaDeducted: isAlreadyPaid && !!body.promoCode,
            createdAt: new Date().toISOString()
        };
        const docRef = await db.collection('bookings').add(newBooking);
        const transactionId = body.transactionId || docRef.id;

        // Jika booking langsung dibuat dengan status PAID/Lunas (misal input manual admin), langsung tambahkan ke saldo admin
        if (isAlreadyPaid) {
            await updateBalanceOnStatusChange(db, newBooking, 'PENDING', body.status);
        }

        // Kurangi kuota promo HANYA jika status booking langsung PAID saat dibuat (misal manual admin)
        if (body.promoCode && isAlreadyPaid) {
            try {
                const promoSnap = await db.collection('promos').where('code', '==', body.promoCode.toUpperCase()).get();
                if (!promoSnap.empty) {
                    promoSnap.forEach(async (pDoc) => {
                        const pData = pDoc.data();
                        const newUsed = (pData.usedCount || 0) + 1;
                        const updatePayload = { usedCount: newUsed };
                        if (pData.usageLimit && newUsed >= pData.usageLimit) {
                            updatePayload.isActive = false;
                        }
                        await db.collection('promos').doc(pDoc.id).set(updatePayload, { merge: true });
                    });
                }
            } catch (pErr) {
                console.warn('Gagal menambah usedCount promo:', pErr);
            }
        }

        // --- Kirim Email Invoice Otomatis via Resend ---
        if (body.customerEmail) {
            const resendApiKey = c.env.RESEND_API_KEY;
            
            if (resendApiKey) {
                const emailHtml = `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 10px rgba(0,0,0,0.05);">
                    <div style="background: #ffffff; padding: 22px 25px 16px; text-align: center;">
                        <a href="https://travellombokairport.com" target="_blank" style="text-decoration: none;">
                            <img src="https://travellombokairport.com/logo-email.png" alt="Travel Lombok Airport" width="200" style="display: block; margin: 0 auto; width: 200px; max-width: 70%; height: auto; border: 0;">
                        </a>
                    </div>
                    <div style="background-color: #2563eb; background: linear-gradient(135deg, #16a34a, #2563eb); padding: 22px 25px; text-align: center; color: white;">
                        <h2 style="margin: 0; font-size: 22px; letter-spacing: 0.5px;">E-Ticket & Invoice Perjalanan</h2>
                        <p style="margin: 5px 0 0; opacity: 0.9; font-size: 14px;">Travel Lombok Airport</p>
                    </div>
                    <div style="padding: 30px;">
                        <p>Halo <strong>${body.customerName || 'Pelanggan'}</strong>,</p>
                        <p>Terima kasih telah memesan layanan di Travel Lombok Airport. Berikut adalah rincian pesanan Anda:</p>
                        
                        <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 15px; margin: 20px 0;">
                            <table style="width: 100%; border-collapse: collapse;">
                                <tr style="border-bottom: 1px solid #f1f5f9;">
                                    <td style="padding: 10px 0; color: #64748b; width: 40%;">ID Booking</td>
                                    <td style="padding: 10px 0; font-weight: bold;">${transactionId}</td>
                                </tr>
                                <tr style="border-bottom: 1px solid #f1f5f9;">
                                    <td style="padding: 10px 0; color: #64748b;">Layanan</td>
                                    <td style="padding: 10px 0; font-weight: bold;">${body.itemName || '-'}</td>
                                </tr>
                                ${body.details && body.details.vehicle ? `
                                <tr style="border-bottom: 1px solid #f1f5f9;">
                                    <td style="padding: 10px 0; color: #64748b;">Mobil/Kendaraan</td>
                                    <td style="padding: 10px 0; font-weight: bold;">${body.details.vehicle}</td>
                                </tr>` : ''}
                                <tr>
                                    <td style="padding: 10px 0; color: #64748b;">Tanggal</td>
                                    <td style="padding: 10px 0; font-weight: bold;">${body.startDate || '-'} ${body.endDate ? 's.d ' + body.endDate : ''}</td>
                                </tr>
                                ${buildInvoicePriceRows(body, false)}
                                <tr style="border-top: 1px solid #e2e8f0;">
                                    <td style="padding: 12px 0 0; color: #64748b;">Status Pembayaran</td>
                                    <td style="padding: 12px 0 0; font-weight: bold; color: #f59e0b;">Menunggu Pembayaran (Pending)</td>
                                </tr>
                            </table>
                        </div>

                        <div style="background: #eff6ff; border-left: 4px solid #3b82f6; padding: 15px; margin-bottom: 20px;">
                            <h4 style="margin: 0 0 10px; color: #1e3a8a;">Instruksi Pembayaran</h4>
                            <p style="margin: 0; font-size: 14px; color: #334155; line-height: 1.5;">
                                Silakan selesaikan pembayaran pesanan Anda menggunakan <strong>QRIS</strong> atau <strong>Virtual Account</strong> yang tertera di layar pemesanan Anda sebelumnya.<br><br>
                                Jika halaman pembayaran tertutup, Anda dapat melihat dan melanjutkan pembayaran melalui menu <a href="https://travellombokairport.com/riwayat.html" target="_blank" style="color: #2563eb; font-weight: bold; text-decoration: underline;">Riwayat Pesanan</a> di website kami.
                            </p>
                        </div>
                        
                        <p style="font-size: 14px; color: #64748b;">Jika Anda memiliki pertanyaan atau butuh bantuan, silakan hubungi kami via WhatsApp di +62 896-7696-3255.</p>
                        <p style="font-size: 14px; color: #64748b; margin-top: 30px;">Hormat kami,<br><strong>Tim Travel Lombok Airport</strong></p>
                    </div>
                    <div style="background: #f8fafc; border-top: 1px solid #e2e8f0; padding: 20px 30px; text-align: center;">
                        <p style="margin: 0 0 10px; font-size: 12px; color: #b91c1c; font-weight: bold; letter-spacing: 0.5px;">EMAIL OTOMATIS &mdash; MOHON TIDAK MEMBALAS</p>
                        <p style="margin: 0 0 10px; font-size: 12px; color: #64748b; line-height: 1.6;">Email ini dibuat dan dikirim secara otomatis oleh sistem Travel Lombok Airport. Alamat email ini tidak dipantau, sehingga setiap balasan yang dikirim ke alamat ini <strong>tidak akan diterima maupun diproses</strong>.</p>
                        <p style="margin: 0 0 10px; font-size: 12px; color: #64748b; line-height: 1.6;">Untuk pertanyaan, perubahan jadwal, atau bantuan, silakan hubungi Customer Service resmi kami melalui WhatsApp <a href="https://wa.me/6289676963255" target="_blank" style="color: #16a34a; font-weight: bold; text-decoration: none;">+62 896-7696-3255</a>.</p>
                        <p style="margin: 0; font-size: 12px; color: #64748b; line-height: 1.6;">Demi keamanan Anda, kami <strong>tidak pernah</strong> meminta kata sandi, kode OTP, maupun transfer ke rekening selain rekening resmi Travel Lombok Airport.</p>
                        <p style="margin: 15px 0 0; font-size: 11px; color: #94a3b8;">&copy; ${new Date().getFullYear()} Travel Lombok Airport &bull; <a href="https://travellombokairport.com" target="_blank" style="color: #94a3b8; text-decoration: underline;">travellombokairport.com</a></p>
                    </div>
                </div>
            `;

            try {
                // Dalam tahap testing tanpa domain verified di Resend, email pengirim HARUS onboarding@resend.dev
                await fetch('https://api.resend.com/emails', {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${resendApiKey}`,
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        from: 'Travel Lombok Airport <noreply@travellombokairport.com>',
                        to: body.customerEmail,
                        subject: `Invoice & E-Ticket: ${body.itemName || 'Layanan Travel'}`,
                        html: emailHtml
                    })
                });
                console.log(`Email invoice sent successfully to ${body.customerEmail}`);
            } catch (emailErr) {
                console.error("Gagal mengirim email via Resend:", emailErr);
            }
            } // end if (resendApiKey)
        }
        // --- Akhir Kirim Email ---

        return c.json({ id: docRef.id, ...newBooking }, 201);
    } catch (error) {
        return c.json({ error: error.message }, 500);
    }
});

// DELETE booking
bookingsRoutes.delete('/:id', verifyToken, async (c) => {
    try {
        const db = getDb(c);
        const id = c.req.param('id');
        
        // Hapus dari semua kemungkinan collection untuk memastikan data benar-benar bersih
        await db.collection('bookings').doc(id).delete().catch(e => console.log(e));
        await db.collection('orders').doc(id).delete().catch(e => console.log(e));
        await db.collection('orderan').doc(id).delete().catch(e => console.log(e));
        
        return c.json({ message: 'Booking deleted successfully from all collections' });
    } catch (error) {
        return c.json({ error: error.message }, 500);
    }
});

// GET riwayat transaksi milik user (butuh JWT)
bookingsRoutes.get('/my-history', verifyToken, async (c) => {
    try {
        const db = getDb(c);
        const user = c.get('user');
        const userEmail = user.email;

        if (!userEmail) {
            return c.json({ error: 'Email tidak ditemukan di token.' }, 400);
        }

        // Ambil bookings (BKG- / rental & transfer)
        const bkgSnap = await db.collection('bookings')
            .where('customerEmail', '==', userEmail)
            .get();

        // Ambil orders (ORD- / paket tour via QRIS)
        const ordSnap = await db.collection('orders')
            .where('customerEmail', '==', userEmail)
            .get();

        const bookings = [];
        bkgSnap.forEach(doc => {
            let d = doc.data();
            d = autoExpire(db, 'bookings', doc.id, d);
            
            bookings.push({
                id: doc.id,
                type: 'booking',
                transactionId: d.transactionId || doc.id,
                itemName: d.itemName || d.serviceName || '-',
                customerName: d.customerName || '-',
                customerEmail: d.customerEmail || d.email || '-',
                phone: d.phone || d.wa || '-',
                startDate: d.startDate || null,
                endDate: d.endDate || null,
                status: d.status || 'PENDING',
                itemPrice: d.itemPrice || d.price || 0,
                createdAt: d.createdAt || null,
                paymentMethod: d.paymentMethod || null,
                rawQrisString: d.rawQrisString || null,
                vaBank: d.vaBank || null,
                vaNumber: d.vaNumber || null,
                expiredAt: d.expiredAt || null,
                details: d.details || null,
                duration: d.duration || null,
                category: d.category || null,
            });
        });

        const orders = [];
        ordSnap.forEach(doc => {
            let d = doc.data();
            d = autoExpire(db, 'orders', doc.id, d);
            
            orders.push({
                id: doc.id,
                type: 'order',
                transactionId: d.transactionId || doc.id,
                itemName: d.itemName || d.packageName || '-',
                customerName: d.customerName || '-',
                customerEmail: d.customerEmail || d.email || '-',
                phone: d.phone || d.wa || '-',
                startDate: d.travelDate || d.startDate || null,
                endDate: d.endDate || null,
                status: d.status || 'PENDING',
                itemPrice: d.totalPrice || d.price || 0,
                createdAt: d.createdAt || null,
                paymentMethod: d.paymentMethod || null,
                rawQrisString: d.rawQrisString || null,
                vaBank: d.vaBank || null,
                vaNumber: d.vaNumber || null,
                expiredAt: d.expiredAt || null,
                details: d.details || null,
                duration: d.duration || null,
                category: d.category || null,
            });
        });

        // Gabung & sort by createdAt terbaru
        const all = [...bookings, ...orders].sort((a, b) => {
            const da = a.createdAt ? new Date(a.createdAt) : new Date(0);
            const db2 = b.createdAt ? new Date(b.createdAt) : new Date(0);
            return db2 - da;
        });

        return c.json(all);
    } catch (error) {
        return c.json({ error: error.message }, 500);
    }
});

// GET specific booking/order for check status (public)
// BKG- → hanya cari di collection 'bookings'
// ORD- → hanya cari di collection 'orders'
bookingsRoutes.get('/check/:transactionId', async (c) => {
    try {
        const db = getDb(c);
        const transactionId = c.req.param('transactionId').trim();
        const txUpper = transactionId.toUpperCase();

        // Deteksi tipe berdasarkan prefix ID
        const isBKG = txUpper.startsWith('BKG-');
        const isORD = txUpper.startsWith('ORD-');

        if (!isBKG && !isORD) {
            return c.json({ message: 'Format ID tidak valid. Gunakan BKG-... untuk Booking atau ORD-... untuk Order.' }, 400);
        }

        // 1. Cari exact match terlebih dahulu
        let snap = await db.collection('bookings').where('transactionId', '==', transactionId).get();
        let collectionType = 'bookings';
        
        // 2. Jika tidak ditemukan di 'bookings', coba cari di 'orders' atau 'orderan'
        if (snap.empty) {
            snap = await db.collection('orders').where('transactionId', '==', transactionId).get();
            collectionType = 'orders';
            
            if (snap.empty) {
                snap = await db.collection('orderan').where('transactionId', '==', transactionId).get();
                collectionType = 'orderan';
            }
        }

        // 3. Fallback: Pencarian case-insensitive (misal user mengetik huruf kapital semua)
        if (snap.empty) {
            const collections = ['bookings', 'orders', 'orderan'];
            for (const col of collections) {
                try {
                    const allDocsSnap = await db.collection(col).get();
                    if (allDocsSnap && allDocsSnap.docs && allDocsSnap.docs.length > 0) {
                        const matchedDoc = allDocsSnap.docs.find(d => {
                            const dData = typeof d.data === 'function' ? d.data() : d;
                            const tid = (dData.transactionId || d.id || '').trim().toUpperCase();
                            return tid === txUpper;
                        });
                        if (matchedDoc) {
                            snap = { empty: false, docs: [matchedDoc] };
                            collectionType = col;
                            break;
                        }
                    }
                } catch (e) {
                    console.warn(`Case-insensitive search error on ${col}:`, e);
                }
            }
        }

        if (snap.empty) {
            return c.json({ message: 'Transaksi tidak ditemukan. Pastikan ID (BKG-... atau ORD-...) yang Anda masukkan benar.' }, 404);
        }

        let data = snap.docs[0].data();
        data = autoExpire(db, collectionType, snap.docs[0].id, data);
        
        return c.json({
            transactionId: data.transactionId || transactionId,
            itemName: data.itemName || data.packageName || data.serviceName || '-',
            customerName: data.customerName || '-',
            customerEmail: data.customerEmail || data.email || '-',
            phone: data.phone || data.wa || '-',
            startDate: data.startDate || data.travelDate || null,
            endDate: data.endDate || null,
            status: data.status || 'PENDING',
            itemPrice: data.price || data.totalPrice || data.itemPrice || 0,
            isDp: data.isDp || false,
            fullPrice: data.fullPrice || data.price || data.totalPrice || 0,
            createdAt: data.createdAt || null,
            type: isORD ? 'order' : 'booking',
            details: data.details || null,
            paymentMethod: data.paymentMethod || null,
            vaNumber: data.vaNumber || data.va_number || null
        });
    } catch (error) {
        return c.json({ error: error.message }, 500);
    }
});

// Helper: update persistent balance when booking status changes
async function updateBalanceOnStatusChange(db, bookingData, oldStatus, newStatus) {
    try {
        const paidStatuses = ['PAID', 'COMPLETED', 'confirmed'];
        const wasRevenue = paidStatuses.includes(oldStatus);
        const isRevenue = paidStatuses.includes(newStatus);
        if (wasRevenue === isRevenue) return; // no change needed

        const amount = Number(bookingData.price) || Number(bookingData.totalPrice) || Number(bookingData.itemPrice) || 0;
        if (amount === 0) return;

        const delta = isRevenue ? amount : -amount;
        const isDp = bookingData.isDp === true || bookingData.isDp === 'true';

        const balanceRef = db.collection('settings').doc('balance');
        await db.runTransaction(async (t) => {
            const doc = await t.get(balanceRef);
            const currentTotal = doc.exists ? (doc.data().totalRevenue || 0) : 0;
            const currentDp = doc.exists ? (doc.data().totalDpRevenue || 0) : 0;
            
            if (isDp) {
                t.set(balanceRef, { totalDpRevenue: currentDp + delta }, { merge: true });
            } else {
                t.set(balanceRef, { totalRevenue: currentTotal + delta }, { merge: true });
            }
        });
    } catch (e) {
        console.error('Balance update error:', e);
    }
}

// Helper: update promo usage quota HANYA ketika status pembayaran berubah jadi LUNAS (PAID)
async function updatePromoUsageOnStatusChange(db, docId, bookingData, oldStatus, newStatus) {
    if (!bookingData || !bookingData.promoCode) return;
    try {
        const paidStatuses = ['PAID', 'confirmed', 'COMPLETED'];
        const wasPaid = paidStatuses.includes(oldStatus);
        const isPaid = paidStatuses.includes(newStatus);
        if (wasPaid === isPaid) return;

        const promoCode = bookingData.promoCode.toUpperCase();
        const promoSnap = await db.collection('promos').where('code', '==', promoCode).get();
        if (promoSnap.empty) return;

        for (const pDoc of promoSnap.docs) {
            const data = pDoc.data();
            let newUsed = data.usedCount || 0;

            if (isPaid && !wasPaid && !bookingData.promoQuotaDeducted) {
                // PEMBAYARAN BERHASIL: Potong kuota promo (usedCount bertambah 1)
                newUsed += 1;
                const updatePayload = { usedCount: newUsed };
                if (data.usageLimit && newUsed >= data.usageLimit) {
                    updatePayload.isActive = false;
                }
                await db.collection('promos').doc(pDoc.id).set(updatePayload, { merge: true });
                if (docId) {
                    await db.collection('bookings').doc(docId).set({ promoQuotaDeducted: true }, { merge: true });
                }
                console.log(`[PROMO] Kuota kupon ${promoCode} berkurang (terpakai: ${newUsed}/${data.usageLimit || '∞'}) karena status pembayaran ${newStatus}.`);
            } else if (!isPaid && wasPaid && bookingData.promoQuotaDeducted) {
                // PEMBAYARAN BATAL / REFUND / PENDING KEMBALI: Kembalikan kuota promo
                newUsed = Math.max(0, newUsed - 1);
                const updatePayload = { usedCount: newUsed };
                if (data.usageLimit && newUsed < data.usageLimit && data.isActive === false) {
                    updatePayload.isActive = true;
                }
                await db.collection('promos').doc(pDoc.id).set(updatePayload, { merge: true });
                if (docId) {
                    await db.collection('bookings').doc(docId).set({ promoQuotaDeducted: false }, { merge: true });
                }
                console.log(`[PROMO] Kuota kupon ${promoCode} dikembalikan (terpakai: ${newUsed}/${data.usageLimit || '∞'}) karena status berubah ke ${newStatus}.`);
            }
        }
    } catch (e) {
        console.warn('Gagal update kuota promo saat perubahan status booking:', e);
    }
}

// PUT update booking status by transactionId (for QRIS payment callback - no auth required)
bookingsRoutes.put('/by-txid/:transactionId/status', async (c) => {
    try {
        const db = getDb(c);
        const transactionId = c.req.param('transactionId');
        const { status } = await c.req.json();
        
        if (!status) {
            return c.json({ message: 'Status is required' }, 400);
        }
        
        const snapshot = await db.collection('bookings').where('transactionId', '==', transactionId).get();
        if (snapshot.empty) {
            return c.json({ message: 'Booking not found' }, 404);
        }
        
        const docId = snapshot.docs[0].id;
        const oldData = snapshot.docs[0].data();
        const oldStatus = oldData.status || 'PENDING';
        await db.collection('bookings').doc(docId).update({ status });
        
        // Update persistent balance & kuota promo hanya jika pembayaran berhasil
        await updateBalanceOnStatusChange(db, oldData, oldStatus, status);
        await updatePromoUsageOnStatusChange(db, docId, oldData, oldStatus, status);
        await db.collection('bookings').doc(docId).update({ status });
        
        // --- Kirim Email jika status berubah jadi PAID / LUNAS ---
        if ((status === 'PAID' || status === 'confirmed') && oldData.status !== 'PAID' && oldData.status !== 'confirmed') {
            const resendApiKey = c.env.RESEND_API_KEY;
            if (resendApiKey) {
                const adminEmails = ['lombokindah829@gmail.com', 'ridhosandhika18022022@gmail.com'];
                const hasCustomerEmail = Boolean(oldData.customerEmail && String(oldData.customerEmail).trim());
                const emailHtml = `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 10px rgba(0,0,0,0.05);">
                    <div style="background: #ffffff; padding: 22px 25px 16px; text-align: center;">
                        <a href="https://travellombokairport.com" target="_blank" style="text-decoration: none;">
                            <img src="https://travellombokairport.com/logo-email.png" alt="Travel Lombok Airport" width="200" style="display: block; margin: 0 auto; width: 200px; max-width: 70%; height: auto; border: 0;">
                        </a>
                    </div>
                    <div style="background-color: #2563eb; background: linear-gradient(135deg, #16a34a, #2563eb); padding: 22px 25px; text-align: center; color: white;">
                        <h2 style="margin: 0; font-size: 22px; letter-spacing: 0.5px;">PEMBAYARAN BERHASIL</h2>
                        <p style="margin: 5px 0 0; opacity: 0.9; font-size: 14px;">E-Ticket & Invoice Perjalanan (LUNAS)</p>
                    </div>
                    <div style="padding: 30px;">
                        <p>Halo <strong>${oldData.customerName || 'Pelanggan'}</strong>,</p>
                        <p>Terima kasih! Pembayaran Anda telah kami terima. Berikut adalah rincian pesanan Anda:</p>
                        
                        <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 15px; margin: 20px 0;">
                            <table style="width: 100%; border-collapse: collapse;">
                                <tr style="border-bottom: 1px solid #f1f5f9;">
                                    <td style="padding: 10px 0; color: #64748b; width: 40%;">ID Booking</td>
                                    <td style="padding: 10px 0; font-weight: bold;">${transactionId}</td>
                                </tr>
                                <tr style="border-bottom: 1px solid #f1f5f9;">
                                    <td style="padding: 10px 0; color: #64748b;">Layanan</td>
                                    <td style="padding: 10px 0; font-weight: bold;">${oldData.itemName || '-'}</td>
                                </tr>
                                ${oldData.details && oldData.details.vehicle ? `
                                <tr style="border-bottom: 1px solid #f1f5f9;">
                                    <td style="padding: 10px 0; color: #64748b;">Mobil/Kendaraan</td>
                                    <td style="padding: 10px 0; font-weight: bold;">${oldData.details.vehicle}</td>
                                </tr>` : ''}
                                <tr>
                                    <td style="padding: 10px 0; color: #64748b;">Tanggal</td>
                                    <td style="padding: 10px 0; font-weight: bold;">${oldData.startDate || '-'} ${oldData.endDate ? 's.d ' + oldData.endDate : ''}</td>
                                </tr>
                                ${buildInvoicePriceRows(oldData, true)}
                                <tr style="border-top: 1px solid #e2e8f0;">
                                    <td style="padding: 12px 0 0; color: #64748b;">Status Pembayaran</td>
                                    <td style="padding: 12px 0 0; font-weight: bold; color: #16a34a;">Pembayaran Berhasil (LUNAS)</td>
                                </tr>
                            </table>
                        </div>
                        
                        <p style="font-size: 14px; color: #64748b;">Tim kami akan segera menghubungi Anda melalui WhatsApp untuk kordinasi lebih lanjut terkait penjemputan/pengantaran. Jika Anda memiliki pertanyaan atau butuh bantuan, silakan hubungi kami via WhatsApp di +62 896-7696-3255.</p>
                        <p style="font-size: 14px; color: #64748b; margin-top: 30px;">Hormat kami,<br><strong>Tim Travel Lombok Airport</strong></p>
                    </div>
                    <div style="background: #f8fafc; border-top: 1px solid #e2e8f0; padding: 20px 30px; text-align: center;">
                        <p style="margin: 0 0 10px; font-size: 12px; color: #b91c1c; font-weight: bold; letter-spacing: 0.5px;">EMAIL OTOMATIS &mdash; MOHON TIDAK MEMBALAS</p>
                        <p style="margin: 0 0 10px; font-size: 12px; color: #64748b; line-height: 1.6;">Email ini dibuat dan dikirim secara otomatis oleh sistem Travel Lombok Airport. Alamat email ini tidak dipantau, sehingga setiap balasan yang dikirim ke alamat ini <strong>tidak akan diterima maupun diproses</strong>.</p>
                        <p style="margin: 0 0 10px; font-size: 12px; color: #64748b; line-height: 1.6;">Untuk pertanyaan, perubahan jadwal, atau bantuan, silakan hubungi Customer Service resmi kami melalui WhatsApp <a href="https://wa.me/6289676963255" target="_blank" style="color: #16a34a; font-weight: bold; text-decoration: none;">+62 896-7696-3255</a>.</p>
                        <p style="margin: 0; font-size: 12px; color: #64748b; line-height: 1.6;">Demi keamanan Anda, kami <strong>tidak pernah</strong> meminta kata sandi, kode OTP, maupun transfer ke rekening selain rekening resmi Travel Lombok Airport.</p>
                        <p style="margin: 15px 0 0; font-size: 11px; color: #94a3b8;">&copy; ${new Date().getFullYear()} Travel Lombok Airport &bull; <a href="https://travellombokairport.com" target="_blank" style="color: #94a3b8; text-decoration: underline;">travellombokairport.com</a></p>
                    </div>
                </div>
                `;

                try {
                    await fetch('https://api.resend.com/emails', {
                        method: 'POST',
                        headers: {
                            'Authorization': `Bearer ${resendApiKey}`,
                            'Content-Type': 'application/json'
                        },
                        body: JSON.stringify({
                            from: 'Travel Lombok Airport <noreply@travellombokairport.com>',
                            to: hasCustomerEmail ? oldData.customerEmail : adminEmails,
                            ...(hasCustomerEmail ? { bcc: adminEmails } : {}),
                            subject: `[LUNAS] E-Ticket: ${oldData.itemName || 'Layanan Travel'}`,
                            html: emailHtml
                        })
                    });
                    console.log(`Email LUNAS sent successfully to ${oldData.customerEmail} and BCC to admins`);
                } catch (emailErr) {
                    console.error("Gagal mengirim email LUNAS via Resend:", emailErr);
                }
            }
        }
        
        return c.json({ message: 'Booking status updated successfully', transactionId, status });
    } catch (error) {
        return c.json({ error: error.message }, 500);
    }
});

// PUT update booking payment info by transactionId
bookingsRoutes.put('/by-txid/:transactionId/payment-info', async (c) => {
    try {
        const db = getDb(c);
        const transactionId = c.req.param('transactionId');
        const body = await c.req.json();
        
        let snapshot = await db.collection('bookings').where('transactionId', '==', transactionId).get();
        let collectionName = 'bookings';
        
        if (snapshot.empty) {
            snapshot = await db.collection('orders').where('transactionId', '==', transactionId).get();
            collectionName = 'orders';
        }
        
        if (snapshot.empty) {
            snapshot = await db.collection('orderan').where('transactionId', '==', transactionId).get();
            collectionName = 'orderan';
        }
        
        if (snapshot.empty) {
            return c.json({ success: false, error: 'Booking/Order not found' }, 404);
        }
        
        const docId = snapshot.docs[0].id;
        
        const updateData = {};
        if (body.paymentMethod) updateData.paymentMethod = body.paymentMethod;
        if (body.qrCodeSvg) updateData.qrCodeSvg = body.qrCodeSvg;
        if (body.paymentUrl) updateData.paymentUrl = body.paymentUrl;
        if (body.expiredAt) updateData.expiredAt = body.expiredAt;
        if (body.rawQrisString) updateData.rawQrisString = body.rawQrisString;
        if (body.vaBank) updateData.vaBank = body.vaBank;
        if (body.vaNumber) updateData.vaNumber = body.vaNumber;

        await db.collection(collectionName).doc(docId).update(updateData);
        
        return c.json({ success: true, message: 'Payment info updated successfully', transactionId });
    } catch (error) {
        console.error('Error updating payment info:', error);
        return c.json({ success: false, error: error.message }, 500);
    }
});

// PUT update booking status
bookingsRoutes.put('/:id/status', verifyToken, async (c) => {
    try {
        const db = getDb(c);
        const id = c.req.param('id');
        const { status } = await c.req.json();
        
        if (!status) {
            return c.json({ message: 'Status is required' }, 400);
        }
        
        const oldDoc = await db.collection('bookings').doc(id).get();
        const oldStatus = oldDoc.exists ? (oldDoc.data().status || 'PENDING') : 'PENDING';
        const bookingData = oldDoc.exists ? oldDoc.data() : {};

        await db.collection('bookings').doc(id).update({ status });
        
        // Update persistent balance & kuota promo
        await updateBalanceOnStatusChange(db, bookingData, oldStatus, status);
        await updatePromoUsageOnStatusChange(db, id, bookingData, oldStatus, status);

        return c.json({ message: 'Booking status updated successfully', status });
    } catch (error) {
        return c.json({ error: error.message }, 500);
    }
});

// PUT assign driver to booking
bookingsRoutes.put('/:id/driver', verifyToken, async (c) => {
    try {
        const db = getDb(c);
        const id = c.req.param('id');
        const { driverId, driverName } = await c.req.json();
        
        await db.collection('bookings').doc(id).update({ 
            driverId: driverId || null,
            driverName: driverName || ''
        });
        return c.json({ message: 'Driver assigned successfully', driverId });
    } catch (error) {
        return c.json({ error: error.message }, 500);
    }
});

// PUT driver complete trip (Driver Only)
bookingsRoutes.put('/:id/complete', async (c) => {
    try {
        const db = getDb(c);
        const id = c.req.param('id');
        const driverId = c.req.header('x-driver-id');
        
        if (!driverId) {
            return c.json({ message: 'Unauthorized driver' }, 401);
        }
        
        const doc = await db.collection('bookings').doc(id).get();
        if (!doc.exists || doc.data().driverId !== driverId) {
            return c.json({ message: 'Forbidden: Not your booking' }, 403);
        }
        
        await db.collection('bookings').doc(id).update({ status: 'COMPLETED' });
        return c.json({ message: 'Trip completed successfully' });
    } catch (error) {
        return c.json({ error: error.message }, 500);
    }
});

// GET cron job for sending H-3 and H-1 email reminders via Resend (Public/Protected by Secret/Scheduled)
bookingsRoutes.get('/cron/reminders', async (c) => {
    try {
        const db = getDb(c);
        const adminEmails = ['lombokindah829@gmail.com', 'ridhosandhika18022022@gmail.com'];

        // Cek API Key Resend
        const resendApiKey = c.env.RESEND_API_KEY;
        if (!resendApiKey) {
            return c.json({ error: 'RESEND_API_KEY is missing' }, 500);
        }

        // Hitung tanggal lokal Lombok (WITA / UTC+8) untuk H-3 dan H-1
        const formatWitaDate = (offsetDays) => {
            const d = new Date(Date.now() + 8 * 3600 * 1000 + offsetDays * 86400 * 1000);
            const yyyy = d.getUTCFullYear();
            const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
            const dd = String(d.getUTCDate()).padStart(2, '0');
            return `${yyyy}-${mm}-${dd}`;
        };

        const reminderWindows = [
            { daysBefore: 3, targetDate: formatWitaDate(3), sentFlag: 'reminderH3Sent', label: 'H-3', headline: 'Pengingat Perjalanan 3 Hari Lagi', leadTimeText: '<strong>3 HARI LAGI</strong>' },
            { daysBefore: 1, targetDate: formatWitaDate(1), sentFlag: 'reminderSent', label: 'H-1', headline: 'Pengingat Perjalanan Besok', leadTimeText: '<strong>BESOK</strong>' }
        ];

        const results = { sent: 0, failed: 0, h3Sent: 0, h1Sent: 0, errors: [] };

        for (const win of reminderWindows) {
            const [bkgPaid, bkgConfirmed, ordPaid1, ordPaid2, ordConf1, ordConf2] = await Promise.all([
                db.collection('bookings').where('status', '==', 'PAID').where('startDate', '==', win.targetDate).get(),
                db.collection('bookings').where('status', '==', 'confirmed').where('startDate', '==', win.targetDate).get(),
                db.collection('orders').where('status', '==', 'PAID').where('travelDate', '==', win.targetDate).get(),
                db.collection('orders').where('status', '==', 'PAID').where('startDate', '==', win.targetDate).get(),
                db.collection('orders').where('status', '==', 'confirmed').where('travelDate', '==', win.targetDate).get(),
                db.collection('orders').where('status', '==', 'confirmed').where('startDate', '==', win.targetDate).get()
            ]);

            const targets = [];
            const seenIds = new Set();
            const addDocs = (snap, collection) => {
                snap.forEach(doc => {
                    if (seenIds.has(doc.id)) return;
                    const data = doc.data();
                    if (!data[win.sentFlag]) {
                        seenIds.add(doc.id);
                        targets.push({ id: doc.id, collection, ...data });
                    }
                });
            };

            addDocs(bkgPaid, 'bookings');
            addDocs(bkgConfirmed, 'bookings');
            addDocs(ordPaid1, 'orders');
            addDocs(ordPaid2, 'orders');
            addDocs(ordConf1, 'orders');
            addDocs(ordConf2, 'orders');

            for (const t of targets) {
                const hasCustomerEmail = Boolean(t.customerEmail && String(t.customerEmail).trim());
                const emailHtml = `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 10px rgba(0,0,0,0.05);">
                    <div style="background: #ffffff; padding: 22px 25px 16px; text-align: center;">
                        <a href="https://travellombokairport.com" target="_blank" style="text-decoration: none;">
                            <img src="https://travellombokairport.com/logo-email.png" alt="Travel Lombok Airport" width="200" style="display: block; margin: 0 auto; width: 200px; max-width: 70%; height: auto; border: 0;">
                        </a>
                    </div>
                    <div style="background-color: #ea580c; background: linear-gradient(135deg, #f59e0b, #ea580c); padding: 22px 25px; text-align: center; color: white;">
                        <h2 style="margin: 0; font-size: 22px; letter-spacing: 0.5px;">${win.headline}</h2>
                        <p style="margin: 5px 0 0; opacity: 0.9; font-size: 14px;">${win.label} &bull; Travel Lombok Airport</p>
                    </div>
                    <div style="padding: 30px;">
                        <p>Halo <strong>${t.customerName || 'Pelanggan'}</strong>,</p>
                        <p>Kami ingin mengingatkan bahwa jadwal perjalanan Anda bersama Travel Lombok Airport akan berlangsung ${win.leadTimeText} (<strong>${win.targetDate}</strong>).</p>
                        
                        <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 15px; margin: 20px 0;">
                            <table style="width: 100%; border-collapse: collapse;">
                                <tr style="border-bottom: 1px solid #f1f5f9;">
                                    <td style="padding: 10px 0; color: #64748b; width: 40%;">ID Booking</td>
                                    <td style="padding: 10px 0; font-weight: bold;">${t.transactionId || t.id}</td>
                                </tr>
                                <tr style="border-bottom: 1px solid #f1f5f9;">
                                    <td style="padding: 10px 0; color: #64748b;">Nama Pelanggan</td>
                                    <td style="padding: 10px 0; font-weight: bold;">${t.customerName || '-'} (${t.customerPhone || '-'})</td>
                                </tr>
                                <tr style="border-bottom: 1px solid #f1f5f9;">
                                    <td style="padding: 10px 0; color: #64748b;">Layanan</td>
                                    <td style="padding: 10px 0; font-weight: bold;">${t.itemName || t.packageName || t.serviceName || '-'}</td>
                                </tr>
                                ${t.details && t.details.vehicle ? `
                                <tr style="border-bottom: 1px solid #f1f5f9;">
                                    <td style="padding: 10px 0; color: #64748b;">Mobil/Kendaraan</td>
                                    <td style="padding: 10px 0; font-weight: bold;">${t.details.vehicle}</td>
                                </tr>` : ''}
                                <tr>
                                    <td style="padding: 10px 0; color: #64748b;">Tanggal Keberangkatan</td>
                                    <td style="padding: 10px 0; font-weight: bold;">${win.targetDate}</td>
                                </tr>
                            </table>
                        </div>
                        
                        <p style="font-size: 14px; color: #334155;">Pastikan Anda sudah menyiapkan segala keperluan perjalanan. Tim kami atau driver akan menghubungi Anda melalui WhatsApp untuk koordinasi titik jemput dan waktu penjemputan.</p>
                        
                        <p style="font-size: 14px; color: #64748b; margin-top: 20px;">Jika ada perubahan atau pertanyaan mendesak, silakan hubungi kami via WhatsApp di +62 896-7696-3255.</p>
                        <p style="font-size: 14px; color: #64748b; margin-top: 30px;">Salam hangat,<br><strong>Tim Travel Lombok Airport</strong></p>
                    </div>
                    <div style="background: #f8fafc; border-top: 1px solid #e2e8f0; padding: 20px 30px; text-align: center;">
                        <p style="margin: 0 0 10px; font-size: 12px; color: #b91c1c; font-weight: bold; letter-spacing: 0.5px;">EMAIL OTOMATIS &mdash; MOHON TIDAK MEMBALAS</p>
                        <p style="margin: 0 0 10px; font-size: 12px; color: #64748b; line-height: 1.6;">Email ini dibuat dan dikirim secara otomatis oleh sistem Travel Lombok Airport.</p>
                        <p style="margin: 15px 0 0; font-size: 11px; color: #94a3b8;">&copy; ${new Date().getFullYear()} Travel Lombok Airport &bull; <a href="https://travellombokairport.com" target="_blank" style="color: #94a3b8; text-decoration: underline;">travellombokairport.com</a></p>
                    </div>
                </div>
                `;

                try {
                    const res = await fetch('https://api.resend.com/emails', {
                        method: 'POST',
                        headers: {
                            'Authorization': `Bearer ${resendApiKey}`,
                            'Content-Type': 'application/json'
                        },
                        body: JSON.stringify({
                            from: 'Travel Lombok Airport <noreply@travellombokairport.com>',
                            to: hasCustomerEmail ? t.customerEmail : adminEmails,
                            ...(hasCustomerEmail ? { bcc: adminEmails } : {}),
                            subject: `[PENGINGAT ${win.label}] Keberangkatan ${win.targetDate}: ${t.itemName || t.packageName || 'Layanan Travel'}`,
                            html: emailHtml
                        })
                    });

                    if (res.ok) {
                        results.sent++;
                        if (win.daysBefore === 3) results.h3Sent++;
                        else results.h1Sent++;
                        await db.collection(t.collection).doc(t.id).update({ [win.sentFlag]: true });
                    } else {
                        const text = await res.text();
                        results.failed++;
                        results.errors.push({ id: t.id, label: win.label, error: text });
                    }
                } catch (err) {
                    results.failed++;
                    results.errors.push({ id: t.id, label: win.label, error: err.message });
                }
            }
        }

        return c.json({ message: 'Proses pengingat H-3 & H-1 selesai dieksekusi', results, h3Date: reminderWindows[0].targetDate, h1Date: reminderWindows[1].targetDate });
    } catch (error) {
        return c.json({ error: error.message }, 500);
    }
});

// GET cron job for sending H+1 Thank-You & Review Request emails via Resend
bookingsRoutes.get('/cron/thank-you-reviews', async (c) => {
    try {
        const db = getDb(c);
        const resendApiKey = c.env.RESEND_API_KEY;
        if (!resendApiKey) {
            return c.json({ error: 'RESEND_API_KEY is missing' }, 500);
        }

        // Hitung tanggal kemarin (H+1 setelah trip selesai) dalam zona WITA (UTC+8)
        const nowWita = new Date(Date.now() + 8 * 60 * 60 * 1000);
        nowWita.setUTCDate(nowWita.getUTCDate() - 1);
        const targetYesterday = nowWita.toISOString().split('T')[0];

        const eligibleStatuses = new Set(['COMPLETED', 'SELESAI', 'PAID']);
        const targets = [];

        const collectFromCol = async (colName) => {
            const snap = await db.collection(colName).get();
            snap.forEach(doc => {
                const d = doc.data();
                const statusUpper = String(d.status || '').toUpperCase();
                if (!eligibleStatuses.has(statusUpper)) return;
                if (!d.customerEmail || d.reviewEmailSent) return;

                const tripEnd = d.endDate || d.travelDate || d.startDate || '';
                if (tripEnd === targetYesterday) {
                    if (!targets.find(t => t.id === doc.id)) {
                        targets.push({ id: doc.id, collection: colName, ...d });
                    }
                }
            });
        };

        await collectFromCol('bookings');
        await collectFromCol('orders');

        const results = { sent: 0, failed: 0, errors: [] };

        for (const t of targets) {
            const itemTitle = t.itemName || t.packageName || t.serviceName || 'Layanan Perjalanan Lombok';
            const customerName = t.customerName || 'Pelanggan Setia';
            const websiteReviewUrl = 'https://travellombokairport.com/#reviews';
            const gmapsReviewUrl = 'https://maps.app.goo.gl/8M5r53HeFcBwMmVL6?g_st=iwb';

            const emailHtml = `
            <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #E6E0D4; border-radius: 14px; overflow: hidden; background: #FFFFFF;">
                <div style="background: #FFFFFF; padding: 24px 25px 16px; text-align: center; border-bottom: 1px solid #F7F4EE;">
                    <a href="https://travellombokairport.com" target="_blank" style="text-decoration: none;">
                        <img src="https://travellombokairport.com/logo-email.png" alt="Travel Lombok Airport" width="190" style="display: block; margin: 0 auto; max-width: 70%; height: auto; border: 0;">
                    </a>
                </div>
                <div style="background: #102126; padding: 28px 25px; text-align: center; color: #FAF8F4; border-bottom: 2px solid #B87333;">
                    <p style="margin: 0 0 6px; font-size: 11px; letter-spacing: 2px; text-transform: uppercase; color: #E7C18E; font-weight: bold;">TERIMA KASIH TELAH MEMILIH KAMI</p>
                    <h2 style="margin: 0; font-size: 22px; color: #FFFFFF;">Semoga Perjalanan Anda Berkesan</h2>
                </div>
                <div style="padding: 30px; color: #131D24; line-height: 1.7;">
                    <p style="margin-top: 0;">Halo <strong>${customerName}</strong>,</p>
                    <p>Terima kasih telah mempercayakan perjalanan Anda di Pulau Lombok (<strong>${itemTitle}</strong>) bersama <strong>Travel Lombok Airport</strong>.</p>
                    <p>Kami sangat berharap layanan armada dan tim kami memberikan pengalaman yang aman, nyaman, dan menyenangkan. Jika Anda berkenan meluangkan waktu 1 menit, ulasan Anda sangat berarti bagi kami dan wisatawan lainnya:</p>
                    
                    <div style="text-align: center; margin: 26px 0;">
                        <a href="${websiteReviewUrl}" target="_blank" style="display: inline-block; background: #0B5D4B; color: #FFFFFF; text-decoration: none; padding: 13px 24px; border-radius: 8px; font-weight: bold; font-size: 14px; margin: 5px;">
                            Tulis Ulasan di Website
                        </a>
                        <a href="${gmapsReviewUrl}" target="_blank" style="display: inline-block; background: #FDFBF7; color: #131D24; border: 1px solid #B87333; text-decoration: none; padding: 12px 22px; border-radius: 8px; font-weight: bold; font-size: 14px; margin: 5px;">
                            Beri Rating di Google Maps
                        </a>
                    </div>

                    <p style="font-size: 14px; color: #52606D;">Sampai jumpa kembali di liburan Anda berikutnya di Pulau Lombok!</p>
                    <p style="font-size: 14px; color: #131D24; margin-bottom: 0;">Salam hangat,<br><strong>Tim Travel Lombok Airport</strong></p>
                </div>
                <div style="background: #F7F4EE; border-top: 1px solid #E6E0D4; padding: 18px 25px; text-align: center; font-size: 12px; color: #52606D;">
                    <p style="margin: 0 0 6px;">Butuh bantuan atau pemesanan berikutnya? WhatsApp: <a href="https://wa.me/6289676963255" style="color: #0B5D4B; font-weight: bold; text-decoration: none;">+62 896-7696-3255</a></p>
                    <p style="margin: 0; font-size: 11px; color: #8C857B;">&copy; ${new Date().getFullYear()} Travel Lombok Airport &bull; travellombokairport.com</p>
                </div>
            </div>
            `;

            try {
                const res = await fetch('https://api.resend.com/emails', {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${resendApiKey}`,
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        from: 'Travel Lombok Airport <noreply@travellombokairport.com>',
                        to: t.customerEmail,
                        subject: `Terima Kasih ${customerName} — Bagaimana Perjalanan Anda di Lombok?`,
                        html: emailHtml
                    })
                });

                if (res.ok) {
                    results.sent++;
                    await db.collection(t.collection).doc(t.id).update({
                        reviewEmailSent: true,
                        reviewEmailSentAt: new Date().toISOString()
                    });
                } else {
                    const text = await res.text();
                    results.failed++;
                    results.errors.push({ id: t.id, error: text });
                }
            } catch (err) {
                results.failed++;
                results.errors.push({ id: t.id, error: err.message });
            }
        }

        return c.json({
            message: 'Proses email ucapan terima kasih & permintaan ulasan H+1 selesai',
            targetYesterday,
            matched: targets.length,
            results
        });
    } catch (error) {
        return c.json({ error: error.message }, 500);
    }
});

export default bookingsRoutes;
