import { Hono } from 'hono';
import { verify } from 'hono/jwt';
import { getDb } from '../config/firebase.js';

const promosRoutes = new Hono();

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

// GET all promos (Admin: all, Public: active only)
promosRoutes.get('/', async (c) => {
    try {
        const isPublic = c.req.query('public') === 'true';
        if (!isPublic) {
            // Check admin token if not public
            const authHeader = c.req.header('authorization');
            if (!authHeader || !authHeader.startsWith('Bearer ')) {
                return c.json({ message: 'Unauthorized: No token provided' }, 401);
            }
            const token = authHeader.split('Bearer ')[1];
            try {
                const secret = c.env.JWT_SECRET || 'rahasia-default-lokal-123';
                const decodedToken = await verify(token, secret, 'HS256');
                c.set('user', decodedToken);
            } catch (err) {
                return c.json({ message: 'Unauthorized: Invalid token' }, 403);
            }
        }

        const db = getDb(c);
        let query = db.collection('promos');
        if (isPublic) {
            query = query.where('isActive', '==', true);
        }
        const snapshot = await query.get();
        let promos = [];
        const now = new Date();
        snapshot.forEach(doc => {
            const data = doc.data();
            if (isPublic && data.validUntil) {
                const validDate = new Date(data.validUntil);
                if (now > validDate) return; // Skip expired in public
            }
            promos.push({ id: doc.id, ...data });
        });
        return c.json(promos);
    } catch (error) {
        return c.json({ error: error.message }, 500);
    }
});

// GET verify promo
promosRoutes.get('/verify/:code', async (c) => {
    try {
        const db = getDb(c);
        const code = c.req.param('code');
        const itemId = c.req.query('itemId');
        
        const snapshot = await db.collection('promos').where('code', '==', code.toUpperCase()).where('isActive', '==', true).get();
        if (snapshot.empty) {
            return c.json({ valid: false, message: 'Kode promo tidak ditemukan atau tidak aktif' }, 404);
        }
        
        let promo = null;
        snapshot.forEach(doc => { promo = { id: doc.id, ...doc.data() }; });
        
        // If promo is specific to an item, verify it
        if (promo.itemId && promo.itemId !== itemId) {
            return c.json({ valid: false, message: 'Kode promo tidak berlaku untuk paket/item ini' }, 400);
        }
        
        // Check usage limit
        if (promo.usageLimit && (promo.usedCount || 0) >= promo.usageLimit) {
            return c.json({ valid: false, message: 'Maaf, kuota kupon promo ini sudah habis digunakan' }, 400);
        }

        // Check date validity
        const now = new Date();
        if (promo.validUntil) {
            const validDate = new Date(promo.validUntil);
            if (now > validDate) {
                return c.json({ valid: false, message: 'Kode promo sudah kedaluwarsa' }, 400);
            }
        }
        
        return c.json({ valid: true, discountType: promo.discountType, discountValue: promo.discountValue, maxDiscount: promo.maxDiscount });
    } catch (error) {
        return c.json({ error: error.message }, 500);
    }
});

