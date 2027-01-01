import { Hono } from 'hono';
import { getDb } from '../config/firebase.js';

const paymentRoutes = new Hono();

// ==========================================
// Config — Docs: https://borderpay.id/docs
// ==========================================
const BORDERPAY_BASE_URL = 'https://borderpay.id/api/v1';

// Helper: render QR dari qr_string (QRIS mentah) ke gambar
function buildQrHtml(qrString) {
    if (!qrString) return '<p style="color:red">Data QR tidak tersedia</p>';
    const encoded = encodeURIComponent(qrString);
    return `<img src="https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encoded}" alt="QRIS" style="width:220px;height:220px;border-radius:8px;" />`;
}

// Helper: format tanggal ke lokal Indonesia
function formatDate(isoString, timezone = 'Asia/Jakarta') {
    if (!isoString) return '-';
    try {
        return new Date(isoString).toLocaleString('id-ID', {
            weekday: 'long', year: 'numeric', month: 'long',
            day: 'numeric', hour: '2-digit', minute: '2-digit',
            timeZone: timezone
        }) + ' WIB';
    } catch(e) { return isoString; }
}

// Helper: format Rupiah
function formatRupiah(amount) {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency', currency: 'IDR', minimumFractionDigits: 0
    }).format(parseInt(amount));
}

const buildInvoicePriceRows = (data, isPaid = true) => {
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

// ==========================================
// 1. QRIS Payment — expires 1 jam
// POST /api/v1/payments  (method: "qris")
// ==========================================
paymentRoutes.post('/qris', async (c) => {
    try {
        const { amount, customer_name, reference_id } = await c.req.json();
        const BORDERPAY_API_KEY = c.env?.BORDERPAY_API_KEY || '';

        if (!BORDERPAY_API_KEY) {
            return c.json({ error: 'API Key Borderpay belum dikonfigurasi' }, 500);
        }

        if (parseInt(amount) < 1000) {
            return c.json({ error: 'Minimum pembayaran QRIS adalah Rp 1.000', details: `Amount: ${amount}` }, 422);
        }

        const payload = {
            amount: parseInt(amount),
            method: 'qris',
            reference_id: reference_id || generateTicketId('ORD-')
        };

        const response = await fetch(`${BORDERPAY_BASE_URL}/payments`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${BORDERPAY_API_KEY}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(payload)
        });

        const data = await response.json();
        if (!response.ok) {
            const borderpayErr = data.message || data.error || data.errors || JSON.stringify(data);
            console.error('Borderpay QRIS error:', JSON.stringify(data));
            return c.json({
                error: `Borderpay error (HTTP ${response.status})`,
                details: typeof borderpayErr === 'string' ? borderpayErr : JSON.stringify(borderpayErr),
                raw: data
            }, response.status);
        }

        const expiryDate = new Date(Date.now() + 60 * 60 * 1000); // Paksa 1 jam untuk QRIS
        
        return c.json({
            success: true,
            data: {
                qrCodeSvg: buildQrHtml(data.qr_string),
                transactionId: data.reference_id,
                totalFormatted: formatRupiah(amount),
                expiredAt: formatDate(expiryDate.toISOString()),
                expiredAtISO: expiryDate.toISOString(),
                payUrl: data.pay_url,
                raw: data
            }
        });

    } catch (error) {
        console.error('Borderpay QRIS Error:', error.message);
        return c.json({ error: 'Gagal membuat pembayaran QRIS via Borderpay', details: error.message }, 500);
    }
});

