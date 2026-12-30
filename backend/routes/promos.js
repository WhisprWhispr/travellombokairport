const express = require('express');
const router = express.Router();
const { db, admin } = require('../config/firebase');

// Middleware for admin auth
const verifyAdminToken = async (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ message: 'Unauthorized' });
    }
    const token = authHeader.split('Bearer ')[1];
    try {
        if (!admin.auth) return next();
        const decodedToken = await admin.auth.verifyIdToken(token);
        req.user = decodedToken;
        next();
    } catch (error) {
        return res.status(403).json({ message: 'Unauthorized' });
    }
};

// GET /api/promos - Admin get all, Public get active only
router.get('/', async (req, res) => {
    try {
        const isPublic = req.query.public === 'true';
        if (!isPublic) {
            const authHeader = req.headers.authorization;
            if (!authHeader || !authHeader.startsWith('Bearer ')) {
                return res.status(401).json({ message: 'Unauthorized' });
            }
            const token = authHeader.split('Bearer ')[1];
            try {
                if (admin.auth) {
                    const decodedToken = await admin.auth.verifyIdToken(token);
                    req.user = decodedToken;
                }
            } catch (error) {
                return res.status(403).json({ message: 'Unauthorized' });
            }
        }

        let query = db.collection('promos');
        if (isPublic) {
            query = query.where('isActive', '==', true);
        } else {
            query = query.orderBy('createdAt', 'desc');
        }

        const snapshot = await query.get();
        let promos = [];
        const now = new Date();
        snapshot.forEach(doc => {
            const data = doc.data();
            if (isPublic && data.validUntil) {
                const validDate = new Date(data.validUntil);
                if (now > validDate) return;
            }
            promos.push({ id: doc.id, ...data });
        });
        res.json(promos);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// GET /api/promos/verify/:code - Public verify a promo code
router.get('/verify/:code', async (req, res) => {
    try {
        const { code } = req.params;
        const { itemId } = req.query; // get itemId from query
        const snapshot = await db.collection('promos').where('code', '==', code.toUpperCase()).where('isActive', '==', true).get();
        if (snapshot.empty) {
            return res.status(404).json({ valid: false, message: 'Kode promo tidak ditemukan atau tidak aktif' });
        }
        
        let promo = null;
        snapshot.forEach(doc => { promo = { id: doc.id, ...doc.data() }; });
        
        // If promo is specific to an item, verify it
        if (promo.itemId && promo.itemId !== itemId) {
            return res.status(400).json({ valid: false, message: 'Kode promo tidak berlaku untuk paket/item ini' });
        }
        
        // Check usage limit
        if (promo.usageLimit && (promo.usedCount || 0) >= promo.usageLimit) {
            return res.status(400).json({ valid: false, message: 'Maaf, kuota kupon promo ini sudah habis digunakan' });
        }

        // Check date validity
        const now = new Date();
        if (promo.validUntil) {
            const validDate = new Date(promo.validUntil);
            if (now > validDate) {
                return res.status(400).json({ valid: false, message: 'Kode promo sudah kedaluwarsa' });
            }
        }
        
        res.json({ valid: true, discountType: promo.discountType, discountValue: promo.discountValue, maxDiscount: promo.maxDiscount });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// POST /api/promos - Admin create promo
router.post('/', verifyAdminToken, async (req, res) => {
    try {
        const { code, discountType, discountValue, maxDiscount, validUntil, isActive, itemId, usageLimit } = req.body;
        const newPromo = {
            code: code.toUpperCase(),
            discountType, // 'percent' or 'nominal'
            discountValue: Number(discountValue),
            maxDiscount: maxDiscount ? Number(maxDiscount) : null,
            validUntil: validUntil || null,
            isActive: isActive !== undefined ? isActive : true,
            itemId: itemId || null, // null means applies to all
            usageLimit: usageLimit ? Number(usageLimit) : null,
            usedCount: 0,
            createdAt: new Date().toISOString()
        };
        const docRef = await db.collection('promos').add(newPromo);

        // Kirim email notifikasi promo otomatis ke semua user terdaftar (via Resend)
        const resendApiKey = process.env.RESEND_API_KEY;
        if (resendApiKey && newPromo.isActive) {
            (async () => {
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
                } catch (err) {
                    console.error('Gagal broadcast email promo:', err);
                }
            })();
        }

        res.status(201).json({ id: docRef.id, ...newPromo });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// PUT /api/promos/:id - Admin update promo
router.put('/:id', verifyAdminToken, async (req, res) => {
    try {
        const { id } = req.params;
        const updateData = { ...req.body, updatedAt: new Date().toISOString() };
        if (updateData.code) updateData.code = updateData.code.toUpperCase();
        
        await db.collection('promos').doc(id).set(updateData, { merge: true });
        res.json({ message: 'Promo updated successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// DELETE /api/promos/:id - Admin delete promo
router.delete('/:id', verifyAdminToken, async (req, res) => {
    try {
        await db.collection('promos').doc(req.params.id).delete();
        res.json({ message: 'Promo deleted successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