// POST create promo
promosRoutes.post('/', verifyToken, async (c) => {
    try {
        const db = getDb(c);
        const body = await c.req.json();
        const { code, discountType, discountValue, maxDiscount, validUntil, isActive, itemId, usageLimit } = body;
        
        const newPromo = {
            code: code.toUpperCase(),
            discountType, 
            discountValue: Number(discountValue),
            maxDiscount: maxDiscount ? Number(maxDiscount) : null,
            validUntil: validUntil || null,
            isActive: isActive !== undefined ? isActive : true,
            itemId: itemId || null,
            usageLimit: usageLimit ? Number(usageLimit) : null,
            usedCount: 0,
            createdAt: new Date().toISOString()
        };
        
        const docRef = await db.collection('promos').add(newPromo);

        // Kirim email notifikasi promo otomatis ke semua user terdaftar (via Resend)
        let emailRecipientsCount = 0;
        const resendApiKey = c.env.RESEND_API_KEY;
        if (resendApiKey && newPromo.isActive) {
            const broadcastTask = (async () => {
                try {
                    const usersSnap = await db.collection('user_accounts').get();
                    const recipientsMap = new Map();
                    usersSnap.forEach((uDoc) => {
                        const u = uDoc.data() || {};
                        const email = (u.email || '').trim().toLowerCase();
                        if (email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && !recipientsMap.has(email)) {
                            recipientsMap.set(email, (u.name || '').trim());
                        }
                    });

                    const recipients = Array.from(recipientsMap.entries());
                    emailRecipientsCount = recipients.length;
                    if (recipients.length === 0) return;

                    const discountLabel = newPromo.discountType === 'percent'
                        ? `Diskon ${newPromo.discountValue}%${newPromo.maxDiscount ? ` (Maks. Rp ${Number(newPromo.maxDiscount).toLocaleString('id-ID')})` : ''}`
                        : `Potongan Harga Rp ${Number(newPromo.discountValue).toLocaleString('id-ID')}`;

                    const validUntilText = newPromo.validUntil
                        ? `Berlaku hingga ${new Date(newPromo.validUntil).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}`
                        : 'Berlaku selama periode promo masih aktif';

                    const quotaText = newPromo.usageLimit
                        ? `Kuota terbatas hanya untuk ${newPromo.usageLimit} pemesan pertama!`
                        : 'Dapat digunakan langsung pada halaman pemesanan.';

                    const buildEmailHtml = (userName) => `
                        <div style="font-family: 'Plus Jakarta Sans', 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #FDFBF7; border: 1px solid #E6E0D4; border-radius: 16px; overflow: hidden; color: #131D24;">
                            <div style="background: linear-gradient(135deg, #0B5D4B 0%, #0F3D5E 100%); padding: 28px 24px; text-align: center; color: #FAF8F4;">
                                <div style="font-size: 11px; font-weight: 700; letter-spacing: 0.16em; text-transform: uppercase; color: #F3D19C; margin-bottom: 6px;">PENAWARAN EKSKLUSIF MEMBER</div>
                                <h1 style="margin: 0; font-size: 22px; font-weight: 700; color: #FFFFFF;">Kode Promo Baru Telah Hadir!</h1>
                            </div>
                            <div style="padding: 26px 24px;">
                                <p style="margin: 0 0 14px; font-size: 15px; line-height: 1.6;">Halo <strong>${userName || 'Sahabat Traveler'}</strong>,</p>
                                <p style="margin: 0 0 20px; font-size: 14px; line-height: 1.7; color: #52606D;">
                                    Lagi merencanakan liburan atau perjalanan bisnis ke Lombok? Nikmati penawaran spesial dari <strong>Travel Lombok Airport</strong> untuk layanan antar-jemput Bandara BIL, sewa mobil/motor, hingga paket wisata privat!
                                </p>
                                <div style="background: #F7F4EE; border: 2px dashed #0B5D4B; border-radius: 14px; padding: 20px; text-align: center; margin: 0 0 20px;">
                                    <div style="font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.1em; color: #0B5D4B; margin-bottom: 6px;">Gunakan Kode Promo</div>
                                    <div style="font-size: 28px; font-weight: 800; letter-spacing: 0.12em; color: #131D24; font-family: monospace; margin-bottom: 8px;">${newPromo.code}</div>
                                    <div style="display: inline-block; background: #0B5D4B; color: #FFFFFF; padding: 6px 14px; border-radius: 999px; font-size: 13px; font-weight: 700;">${discountLabel}</div>
                                    <p style="margin: 12px 0 0; font-size: 12px; color: #52606D; line-height: 1.5;">
                                        ${validUntilText}<br>
                                        <span style="color: #B87333; font-weight: 600;">${quotaText}</span>
                                    </p>
                                </div>
                                <div style="text-align: center; margin: 22px 0 10px;">
                                    <a href="https://travellombokairport.com/#packages" target="_blank" style="display: inline-block; background: #0B5D4B; color: #FFFFFF; text-decoration: none; padding: 13px 26px; border-radius: 10px; font-weight: 700; font-size: 14px;">
                                        Klaim &amp; Pesan Sekarang &rarr;
                                    </a>
                                </div>
                            </div>
                            <div style="background: #F4EFE6; padding: 16px 24px; border-top: 1px solid #E6E0D4; text-align: center; font-size: 12px; color: #64748B; line-height: 1.6;">
                                Butuh bantuan atau konsultasi rute? Hubungi CS kami via WhatsApp <a href="https://wa.me/6289676963255" style="color: #0B5D4B; font-weight: 700; text-decoration: none;">+62 896-7696-3255</a>.<br>
                                &copy; ${new Date().getFullYear()} Travel Lombok Airport &bull; <a href="https://travellombokairport.com" style="color: #64748B;">travellombokairport.com</a>
                            </div>
                        </div>
                    `;

                    // Kirim per batch maksimal 100 email sesuai limit Resend Batch API
                    for (let i = 0; i < recipients.length; i += 100) {
                        const batch = recipients.slice(i, i + 100).map(([email, name]) => ({
                            from: 'Travel Lombok Airport <noreply@travellombokairport.com>',
                            to: email,
                            subject: `Promo Spesial ${newPromo.code}: ${discountLabel} di Travel Lombok Airport!`,
                            html: buildEmailHtml(name)
                        }));
                        await fetch('https://api.resend.com/emails/batch', {
                            method: 'POST',
                            headers: {
                                'Authorization': `Bearer ${resendApiKey}`,
                                'Content-Type': 'application/json'
                            },
                            body: JSON.stringify(batch)
                        });
                    }
                    console.log(`Promo broadcast ${newPromo.code} sent to ${recipients.length} users.`);
                } catch (err) {
                    console.error('Gagal broadcast email promo:', err);
                }
            })();

            if (c.executionCtx && typeof c.executionCtx.waitUntil === 'function') {
                c.executionCtx.waitUntil(broadcastTask);
            } else {
                await broadcastTask;
            }
        }

        return c.json({ id: docRef.id, ...newPromo, emailBroadcastScheduled: Boolean(resendApiKey && newPromo.isActive), emailRecipientsCount }, 201);
    } catch (error) {
        return c.json({ error: error.message }, 500);
    }
});

// PUT update promo
promosRoutes.put('/:id', verifyToken, async (c) => {
    try {
        const db = getDb(c);
        const id = c.req.param('id');
        const body = await c.req.json();
        
        const updateData = { ...body, updatedAt: new Date().toISOString() };
        if (updateData.code) updateData.code = updateData.code.toUpperCase();
        
        await db.collection('promos').doc(id).set(updateData, { merge: true });
        return c.json({ message: 'Promo updated successfully' });
    } catch (error) {
        return c.json({ error: error.message }, 500);
    }
});

// DELETE promo
promosRoutes.delete('/:id', verifyToken, async (c) => {
    try {
        const db = getDb(c);
        const id = c.req.param('id');
        await db.collection('promos').doc(id).delete();
        return c.json({ message: 'Promo deleted successfully' });
    } catch (error) {
        return c.json({ error: error.message }, 500);
    }
});

export default promosRoutes;