// ==========================================
// 2. Virtual Account Payment — expires 24 jam
// POST /api/v1/payments  (method: "va")
// bank_code: "BNI" | "BRI" | "MANDIRI" | "PERMATA" | "BCA"
// ==========================================
paymentRoutes.post('/va', async (c) => {
    try {
        const { amount, bank_code, reference_id } = await c.req.json();
        const BORDERPAY_API_KEY = c.env?.BORDERPAY_API_KEY || '';

        if (!BORDERPAY_API_KEY) {
            return c.json({ error: 'API Key Borderpay belum dikonfigurasi' }, 500);
        }

        if (!bank_code) {
            return c.json({ error: 'bank_code wajib diisi (BNI, BRI, MANDIRI, PERMATA, BCA)' }, 400);
        }

        if (parseInt(amount) < 10000) {
            return c.json({ error: 'Minimum pembayaran VA adalah Rp 10.000' }, 422);
        }

        const payload = {
            amount: parseInt(amount),
            method: 'va',
            bank_code: bank_code.toUpperCase(),
            reference_id: reference_id
        };

        const response = await fetch(`${BORDERPAY_BASE_URL}/payments`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${BORDERPAY_API_KEY}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(payload)
        });

        const data = await response.json();
        if (!response.ok) {
            console.error('Borderpay VA error:', JSON.stringify(data));
            throw new Error(data.message || data.error || `HTTP ${response.status}`);
        }

        // Paksa 24 jam untuk Virtual Account
        const expiryDate = new Date(Date.now() + 24 * 60 * 60 * 1000);
        const expiredAt = formatDate(expiryDate.toISOString());

        console.log('Borderpay VA raw response:', JSON.stringify(data));

        return c.json({
            success: true,
            data: {
                vaNumber: data.va_number || data.virtual_account || data.account_number,
                vaBank: data.va_bank || data.bank || data.bank_code || bank_code.toUpperCase(),
                transactionId: data.reference_id || data.id,
                totalFormatted: formatRupiah(data.customer_pays || data.amount || amount),
                amountFormatted: formatRupiah(data.amount || amount),
                expiredAt,
                expiredAtISO: expiryDate.toISOString(),
                payUrl: data.pay_url,
                raw: data
            }
        });


    } catch (error) {
        console.error('Borderpay VA Error:', error.message);
        return c.json({ error: 'Gagal membuat pembayaran Virtual Account', details: error.message }, 500);
    }
});

// ==========================================
// 3. Cek Status Pembayaran (QRIS & VA)
// GET /api/v1/payments/{reference_id}
// ==========================================
paymentRoutes.get('/status/:transactionId', async (c) => {
    try {
        const transactionId = c.req.param('transactionId');
        const BORDERPAY_API_KEY = c.env?.BORDERPAY_API_KEY || '';

        const response = await fetch(`${BORDERPAY_BASE_URL}/payments/${transactionId}`, {
            headers: { 'Authorization': `Bearer ${BORDERPAY_API_KEY}` }
        });

        const data = await response.json();
        if (!response.ok) {
            throw new Error(data.message || `HTTP ${response.status}`);
        }

        return c.json({
            success: true,
            data: {
                status: (data.status || '').toUpperCase(),
                reference_id: data.reference_id,
                amount: data.amount,
                paid_at: data.paid_at,
                method: data.method,
                raw: data
            }
        });

    } catch (error) {
        console.error('Borderpay Status Error:', error.message);
        return c.json({ error: 'Gagal mengecek status pembayaran' }, 500);
    }
});

