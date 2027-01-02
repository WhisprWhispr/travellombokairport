const express = require('express');
const router = express.Router();
const { db, admin } = require('../config/firebase');

// Middleware for auth
const verifyToken = async (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ message: 'Unauthorized: No token provided' });
    }
    
    const token = authHeader.split('Bearer ')[1];
    try {
        if (!admin.auth) {
            // Fallback for Local DB mode where admin auth isn't initialized
            return next();
        }
        const decodedToken = await admin.auth.verifyIdToken(token);
        req.user = decodedToken;
        next();
    } catch (error) {
        console.error('Token verification error:', error);
        return res.status(403).json({ message: 'Unauthorized: Invalid token' });
    }
};

// Utility function to map collections
const getCollectionData = async (collectionName) => {
    const snapshot = await db.collection(collectionName).orderBy('createdAt', 'desc').get();
    let data = [];
    snapshot.forEach(doc => {
        data.push({ id: doc.id, ...doc.data() });
    });
    return data;
};

// GET all items (public)
router.get('/items', async (req, res) => {
    try {
        const { category } = req.query;
        let query = db.collection('items').orderBy('createdAt', 'desc');
        
        if (category) {
            query = db.collection('items').where('category', '==', category);
        }
        
        const snapshot = await query.get();
        let items = [];
        snapshot.forEach(doc => {
            items.push({ id: doc.id, ...doc.data() });
        });
        
        res.json(items);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// GET balance (stored persistent, not recalculated from bookings)
router.get('/balance', verifyToken, async (req, res) => {
    try {
        const doc = await db.collection('settings').doc('balance').get();
        const totalRevenue = doc.exists ? (doc.data().totalRevenue || 0) : 0;
        res.json({ totalRevenue });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// PUT balance - manually set totalRevenue (Main Admin only, for correction)
router.put('/balance', verifyToken, async (req, res) => {
    try {
        const isMainAdmin = req.user && req.user.email === 'ridhosandhika18022022@gmail.com';
        if (!isMainAdmin) return res.status(403).json({ error: 'Hanya Admin Pusat yang bisa mengubah balance' });
        const { totalRevenue } = req.body;
        await db.collection('settings').doc('balance').set({ totalRevenue: Number(totalRevenue) || 0 }, { merge: true });
        res.json({ success: true, totalRevenue });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// GET settings
router.get('/settings', async (req, res) => {
    try {
        const doc = await db.collection('settings').doc('global').get();
        if (!doc.exists) {
            return res.json({ droneAvailable: 'available' });
        }
        res.json(doc.data());
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// PUT settings
router.put('/settings', verifyToken, async (req, res) => {
    try {
        const updatedSettings = req.body;
        
        // Jika ada attempt mengubah maintenanceMode
        if (updatedSettings.maintenanceMode !== undefined) {
            const isMainAdmin = req.user && req.user.email === 'ridhosandhika18022022@gmail.com';
            if (!isMainAdmin) {
                // Jangan izinkan mengubah maintenanceMode, hapus dari payload
                delete updatedSettings.maintenanceMode;
            }
        }

        await db.collection('settings').doc('global').set(updatedSettings, { merge: true });
        res.json(updatedSettings);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// POST upload file (multer + Cloudinary)
const multer = require('multer');
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 50 * 1024 * 1024 } });
const axios = require('axios');
const crypto = require('crypto');

router.post('/upload', upload.single('file'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'No file uploaded' });
        }
        const cloudName = 'mvhjuh83';
        const apiKey = '636819913243949';
        const apiSecret = 'Klov4BCszxgMpPmr_PUD9GFvgJw';
        const timestamp = Math.round(Date.now() / 1000);
        const strToSign = `timestamp=${timestamp}${apiSecret}`;
        const signature = crypto.createHash('sha1').update(strToSign).digest('hex');

        let resourceType = 'auto';
        if (req.file.mimetype && req.file.mimetype.startsWith('video/')) resourceType = 'video';
        else if (req.file.mimetype && req.file.mimetype.startsWith('image/')) resourceType = 'image';

        const base64Data = `data:${req.file.mimetype};base64,${req.file.buffer.toString('base64')}`;
        const cloudinaryRes = await axios.post(
            `https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/upload`,
            {
                file: base64Data,
                api_key: apiKey,
                timestamp: timestamp,
                signature: signature
            }
        );

        res.json({
            success: true,
            url: cloudinaryRes.data.secure_url,
            public_id: cloudinaryRes.data.public_id
        });
    } catch (error) {
        console.error('Upload error in backend:', error?.response?.data || error.message);
        res.status(500).json({ error: 'Failed to upload to Cloudinary', details: error.message });
    }
});

// GET single item (public)
router.get('/items/:id', async (req, res) => {
    try {
        const doc = await db.collection('items').doc(req.params.id).get();
        if (!doc.exists) {
            return res.status(404).json({ message: 'Item not found' });
        }
        res.json({ id: doc.id, ...doc.data() });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// POST new item (protected)
router.post('/items', verifyToken, async (req, res) => {
    try {
        const newItem = {
            ...req.body,
            createdAt: new Date().toISOString()
        };
        const docRef = await db.collection('items').add(newItem);
        res.status(201).json({ id: docRef.id, ...newItem });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// PUT update item (protected)
router.put('/items/:id', verifyToken, async (req, res) => {
    try {
        const { id } = req.params;
        const updatedItem = req.body;
        await db.collection('items').doc(id).update(updatedItem);
        res.json({ id, ...updatedItem });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// DELETE item (protected)
router.delete('/items/:id', verifyToken, async (req, res) => {
    try {
        const { id } = req.params;
        await db.collection('items').doc(id).delete();
        res.json({ message: 'Item deleted successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// GET stats (public)
router.get('/stats', async (req, res) => {
    try {
        const doc = await db.collection('settings').doc('stats').get();
        if (!doc.exists) {
            return res.json({ customers: '500+', fleet: '20+', trips: '100+', support: '24/7' });
        }
        res.json(doc.data());
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// GET rates (public)
let cachedRates = null;
let lastRatesFetch = 0;
router.get('/rates', async (req, res) => {
    try {
        const now = Date.now();
        // Cache for 12 hours
        if (cachedRates && now - lastRatesFetch < 12 * 60 * 60 * 1000) {
            return res.json(cachedRates);
        }

        // Fetch from free API
        const response = await fetch('https://open.er-api.com/v6/latest/IDR');
        if (!response.ok) throw new Error('Failed to fetch rates');
        
        const data = await response.json();
        if (data.rates) {
            cachedRates = data.rates;
            lastRatesFetch = now;
            res.json(cachedRates);
        } else {
            throw new Error('Invalid rates data');
        }
    } catch (error) {
        console.error('Rates fetch error:', error);
        res.status(500).json({ error: 'Gagal mengambil kurs mata uang' });
    }
});

// POST stats (protected)
router.post('/stats', verifyToken, async (req, res) => {
    try {
        const stats = req.body;
        await db.collection('settings').doc('stats').set(stats);
        res.json({ message: 'Stats updated', stats });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// GET gallery items (public)
router.get('/gallery', async (req, res) => {
    try {
        const snapshot = await db.collection('gallery').get();
        let gallery = [];
        snapshot.forEach(doc => {
            gallery.push({ id: doc.id, ...doc.data() });
        });
        gallery.sort((a, b) => {
            const hasA = a.sortOrder !== undefined && a.sortOrder !== null && a.sortOrder !== '';
            const hasB = b.sortOrder !== undefined && b.sortOrder !== null && b.sortOrder !== '';
            const orderA = hasA ? Number(a.sortOrder) : Number.MAX_SAFE_INTEGER;
            const orderB = hasB ? Number(b.sortOrder) : Number.MAX_SAFE_INTEGER;
            if (orderA !== orderB) return orderA - orderB;
            return new Date(a.createdAt || 0) - new Date(b.createdAt || 0);
        });
        res.json(gallery);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// POST gallery item (protected)
router.post('/gallery', verifyToken, async (req, res) => {
    try {
        const galleryData = req.body;
        const parsedOrder = (galleryData.sortOrder !== undefined && galleryData.sortOrder !== null && galleryData.sortOrder !== '')
            ? Number(galleryData.sortOrder)
            : null;
        const payload = {
            ...galleryData,
            sortOrder: Number.isFinite(parsedOrder) ? parsedOrder : null,
            createdAt: admin.firestore.FieldValue.serverTimestamp()
        };
        const newDoc = await db.collection('gallery').add(payload);
        res.status(201).json({ id: newDoc.id, ...payload });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// PUT update gallery item (protected)
router.put('/gallery/:id', verifyToken, async (req, res) => {
    try {
        const { id } = req.params;
        const galleryData = req.body || {};
        const updateData = {
            ...(galleryData.imageUrl !== undefined ? { imageUrl: galleryData.imageUrl } : {}),
            ...(galleryData.title !== undefined ? { title: galleryData.title } : {}),
            ...(galleryData.description !== undefined ? { description: galleryData.description } : {}),
            ...(galleryData.date !== undefined ? { date: galleryData.date } : {}),
            ...(galleryData.sortOrder !== undefined ? {
                sortOrder: (galleryData.sortOrder !== null && galleryData.sortOrder !== '' && Number.isFinite(Number(galleryData.sortOrder)))
                    ? Number(galleryData.sortOrder)
                    : null
            } : {}),
            updatedAt: new Date().toISOString()
        };
        await db.collection('gallery').doc(id).set(updateData, { merge: true });
        res.json({ id, ...updateData });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// DELETE gallery item (protected)
router.delete('/gallery/:id', verifyToken, async (req, res) => {
    try {
        await db.collection('gallery').doc(req.params.id).delete();
        res.json({ message: 'Gallery item deleted' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// GET all withdrawals (protected)
router.get('/withdrawals', verifyToken, async (req, res) => {
    try {
        const isMainAdmin = req.user && req.user.email === 'ridhosandhika18022022@gmail.com';
        
        let query = db.collection('withdrawals').orderBy('createdAt', 'desc');
        
        // If not main admin, only show their own withdrawals
        if (!isMainAdmin) {
            query = query.where('adminEmail', '==', req.user.email);
        }
        
        const snapshot = await query.get();
        let withdrawals = [];
        snapshot.forEach(doc => {
            withdrawals.push({ id: doc.id, ...doc.data() });
        });
        res.json(withdrawals);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// POST a new withdrawal (protected)
router.post('/withdrawals', verifyToken, async (req, res) => {
    try {
        const withdrawalData = req.body;
        // Basic validation
        if (withdrawalData.amount < 100000) {
            return res.status(400).json({ error: 'Minimal penarikan adalah Rp 100.000' });
        }
        
        const newDoc = await db.collection('withdrawals').add({
            ...withdrawalData,
            status: 'PENDING',
            adminEmail: req.user.email,
            createdAt: admin.firestore.FieldValue.serverTimestamp()
        });
        res.status(201).json({ id: newDoc.id, ...withdrawalData, status: 'PENDING', adminEmail: req.user.email });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// PUT update withdrawal status (Main Admin Only)
router.put('/withdrawals/:id/status', verifyToken, async (req, res) => {
    try {
        const isMainAdmin = req.user && req.user.email === 'ridhosandhika18022022@gmail.com';
        if (!isMainAdmin) {
            return res.status(403).json({ error: 'Hanya Admin Pusat yang dapat mengubah status penarikan' });
        }
        
        const { id } = req.params;
        const { status } = req.body; // 'COMPLETED' or 'REJECTED'
        
        if (!['COMPLETED', 'REJECTED'].includes(status)) {
            return res.status(400).json({ error: 'Status tidak valid' });
        }
        
        await db.collection('withdrawals').doc(id).update({
            status,
            updatedAt: admin.firestore.FieldValue.serverTimestamp()
        });
        
        res.json({ success: true, message: 'Status berhasil diubah' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// GET all reviews
router.get('/reviews', async (req, res) => {
    try {
        const { itemId } = req.query;
        let query = db.collection('reviews');
        if (itemId) {
            query = query.where('itemId', '==', itemId);
        }
        const snapshot = await query.get();
        let reviews = [];
        snapshot.forEach(doc => {
            reviews.push({ id: doc.id, ...doc.data() });
        });
        
        // Sort in memory by createdAt descending
        reviews.sort((a, b) => {
            const dateA = a.createdAt ? new Date(a.createdAt) : new Date(0);
            const dateB = b.createdAt ? new Date(b.createdAt) : new Date(0);
            return dateB - dateA;
        });
        
        res.json(reviews);
    } catch (error) {
        console.error("GET /reviews error:", error);
        res.status(500).json({ error: error.message });
    }
});

// POST a new review (public)
router.post('/reviews', async (req, res) => {
    try {
        const { name, rating, comment, itemId, photoUrl, userId } = req.body;
        if (!rating) {
            return res.status(400).json({ error: 'Rating is required' });
        }
        
        const numRating = Math.max(1, Math.min(5, Number(rating) || 5));
        const cleanName = (name && name.trim()) ? name.trim() : 'Pelanggan Terverifikasi';

        // Check if review already exists for this itemId and user/name to prevent duplicate spam
        if (itemId) {
            const querySnapshot = await db.collection('reviews').where('itemId', '==', itemId).get();
            let existingDoc = null;
            querySnapshot.forEach(doc => {
                const data = doc.data();
                if (userId && data.userId && data.userId === userId) {
                    existingDoc = doc;
                } else if (cleanName !== 'Pelanggan Terverifikasi' && data.name && data.name.toLowerCase() === cleanName.toLowerCase()) {
                    existingDoc = doc;
                }
            });

            if (existingDoc) {
                // Update existing rating instead of duplicate
                await existingDoc.ref.update({
                    rating: numRating,
                    updatedAt: new Date().toISOString()
                });
                return res.json({ id: existingDoc.id, ...existingDoc.data(), rating: numRating, updated: true });
            }
        }

        const newReview = {
            name: cleanName,
            rating: numRating,
            comment: (comment && comment.trim()) ? comment.trim() : '',
            createdAt: new Date().toISOString(),
            status: 'approved',
            itemId: itemId || null,
            photoUrl: photoUrl || null,
            userId: userId || null
        };
        
        const docRef = await db.collection('reviews').add(newReview);
        res.status(201).json({ id: docRef.id, ...newReview });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// DELETE a review (protected)
router.delete('/reviews/:id', verifyToken, async (req, res) => {
    try {
        await db.collection('reviews').doc(req.params.id).delete();
        res.json({ message: 'Review deleted successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