// ==========================================
// 4. Webhook dari Borderpay
// Headers: x-borderpay-token, x-borderpay-event, x-borderpay-mode
// Payload: { event, mode, data: { reference_id, status, amount, method, ... } }
// ==========================================
paymentRoutes.post('/webhook', async (c) => {
    try {
        const body = await c.req.json();
        console.log('Borderpay Webhook received:', JSON.stringify(body));

        const BORDERPAY_WEBHOOK_TOKEN = c.env?.BORDERPAY_WEBHOOK_TOKEN || '';
        const incomingToken = c.req.header('x-borderpay-token');

        // 1. Verifikasi pengirim (x-borderpay-token)
        if (BORDERPAY_WEBHOOK_TOKEN && (!incomingToken || incomingToken !== BORDERPAY_WEBHOOK_TOKEN)) {
            console.error('Invalid Borderpay webhook token');
            return c.json({ error: 'Unauthorized' }, 401);
        }

        // 2. Pisahkan mode test & live — abaikan event test di produksi
        const webhookMode = (c.req.header('x-borderpay-mode') || body.mode || '').toLowerCase();
        if (webhookMode === 'test' && c.env?.ALLOW_TEST_WEBHOOK !== 'true') {
            console.warn('Ignored Borderpay test-mode webhook in production');
            return c.json({ received: true, ignored: true, reason: 'test_mode' });
        }

        // 3. Pastikan event & data.status === "paid"
        const event = (c.req.header('x-borderpay-event') || body.event || '').toLowerCase();
        const paymentData = body.data || {};
        const transactionId = paymentData.reference_id || paymentData.order_id;
        const status = (paymentData.status || '').toLowerCase();
        const isPaid = status === 'paid' && (!event || event === 'payment.paid');

        console.log(`Webhook: mode=${webhookMode || 'live'}, event=${event}, ref=${transactionId}, status=${status}`);

        if (isPaid && transactionId) {
            const db = getDb(c);

            // Cari dengan berbagai kemungkinan format ID
            const txIdsToSearch = [transactionId];
            if (!transactionId.startsWith('ORD-')) txIdsToSearch.push('ORD-' + transactionId);
            if (!transactionId.startsWith('BKG-')) txIdsToSearch.push('BKG-' + transactionId);

            const updatePayload = {
                paymentStatus: 'Lunas',
                status: 'confirmed',
                paidAt: paymentData.paid_at || new Date().toISOString(),
                paymentMethod: paymentData.method || 'unknown',
                paymentFee: Number(paymentData.fee || 0),
                merchantReceives: Number(paymentData.merchant_receives || 0),
                webhookData: body
            };

            // Update bookings (dengan cek idempoten sebelum menulis ulang)
            const bookingSnap = await db.collection('bookings')
                .where('transactionId', 'in', txIdsToSearch)
                .limit(1).get();
            if (!bookingSnap.empty) {
                const oldData = bookingSnap.docs[0].data();

                // 4. Idempoten: jika sudah diproses lunas sebelumnya, abaikan duplikat
                if (oldData.paymentStatus === 'Lunas' || oldData.status === 'confirmed' || oldData.status === 'PAID') {
                    console.log(`ℹ️ Webhook duplikat diabaikan (sudah lunas): ${transactionId}`);
                    return c.json({ received: true, alreadyProcessed: true });
                }

                // Kurangi kuota promo jika pesanan menggunakan kupon dan baru lunas sekarang
                if (oldData.promoCode && !oldData.promoQuotaDeducted) {
                    try {
                        const promoSnap = await db.collection('promos').where('code', '==', oldData.promoCode.toUpperCase()).get();
                        if (!promoSnap.empty) {
                            for (const pDoc of promoSnap.docs) {
                                const pData = pDoc.data();
                                const newUsed = (pData.usedCount || 0) + 1;
                                const pUpdate = { usedCount: newUsed };
                                if (pData.usageLimit && newUsed >= pData.usageLimit) {
                                    pUpdate.isActive = false;
                                }
                                await db.collection('promos').doc(pDoc.id).set(pUpdate, { merge: true });
                            }
                            updatePayload.promoQuotaDeducted = true;
                        }
                    } catch (pErr) {
                        console.warn('Gagal potong kuota promo di webhook payment:', pErr);
                    }
                }

                await bookingSnap.docs[0].ref.update(updatePayload);
                console.log(`✅ Booking Lunas: ${transactionId}`);

                // Update saldo panel admin (settings/balance) jika sebelumnya belum lunas
                if (oldData.status !== 'confirmed' && oldData.status !== 'PAID' && oldData.status !== 'COMPLETED' && oldData.paymentStatus !== 'Lunas') {
                    try {
                        const amountToAdd = Number(oldData.price) || Number(oldData.totalPrice) || Number(oldData.itemPrice) || Number(paymentData.merchant_receives) || Number(paymentData.amount) || 0;
                        if (amountToAdd > 0) {
                            const isDp = oldData.isDp === true || oldData.isDp === 'true';
                            const balanceRef = db.collection('settings').doc('balance');
                            await db.runTransaction(async (t) => {
                                const bDoc = await t.get(balanceRef);
                                const currentTotal = bDoc.exists ? (bDoc.data().totalRevenue || 0) : 0;
                                const currentDp = bDoc.exists ? (bDoc.data().totalDpRevenue || 0) : 0;
                                if (isDp) {
                                    t.set(balanceRef, { totalDpRevenue: currentDp + amountToAdd }, { merge: true });
                                } else {
                                    t.set(balanceRef, { totalRevenue: currentTotal + amountToAdd }, { merge: true });
                                }
                            });
                            console.log(`💰 Saldo admin bertambah +${amountToAdd} (${isDp ? 'DP' : 'Full'}) untuk ${transactionId}`);
                        }
                    } catch (balErr) {
                        console.error('Gagal update saldo di webhook BorderPay:', balErr);
                    }
                }
                
                // --- Kirim Email ---
                if (oldData.status !== 'confirmed' && oldData.status !== 'PAID') {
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
                            console.log(`Email LUNAS (Webhook) sent to ${oldData.customerEmail} and BCC admins`);
                        } catch (err) {
                            console.error("Webhook LUNAS Email error:", err);
                        }
                    }
                }
            }

            // Update orderan
            const orderSnap = await db.collection('orderan')
                .where('transactionId', 'in', txIdsToSearch)
                .limit(1).get();
            if (!orderSnap.empty) {
                await orderSnap.docs[0].ref.update(updatePayload);
                console.log(`✅ Orderan Lunas: ${transactionId}`);
            }
        }

        return c.json({ received: true, status: isPaid ? 'processed' : 'ignored' });

    } catch (error) {
        console.error('Webhook Error:', error.message);
        return c.json({ error: 'Webhook processing failed' }, 500);
    }
});

export default paymentRoutes;
