let authToken = localStorage.getItem('adminToken') || null;
const API_URL = "/api";

// Universal Category & Icon Helper
window.getItemCategoryMeta = window.getItemCategoryMeta || function(itemOrName, optCategory = '') {
    const rawName = typeof itemOrName === 'string' ? itemOrName : (itemOrName?.itemName || itemOrName?.title || itemOrName?.serviceName || '');
    const nameLower = (rawName || '').toLowerCase();
    let cat = (optCategory || (typeof itemOrName === 'object' ? itemOrName?.category : '') || '').toLowerCase();

    if (cat === 'honeymoon' || nameLower.includes('honeymoon') || nameLower.includes('bulan madu')) {
        return { key: 'honeymoon', label: 'Paket Honeymoon', icon: 'fa-heart', color: '#e11d48', bgColor: '#fff1f2', gradient: 'linear-gradient(135deg, #fff1f2 0%, #ffe4e6 100%)', borderColor: '#fecdd3', shadow: 'rgba(225, 29, 72, 0.18)' };
    }
    if (cat === 'motorcycle' || cat === 'motor' || /(motor|motorcycle|nmax|vario|pcx|beat|scoopy|aerox|fazzio|adv|vespa|lexi|genio|mio)/i.test(nameLower)) {
        return { key: 'motor', label: 'Rental Motor', icon: 'fa-motorcycle', color: '#d97706', bgColor: '#fffbeb', gradient: 'linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%)', borderColor: '#fde68a', shadow: 'rgba(217, 119, 6, 0.18)' };
    }
    if (cat === 'transfer' || cat === 'airport' || /(transfer|airport|bandara|antar jemput|drop off|dropoff|pick up|pickup)/i.test(nameLower)) {
        return { key: 'transfer', label: 'Airport Transfer', icon: 'fa-plane-departure', color: '#0284c7', bgColor: '#f0f9ff', gradient: 'linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%)', borderColor: '#bae6fd', shadow: 'rgba(2, 132, 199, 0.18)' };
    }
    if (cat !== 'car' && cat !== 'mobil' && cat !== 'motorcycle' && cat !== 'motor' && (cat === 'package' || cat === 'tour' || /(tour|trip|paket|wisata|liburan|gili|mandalika|sembalun|sasak|snorkeling|rinjani|pantai)/i.test(nameLower))) {
        return { key: 'tour', label: 'Paket Tour Wisata', icon: 'fa-umbrella-beach', color: '#16a34a', bgColor: '#f0fdf4', gradient: 'linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%)', borderColor: '#bbf7d0', shadow: 'rgba(22, 163, 74, 0.18)' };
    }
    if (cat === 'car' || cat === 'mobil' || /(mobil|car|rental|sewa|lepas kunci|include driver|driver|supir|sopir|avanza|innova|hiace|brio|xpander|alphard|fortuner|agya|ayla|calya|sigra|raize|rocky|rize|wrv|wr-v|ertiga|xl7|terios|rush|zenix|reborn|commuter|premio|pajero|sedan|camry|veloz|stargazer|creta|brv|br-v|hrv|hr-v|crv|cr-v)/i.test(nameLower)) {
        return { key: 'mobil', label: 'Sewa Mobil', icon: 'fa-car', color: '#2563eb', bgColor: '#eff6ff', gradient: 'linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%)', borderColor: '#bfdbfe', shadow: 'rgba(37, 99, 235, 0.18)' };
    }
    if (cat === 'drone' || /(drone|kamera|camera|gopro|fotografi|video|dokumentasi)/i.test(nameLower)) {
        return { key: 'drone', label: 'Sewa Drone', icon: 'fa-camera', color: '#9333ea', bgColor: '#faf5ff', gradient: 'linear-gradient(135deg, #faf5ff 0%, #f3e8ff 100%)', borderColor: '#e9d5ff', shadow: 'rgba(147, 51, 234, 0.18)' };
    }
    if (/(website|web|jasa|aplikasi|software|it)/i.test(nameLower)) {
        return { key: 'it', label: 'Layanan Digital', icon: 'fa-laptop-code', color: '#0d9488', bgColor: '#f0fdfa', gradient: 'linear-gradient(135deg, #f0fdfa 0%, #ccfbf1 100%)', borderColor: '#99f6e4', shadow: 'rgba(13, 148, 136, 0.18)' };
    }
    return { key: 'other', label: 'Layanan Travel', icon: 'fa-receipt', color: '#475569', bgColor: '#f8fafc', gradient: 'linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%)', borderColor: '#e2e8f0', shadow: 'rgba(71, 85, 105, 0.12)' };
};

// Elements
const loginContainer = document.getElementById("login-container");
const adminDashboard = document.getElementById("admin-dashboard");
const loginForm = document.getElementById("login-form");
const loginError = document.getElementById("login-error");
const logoutBtn = document.getElementById("logout-btn");

const tableBody = document.getElementById("admin-items-table");
const addBtn = document.getElementById("add-item-btn");
const modal = document.getElementById("item-modal");
const closeModalBtn = document.getElementById("close-modal");
const form = document.getElementById("item-form");

const idInput = document.getElementById("item-id");
const categoryInput = document.getElementById("item-category");
const isParentInput = document.getElementById("item-is-parent");
const parentIdInput = document.getElementById("item-parent-id");
const titleQuickSelect = document.getElementById("title-quick-select");
const titleInput = document.getElementById("item-title");
const orderInput = document.getElementById("item-order");
const descriptionInput = document.getElementById("item-description");
const priceInput = document.getElementById("item-price");
const priceLabel = document.getElementById("item-price-label");
const carLepasKunciHint = document.getElementById("car-lepas-kunci-hint");
const priceWithDriverInput = document.getElementById("item-price-with-driver");
const carDriverPriceGroup = document.getElementById("car-driver-price-group");
const imageInput = document.getElementById("item-image");
const droneVideoInput = document.getElementById("item-droneVideo");
const packageTypeInput = document.getElementById("item-packageType");
const durationInput = document.getElementById("item-duration");
const itineraryInput = document.getElementById("item-itinerary");
const includeInput = document.getElementById("item-include");
const excludeInput = document.getElementById("item-exclude");
const transmissionInput = document.getElementById("item-transmission");
const driverOptionsInput = document.getElementById("item-driverOptions");
const seatsInput = document.getElementById("item-seats");
const termsCategoryInput = document.getElementById("item-terms-category");
const termsCustomGroup = document.getElementById("item-terms-custom-group");
const termsInput = document.getElementById("item-terms");
const modalTitle = document.getElementById("modal-title");

// Auto-format price input while typing
priceInput.addEventListener('input', function(e) {
    let value = this.value.replace(/\D/g, ''); // Remove non-digits
    if (value) {
        this.value = parseInt(value, 10).toLocaleString('id-ID');
    } else {
        this.value = '';
    }
});

// Auto-format price with driver input while typing
if (priceWithDriverInput) {
    priceWithDriverInput.addEventListener('input', function(e) {
        let value = this.value.replace(/\D/g, ''); // Remove non-digits
        if (value) {
            this.value = parseInt(value, 10).toLocaleString('id-ID');
        } else {
            this.value = '';
        }
    });
}

// Function to toggle car driver price field visibility
const toggleCarPriceVisibility = () => {
    const isCar = categoryInput && categoryInput.value === 'car';
    if (carDriverPriceGroup) {
        carDriverPriceGroup.style.display = isCar ? 'block' : 'none';
    }
    if (carLepasKunciHint) {
        carLepasKunciHint.style.display = isCar ? 'block' : 'none';
    }
    if (priceLabel) {
        priceLabel.textContent = isCar ? "Harga Lepas Kunci (Otomatis titik)" : "Harga (Otomatis titik)";
    }
};

// ====== TRANSFER MATRIX STATE & FUNCTIONS ======
let transferMatrixData = {
    vehicles: ['Avanza Grand/FL', 'New Avanza', 'Innova Reborn', 'Hiace Komuter', 'Hiace Premio'],
    areas: []
};

const renderTransferMatrix = () => {
    const container = document.getElementById('transfer-matrix-container');
    if (!container) return;
    if (transferMatrixData.areas.length === 0) {
        container.innerHTML = '<p style="padding: 20px; color: #94a3b8; text-align: center; font-size: 0.9rem;">Belum ada data area. Klik "Tambah Area" atau gunakan AI Scan untuk mengisi otomatis.</p>';
        return;
    }
    let html = `<table style="width: 100%; min-width: 800px; border-collapse: collapse; font-size: 0.85rem;">
        <thead>
            <tr style="background: var(--primary-blue); color: white;">
                <th style="padding: 10px 12px; text-align: left; white-space: nowrap; position: sticky; left: 0; background: var(--primary-blue); z-index: 1;">Area Tujuan</th>
                ${transferMatrixData.vehicles.map((v, vi) => `<th style="padding: 10px 12px; text-align: center; white-space: nowrap;">${v} <button type="button" onclick="window.removeTransferVehicle(${vi})" style="background: none; border: none; color: #fca5a5; cursor: pointer; font-size: 0.75rem; margin-left: 4px;" title="Hapus kendaraan"><i class='fa-solid fa-xmark'></i></button></th>`).join('')}
                <th style="padding: 10px 12px; text-align: center;">Aksi</th>
            </tr>
        </thead>
        <tbody>`;
    transferMatrixData.areas.forEach((area, ai) => {
        html += `<tr style="border-bottom: 1px solid #e2e8f0;">
            <td style="padding: 8px 12px; font-weight: 700; color: var(--text-dark); white-space: nowrap; position: sticky; left: 0; background: white; z-index: 1;"><input type="text" value="${area.area}" onchange="window.updateTransferAreaName(${ai}, this.value)" style="border: 1px solid #cbd5e1; border-radius: 8px; padding: 10px 12px; font-weight: 700; width: 100%; min-width: 200px; font-size: 0.95rem;"></td>
            ${transferMatrixData.vehicles.map((v, vi) => {
                const price = area.prices[v] || '';
                return `<td style="padding: 8px 6px; text-align: center;"><input type="text" value="${price ? parseInt(price).toLocaleString('id-ID') : ''}" onchange="window.updateTransferPrice(${ai}, '${v.replace(/'/g, "\\'")}', this.value)" placeholder="0" style="border: 1px solid #cbd5e1; border-radius: 8px; padding: 10px 12px; width: 100%; min-width: 130px; text-align: center; font-size: 0.95rem;"></td>`;
            }).join('')}
            <td style="padding: 8px 6px; text-align: center;"><button type="button" onclick="window.removeTransferArea(${ai})" class="btn" style="background: #fee2e2; color: #ef4444; padding: 6px 10px; font-size: 0.8rem; border: none;"><i class='fa-solid fa-trash'></i></button></td>
        </tr>`;
    });
    html += '</tbody></table>';
    container.innerHTML = html;
};

window.addTransferArea = () => {
    transferMatrixData.areas.push({ area: 'Area Baru', prices: {} });
    renderTransferMatrix();
};

window.removeTransferArea = (index) => {
    transferMatrixData.areas.splice(index, 1);
    renderTransferMatrix();
};

window.updateTransferAreaName = (index, name) => {
    transferMatrixData.areas[index].area = name;
};

window.updateTransferPrice = (areaIndex, vehicle, value) => {
    const num = parseInt(value.replace(/\D/g, ''), 10);
    transferMatrixData.areas[areaIndex].prices[vehicle] = isNaN(num) ? 0 : num;
};

window.addTransferVehicle = () => {
    Swal.fire({
        title: 'Nama Kendaraan Baru',
        input: 'text',
        inputPlaceholder: 'e.g. Toyota Hiace',
        showCancelButton: true,
        confirmButtonColor: '#22c55e',
        confirmButtonText: 'Tambah',
        cancelButtonText: 'Batal'
    }).then(result => {
        if (result.isConfirmed && result.value) {
            transferMatrixData.vehicles.push(result.value.trim());
            renderTransferMatrix();
        }
    });
};

window.removeTransferVehicle = (index) => {
    const name = transferMatrixData.vehicles[index];
    transferMatrixData.vehicles.splice(index, 1);
    transferMatrixData.areas.forEach(a => delete a.prices[name]);
    renderTransferMatrix();
};

const toggleTransferMatrixVisibility = () => {
    const isTransfer = categoryInput.value === 'transfer';
    const matrixGroup = document.getElementById('transfer-matrix-group');
    const priceDurationGroup = document.getElementById('price-duration-group');
    if (matrixGroup) matrixGroup.style.display = isTransfer ? 'block' : 'none';
    if (priceDurationGroup) priceDurationGroup.style.display = isTransfer ? 'none' : 'flex';
    if (isTransfer) renderTransferMatrix();
};

categoryInput.addEventListener('change', toggleTransferMatrixVisibility);
// Run on load to handle default value
toggleTransferMatrixVisibility();

// AI Auto-Fill Functionality
window.scanImageWithAI = async () => {
    const fileInput = document.getElementById('ai-image-input');
    const loadingDiv = document.getElementById('ai-loading');
    const errorDiv = document.getElementById('ai-error');
    const btn = document.getElementById('ai-scan-btn');
    
    if (!fileInput.files || fileInput.files.length === 0) {
        errorDiv.textContent = "Silakan pilih file gambar brosur terlebih dahulu!";
        errorDiv.style.display = 'block';
        return;
    }
    
    const file = fileInput.files[0];
    if (file.size > 4 * 1024 * 1024) {
        errorDiv.textContent = "Ukuran gambar terlalu besar (maksimal 4MB).";
        errorDiv.style.display = 'block';
        return;
    }

    errorDiv.style.display = 'none';
    loadingDiv.style.display = 'block';
    btn.disabled = true;

    try {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = async () => {
            const base64Data = reader.result;
            try {
                const response = await fetch(`${API_URL}/ai/scan-image`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${authToken}` },
                    body: JSON.stringify({ imageBase64: base64Data })
                });
                
                const result = await response.json();
                if (result.success && result.data) {
                    const aiData = result.data;
                    
                    // 1. Auto-select category FIRST (triggers visibility of related fields)
                    if (aiData.category) {
                        const catLower = aiData.category.toLowerCase();
                        if (catLower.includes('motor')) categoryInput.value = 'motorcycle';
                        else if (catLower.includes('mobil')) categoryInput.value = 'car';
                        else if (catLower.includes('kereta')) categoryInput.value = 'train';
                        else if (catLower.includes('hanimun') || catLower.includes('honeymoon')) categoryInput.value = 'honeymoon';
                        else if (catLower.includes('tour') || catLower.includes('paket')) categoryInput.value = 'tour';
                        else if (catLower.includes('antar') || catLower.includes('jemput') || catLower.includes('transfer')) categoryInput.value = 'transfer';
                        else if (catLower.includes('drone')) categoryInput.value = 'drone';
                        categoryInput.dispatchEvent(new Event('change'));
                    }
                    
                    // 2. Title
                    if (aiData.title) titleInput.value = aiData.title;
                    
                    // 3. Price
                    if (aiData.price) {
                        priceInput.value = parseInt(aiData.price, 10).toLocaleString('id-ID');
                    }
                    if (aiData.priceWithDriver && priceWithDriverInput) {
                        priceWithDriverInput.value = parseInt(aiData.priceWithDriver, 10).toLocaleString('id-ID');
                    }
                    
                    // 4. Description
                    if (aiData.description) {
                        descriptionInput.value = aiData.description;
                    }
                    
                    // 5. Duration
                    if (aiData.duration && durationInput) {
                        durationInput.value = aiData.duration;
                    }
                    
                    // 6. Transmission (Sewa Mobil/Motor)
                    if (aiData.transmission && transmissionInput) {
                        const transLower = aiData.transmission.toLowerCase();
                        if (transLower.includes('manual') && transLower.includes('matic')) {
                            transmissionInput.value = 'Matic / Manual';
                        } else if (transLower.includes('matic') || transLower.includes('automatic') || transLower.includes('otomatis')) {
                            transmissionInput.value = 'Matic';
                        } else if (transLower.includes('manual')) {
                            transmissionInput.value = 'Manual';
                        }
                    }
                    
                    // 7. Driver Options (Mobil)
                    if (aiData.driverOptions && driverOptionsInput) {
                        const drvLower = aiData.driverOptions.toLowerCase();
                        if (drvLower.includes('include') || drvLower.includes('dengan')) {
                            driverOptionsInput.value = 'Include Driver';
                        } else if (drvLower.includes('tidak') || drvLower.includes('lepas') || drvLower.includes('tanpa')) {
                            driverOptionsInput.value = 'Tidak Include Driver';
                        }
                    }
                    
                    // 8. Seats
                    if (aiData.seats && seatsInput) {
                        seatsInput.value = parseInt(aiData.seats, 10) || '';
                    }
                    
                    // 9. Package Type (Tour)
                    if (aiData.packageType && packageTypeInput) {
                        packageTypeInput.value = aiData.packageType;
                    }
                    
                    // 10. Itinerary (Tour)
                    if (aiData.itinerary && itineraryInput) {
                        itineraryInput.value = aiData.itinerary.replace(/\\n/g, '\n');
                    }
                    
                    // 11. Include
                    if (aiData.include && includeInput) {
                        includeInput.value = aiData.include.replace(/\\n/g, '\n').replace(/•/g, '-');
                    }
                    
                    // 12. Exclude
                    if (aiData.exclude && excludeInput) {
                        excludeInput.value = aiData.exclude.replace(/\\n/g, '\n').replace(/•/g, '-');
                    }

                    // 12.5 Terms / Syarat & Ketentuan
                    if (aiData.terms && termsInput && termsCategoryInput) {
                        termsCategoryInput.value = 'custom';
                        termsCategoryInput.dispatchEvent(new Event('change'));
                        termsInput.value = aiData.terms.replace(/\\n/g, '\n').replace(/•/g, '-');
                    }

                    // 13. Transfer Matrix (Antar Jemput)
                    if (aiData.transferMatrix && Array.isArray(aiData.transferMatrix) && aiData.transferMatrix.length > 0) {
                        // Extract unique vehicle names from all areas
                        const allVehicles = new Set();
                        aiData.transferMatrix.forEach(tm => {
                            if (tm.prices) Object.keys(tm.prices).forEach(v => allVehicles.add(v));
                        });
                        transferMatrixData.vehicles = [...allVehicles];
                        transferMatrixData.areas = aiData.transferMatrix.map(tm => ({
                            area: tm.area || 'Unknown Area',
                            prices: tm.prices || {}
                        }));
                        renderTransferMatrix();
                    }

                    Swal.fire({
                        icon: 'success',
                        title: 'Berhasil!',
                        text: 'Semua field form telah diisi secara otomatis oleh AI. Silakan periksa dan sesuaikan jika perlu.',
                        confirmButtonColor: '#22c55e'
                    });
                } else {
                    throw new Error(result.message || 'Gagal membaca gambar');
                }
            } catch (err) {
                console.error(err);
                errorDiv.textContent = err.message || "Terjadi kesalahan saat memproses gambar dengan AI.";
                errorDiv.style.display = 'block';
            } finally {
                loadingDiv.style.display = 'none';
                btn.disabled = false;
            }
        };
        reader.onerror = () => {
            throw new Error("Gagal membaca file lokal.");
        };
    } catch (err) {
        loadingDiv.style.display = 'none';
        btn.disabled = false;
        errorDiv.textContent = err.message;
        errorDiv.style.display = 'block';
    }
};

const DEFAULT_MOTOR_TERMS = `🛵 SYARAT & KETENTUAN SEWA MOTOR 

1. Identitas Penyewa
   • WNI: KTP & SIM C aktif.
   • WNA: Paspor & SIM yang berlaku.

2. Booking
   • Booking dinyatakan sah setelah pembayaran lock booking sebesar Rp 53.000.
   • Pelunasan dilakukan sebelum kendaraan digunakan.

3. Deposit / Uang Jaminan
   • Deposit: Rp 503.000
   • Deposit dibayarkan sebelum kendaraan diserahkan.
   • Deposit dikembalikan setelah kendaraan dikembalikan dan kondisi unit dinyatakan baik.
   • Jika terdapat kerusakan, kehilangan, atau denda akibat penyewa, biaya dapat dipotong dari deposit.

4. Penggunaan Kendaraan
   • Kendaraan hanya digunakan untuk keperluan pribadi dan sesuai aturan lalu lintas.
   • Dilarang menyewakan kembali kendaraan kepada pihak lain.
   • Dilarang menggunakan kendaraan untuk balapan, off-road ekstrem, atau kegiatan ilegal.

5. Tanggung Jawab Penyewa
   • Penyewa bertanggung jawab atas kendaraan selama masa sewa.
   • Tilang, denda, parkir, kehilangan kunci, dan kerusakan akibat kelalaian menjadi tanggung jawab penyewa.
   • Jika terjadi kecelakaan atau kerusakan, segera hubungi pihak rental.

6. Pengembalian
   • Kendaraan wajib dikembalikan sesuai waktu yang telah disepakati.
   • Keterlambatan dapat dikenakan biaya tambahan.
   • Kendaraan dikembalikan dalam kondisi seperti saat diterima.

💰 DEPOSIT: Rp 503.000

Deposit akan dikembalikan setelah kendaraan diperiksa dan tidak terdapat kerusakan, kehilangan, atau kewajiban lainnya.

TRAVEL LOMBOK AIRPORT 🚙`;

const DEFAULT_CAR_TERMS = `🚙 SYARAT & KETENTUAN SEWA MOBIL LEPAS KUNCI 

1. Identitas Penyewa
   • WNI: KTP & SIM A aktif.
   • WNA: Paspor & SIM yang berlaku.

2. Booking
   • Booking dinyatakan sah setelah pembayaran lock booking sebesar Rp 203.000.
   • Pelunasan dilakukan sebelum kendaraan digunakan.

3. Deposit / Uang Jaminan
   • Deposit: Rp 1.003.000
   • Deposit dibayarkan sebelum kendaraan diserahkan.
   • Deposit dikembalikan setelah kendaraan dikembalikan dan kondisi unit dinyatakan baik.
   • Jika terdapat kerusakan, kehilangan, atau denda akibat penyewa, biaya dapat dipotong dari deposit.

4. Penggunaan Kendaraan
   • Kendaraan hanya digunakan untuk keperluan pribadi dan sesuai aturan lalu lintas.
   • Dilarang menyewakan kembali kendaraan kepada pihak lain.
   • Dilarang menggunakan kendaraan untuk balapan, off-road ekstrem, atau kegiatan ilegal.

5. Tanggung Jawab Penyewa
   • Penyewa bertanggung jawab atas kendaraan selama masa sewa.
   • Tilang, denda, parkir, kehilangan kunci, dan kerusakan akibat kelalaian menjadi tanggung jawab penyewa.
   • Jika terjadi kecelakaan atau kerusakan, segera hubungi pihak rental.

6. Pengembalian
   • Kendaraan wajib dikembalikan sesuai waktu yang telah disepakati.
   • Keterlambatan dapat dikenakan biaya tambahan.
   • Kendaraan dikembalikan dalam kondisi seperti saat diterima.

💰 DEPOSIT: Rp 1.003.000

Deposit akan dikembalikan setelah kendaraan diperiksa dan tidak terdapat kerusakan, kehilangan, atau kewajiban lainnya.

TRAVEL LOMBOK AIRPORT 🚙`;

const checkAuth = () => {
    if (authToken) {
        loginContainer.style.display = "none";
        adminDashboard.style.display = "";
        fetchAdminItems();
        fetchGlobalSettings();

        // Restore active tab after reload if saved
        const savedTab = sessionStorage.getItem('admin_active_tab');
        if (savedTab && savedTab !== 'items') {
            setTimeout(() => {
                if (typeof window.showTab === 'function') {
                    window.showTab(savedTab);
                }
            }, 100);
        }

        // Inisialisasi Admin Auto Refresh
        initAdminAutoRefresh();
        
        if (!localStorage.getItem('adminTutorialSeen')) {
            setTimeout(showAdminTutorial, 1000);
        }
    } else {
        loginContainer.style.display = "flex";
        adminDashboard.style.display = "none";
    }
};



// Login Handler
loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    loginError.style.display = "none";
    const email = document.getElementById("login-email").value;
    const password = document.getElementById("login-password").value;
    const btn = document.getElementById("login-btn");
    
    // Ambil turnstile token
    let turnstileResponse = '';
    const formData = new FormData(loginForm);
    if (formData.has('cf-turnstile-response')) {
        turnstileResponse = formData.get('cf-turnstile-response');
    }

    if (!turnstileResponse) {
        loginError.style.display = "block";
        loginError.innerText = "Harap selesaikan verifikasi keamanan (Turnstile).";
        return;
    }

    btn.disabled = true;
    btn.innerText = "Loading...";
    try {
        const response = await fetch(`${API_URL}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password, turnstileToken: turnstileResponse })
        });
        
        const data = await response.json();
        
        if (response.ok && data.success) {
            authToken = data.token;
            localStorage.setItem('adminToken', authToken);
            if (data.admin && data.admin.email) {
                localStorage.setItem('adminEmail', data.admin.email);
            } else if (data.user && data.user.email) {
                localStorage.setItem('adminEmail', data.user.email);
            }
            // Tandai sesi sudah aktif, agar refresh halaman berikutnya tercatat sebagai 'refresh' bukan fresh login
            sessionStorage.setItem('adminSessionActive', '1');
            checkAuth();
        } else {
            throw new Error(data.error || "Email atau password salah");
        }
    } catch (error) {
        loginError.style.display = "block";
        loginError.innerText = "Login Gagal: " + error.message;
        if (window.turnstile) window.turnstile.reset();
    } finally {
        btn.disabled = false;
        btn.innerText = "Login";
    }
});

// ====== LOG AKTIVITAS SESI (login, refresh, logout) ======
async function logSessionActivity(type = 'refresh') {
    const token = authToken;
    if (!token) return; // Hanya log jika sudah login
    try {
        await fetch(`${API_URL}/session-log`, {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify({ type })
        });
    } catch (e) {
        console.warn('Session log gagal:', e);
    }
}

// Logout Handler
logoutBtn.addEventListener("click", async (e) => {
    e.preventDefault();
    // Catat aktivitas logout SEBELUM token dihapus
    await logSessionActivity('logout');
    authToken = null;
    localStorage.removeItem('adminToken');
    localStorage.removeItem('adminEmail');
    sessionStorage.removeItem('adminSessionActive');
    checkAuth();
});

// Forgot Password Handler
document.getElementById('forgot-password-link').addEventListener('click', async (e) => {
    e.preventDefault();
    const { value: email } = await Swal.fire({
        title: 'Lupa Sandi?',
        text: 'Masukkan email admin Anda untuk menerima link reset sandi dari Firebase.',
        input: 'email',
        inputPlaceholder: 'admin@example.com',
        showCancelButton: true,
        confirmButtonText: 'Kirim Link Reset',
        cancelButtonText: 'Batal'
    });

    if (email) {
        Swal.fire({ title: 'Mengirim...', allowOutsideClick: false, didOpen: () => Swal.showLoading() });
        try {
            const response = await fetch(`${API_URL}/auth/reset-password`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email })
            });
            const data = await response.json();
            if (response.ok && data.success) {
                Swal.fire('Berhasil!', data.message, 'success');
            } else {
                throw new Error(data.error || 'Gagal mengirim email reset sandi');
            }
        } catch (error) {
            Swal.fire('Gagal!', error.message, 'error');
        }
    }
});

// Reset Password Handler (Ubah Sandi Saya)
document.getElementById('reset-password-btn').addEventListener('click', async (e) => {
    e.preventDefault();
    
    // Coba ambil email dari token JWT
    let defaultEmail = '';
    if (authToken) {
        try {
            const payload = JSON.parse(atob(authToken.split('.')[1]));
            defaultEmail = payload.email || '';
        } catch (err) {
            console.error("Gagal parse token:", err);
        }
    }

    const { value: email } = await Swal.fire({
        title: 'Ubah Sandi Saya',
        text: 'Masukkan email akun ini untuk menerima link perubahan sandi yang dikirimkan oleh Firebase.',
        input: 'email',
        inputValue: defaultEmail,
        inputPlaceholder: 'admin@example.com',
        showCancelButton: true,
        confirmButtonText: 'Kirim Link Ubah Sandi',
        cancelButtonText: 'Batal'
    });

    if (email) {
        Swal.fire({ title: 'Mengirim...', allowOutsideClick: false, didOpen: () => Swal.showLoading() });
        try {
            const response = await fetch(`${API_URL}/auth/reset-password`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email })
            });
            const data = await response.json();
            if (response.ok && data.success) {
                Swal.fire('Berhasil!', data.message + '\n\nSilakan cek email Anda (termasuk folder Spam/Junk) lalu klik link untuk mengubah sandi.', 'success');
            } else {
                throw new Error(data.error || 'Gagal mengirim email reset sandi');
            }
        } catch (error) {
            Swal.fire('Gagal!', error.message, 'error');
        }
    }
});

// Utility to get auth headers
const getAuthHeaders = () => ({
    "Content-Type": "application/json",
    "Authorization": `Bearer ${authToken}`
});

// Fetch and render items
let allAdminItems = [];

const populateParentDropdown = (items) => {
    const parentSelect = document.getElementById("item-parent-id");
    if (!parentSelect) return;
    const parents = items.filter(i => i.isParent === true);
    let html = '<option value="">-- Tidak ada (Tampil di halaman depan) --</option>';
    parents.forEach(p => {
        html += `<option value="${p.id}">${p.title}</option>`;
    });
    parentSelect.innerHTML = html;
};

const fetchAdminItems = async () => {
    try {
        const response = await fetch(`${API_URL}/items`);
        const items = await response.json();
        window.globalItems = items; // Populate for promos dropdown
        renderTable(items);
        renderDroneTable(items);
        allAdminItems = items;
        populateParentDropdown(items);
    } catch (error) {
        console.error("Error:", error);
        tableBody.innerHTML = `<tr><td colspan="5" class="text-center text-danger">Failed to load items. Is backend running?</td></tr>`;
    }
};

const renderTable = (items) => {
    if (items.length === 0) {
        tableBody.innerHTML = `<tr><td colspan="5" class="text-center">No items found.</td></tr>`;
        return;
    }
    
    tableBody.innerHTML = items.map(item => {
        const isParentBadge = item.isParent ? `<span style="background:#fef3c7; color:#92400e; padding:2px 7px; border-radius:4px; font-size:0.7rem; font-weight:700; margin-left:5px;"><i class="fa-solid fa-layer-group"></i> FOLDER</span>` : '';
        const isChildBadge = item.parentId ? `<span style="background:#dbeafe; color:#1e40af; padding:2px 7px; border-radius:4px; font-size:0.7rem; font-weight:700; margin-left:5px;"><i class="fa-solid fa-arrow-turn-down"></i> SUB-PAKET</span>` : '';
        const parentName = item.parentId ? allAdminItems.find(i => i.id === item.parentId)?.title || item.parentId : '';
        const parentInfo = item.parentId ? `<br><small style="color:#3b82f6;">↳ ${parentName}</small>` : '';
        return `
        <tr>
            <td><img src="${item.imageUrl}" alt="${item.title}" onerror="this.src='https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&q=80&w=100'"></td>
            <td><strong>${item.title}</strong>${isParentBadge}${isChildBadge}${parentInfo} <br><small style="color: #64748b;">Urutan: ${item.order || 0}</small></td>
            <td><span style="background: #e2e8f0; padding: 4px 8px; border-radius: 4px; font-size: 0.8rem;">${item.category}</span></td>
            <td>${item.price}</td>
            <td>
                <button class="action-btn btn-edit" onclick="editItem('${item.id}')"><i class="fa-solid fa-pen"></i> Edit</button>
                <button class="action-btn btn-delete" onclick="deleteItem('${item.id}')"><i class="fa-solid fa-trash"></i> Delete</button>
            </td>
        </tr>
    `;
    }).join('');
};

const renderDroneTable = (items) => {
    const droneList = document.getElementById("drone-list");
    if (!droneList) return;
    
    const droneItems = items.filter(item => item.category === 'Drone');
    
    if (droneItems.length === 0) {
        droneList.innerHTML = `<tr><td colspan="4" class="text-center">Belum ada portofolio drone.</td></tr>`;
        return;
    }
    
    droneList.innerHTML = droneItems.map(item => `
        <tr>
            <td>
                <div style="width: 80px; height: 50px; background: #e2e8f0; border-radius: 8px; display: flex; align-items: center; justify-content: center; overflow: hidden;">
                    ${item.imageUrl 
                        ? `<img src="${item.imageUrl}" style="width: 100%; height: 100%; object-fit: cover;">` 
                        : `<i class="fa-solid fa-video" style="color: #94a3b8; font-size: 1.5rem;"></i>`
                    }
                </div>
            </td>
            <td><strong>${item.title}</strong><br><a href="${item.droneVideoUrl}" target="_blank" style="font-size: 0.8rem; color: var(--primary-blue);"><i class="fa-solid fa-link"></i> Buka Tautan</a></td>
            <td><span style="font-size: 0.85rem; color: #64748b;">${item.date || '-'}</span></td>
            <td>
                <button class="action-btn btn-edit" onclick="editItem('${item.id}')"><i class="fa-solid fa-pen"></i> Edit</button>
                <button class="action-btn btn-delete" onclick="deleteItem('${item.id}')"><i class="fa-solid fa-trash"></i> Delete</button>
            </td>
        </tr>
    `).join('');
};

// Helper: get next available package title
// Sequence: Paket A → Paket A 2 → Paket A 3 → Paket B → Paket B 2 → ...
const getNextPackageTitle = async () => {
    try {
        const res = await fetch(`${API_URL}/items`);
        const items = await res.json();
        const packageItems = items.filter(i =>
            i.category && (i.category.toLowerCase().includes('paket') || i.category.toLowerCase().includes('package') || i.category.toLowerCase() === 'package' || i.category.toLowerCase() === 'tour' || i.category.toLowerCase() === 'honeymoon')
        );

        // Build a set of ALL exact used prefixes: "A", "A 2", "A 3", "B", etc.
        const usedTitles = new Set();
        packageItems.forEach(i => {
            // Match "Paket A", "Paket A 2", "Paket B 3" etc. (case-insensitive)
            const m = (i.title || '').match(/paket\s+([a-z])(\s+(\d+))?/i);
            if (m) {
                const letter = m[1].toUpperCase();
                const num = m[3] ? parseInt(m[3]) : 1;
                usedTitles.add(`${letter}-${num}`);
            }
        });

        // Try each letter, and for each letter try variant numbers 1, 2, 3...
        for (let code = 65; code <= 90; code++) {
            const letter = String.fromCharCode(code);
            for (let num = 1; num <= 99; num++) {
                if (!usedTitles.has(`${letter}-${num}`)) {
                    // Return title string
                    return num === 1 ? `Paket ${letter} ` : `Paket ${letter} ${num} `;
                }
            }
        }
        return null;
    } catch (e) { return null; }
};

// Auto-fill title when category = package (for new items only)
const autoFillPackageTitle = async () => {
    if (idInput.value) return; // skip if editing existing item
    if (categoryInput.value === 'package' || categoryInput.value === 'tour' || categoryInput.value === 'honeymoon') {
        const suggestedTitle = await getNextPackageTitle();
        if (suggestedTitle && !titleInput.value) {
            titleInput.value = suggestedTitle;
            titleInput.focus();
            // Move cursor to end
            const len = titleInput.value.length;
            titleInput.setSelectionRange(len, len);
        }
    }
};

// Modal handlers
const openModal = async () => {
    modal.classList.add("active");
    toggleCarPriceVisibility();
    // If opening for new item and category is already 'tour', auto-fill title
    await autoFillPackageTitle();
};

categoryInput.addEventListener('change', () => {
    autoFillPackageTitle();
    toggleCarPriceVisibility();
    if (categoryInput.value === 'tour' || categoryInput.value === 'honeymoon' || categoryInput.value === 'package') {
        titleQuickSelect.style.display = 'flex';
    } else {
        titleQuickSelect.style.display = 'none';
    }
});

// Setup quick select badges
document.querySelectorAll('.btn-quick-title').forEach(btn => {
    btn.addEventListener('click', (e) => {
        const prefix = e.target.innerText;
        let currentTitle = titleInput.value.replace(/^Paket [A-Z](\s+)?/i, '').trim();
        titleInput.value = `${prefix} ${currentTitle}`.trim();
        titleInput.focus();
    });
});

window.openDroneModal = () => {
    document.getElementById("drone-form").reset();
    document.getElementById("drone-id").value = "";
    document.getElementById("drone-modal").classList.add("active");
};
const closeModal = () => { 
    modal.classList.remove("active");
    form.reset();
    idInput.value = "";
    if(isParentInput) isParentInput.checked = false;
    if(parentIdInput) parentIdInput.value = "";
    if(priceWithDriverInput) priceWithDriverInput.value = "";
    orderInput.value = "0";
    termsCategoryInput.value = "default";
    termsCustomGroup.style.display = "none";
    modalTitle.textContent = "Add New Item";
    // Reset transfer matrix
    transferMatrixData.areas = [];
    transferMatrixData.vehicles = ['Avanza Grand/FL', 'New Avanza', 'Innova Reborn', 'Hiace Komuter', 'Hiace Premio'];
    toggleTransferMatrixVisibility();
    toggleCarPriceVisibility();
};

addBtn.addEventListener("click", openModal);
closeModalBtn.addEventListener("click", closeModal);
modal.addEventListener("click", (e) => {
    if(e.target === modal) closeModal();
});
termsCategoryInput.addEventListener("change", (e) => {
    if (e.target.value === "custom") {
        termsCustomGroup.style.display = "block";
    } else {
        termsCustomGroup.style.display = "none";
    }
});

// Booking Modal Handlers
const bookingModal = document.getElementById("booking-modal");
const openBookingModal = async () => {
    // Populate items in select
    try {
        const response = await fetch(`${API_URL}/items`);
        const items = await response.json();
        const select = document.getElementById("booking-item-name");
        select.innerHTML = '<option value="">Pilih Item...</option>' + 
            items.map(i => `<option value="${i.title}">${i.title}</option>`).join('');
    } catch (e) {
        console.error("Failed to load items for booking modal", e);
    }
    bookingModal.classList.add("active");
};
const closeBookingModal = () => {
    bookingModal.classList.remove("active");
    document.getElementById("booking-form").reset();
};
document.getElementById("add-booking-btn").addEventListener("click", openBookingModal);
document.getElementById("close-booking-modal").addEventListener("click", closeBookingModal);
bookingModal.addEventListener("click", (e) => {
    if(e.target === bookingModal) closeBookingModal();
});

// Form Submission (Create / Update Item)
form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!authToken) return Swal.fire({icon: 'info', title: 'Pemberitahuan', text: "Anda harus login!", confirmButtonColor: '#22c55e'});
    
    let finalTerms = "";
    if (termsCategoryInput.value === 'custom') {
        finalTerms = termsInput.value;
    } else if (termsCategoryInput.value === 'default') {
        if (categoryInput.value === 'motorcycle') finalTerms = DEFAULT_MOTOR_TERMS;
        else if (categoryInput.value === 'car') finalTerms = DEFAULT_CAR_TERMS;
    }
    
    const itemData = {
        title: titleInput.value,
        description: descriptionInput.value,
        category: categoryInput.value,
        isParent: isParentInput ? isParentInput.checked : false,
        parentId: (parentIdInput && parentIdInput.value) ? parentIdInput.value : null,
        order: parseInt(orderInput.value) || 0,
        price: priceInput.value.replace(/\./g, ''), // Strip dots before saving
        priceWithDriver: (priceWithDriverInput && priceWithDriverInput.value) ? priceWithDriverInput.value.replace(/\./g, '') : null,
        imageUrl: imageInput.value,
        droneVideoUrl: droneVideoInput.value,
        packageType: packageTypeInput.value,
        duration: durationInput.value,
        itinerary: itineraryInput.value,
        include: includeInput.value,
        exclude: excludeInput.value,
        transmission: transmissionInput.value,
        driverOptions: driverOptionsInput.value,
        seats: seatsInput.value,
        terms: finalTerms
    };
    
    // Include transfer matrix data if category is transfer
    if (categoryInput.value === 'transfer') {
        itemData.transferMatrix = transferMatrixData.areas;
        itemData.transferVehicles = transferMatrixData.vehicles;
    }
    
    const itemId = idInput.value;
    const method = itemId ? "PUT" : "POST";
    const url = itemId ? `${API_URL}/items/${itemId}` : `${API_URL}/items`;
    
    Swal.fire({title: 'Menyimpan...', allowOutsideClick: false, didOpen: () => {Swal.showLoading()}});
    
    try {
        const response = await fetch(url, {
            method,
            headers: getAuthHeaders(),
            body: JSON.stringify(itemData)
        });
        
        if (response.ok) {
            closeModal();
            fetchAdminItems();
            Swal.fire({icon: 'success', title: 'Berhasil', text: "Item berhasil disimpan!", confirmButtonColor: '#22c55e'});
        } else {
            const err = await response.json();
            Swal.fire({icon: 'info', title: 'Pemberitahuan', text: "Gagal: " + (err.error || err.message), confirmButtonColor: '#22c55e'});
        }
    } catch (error) {
        console.error("Error saving item:", error);
        Swal.fire({icon: 'info', title: 'Pemberitahuan', text: "Error saving item", confirmButtonColor: '#22c55e'});
    }
});

// Handle Drone Form Submit
document.getElementById("drone-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    
    const id = document.getElementById("drone-id").value;
    const title = document.getElementById("drone-title").value;
    const date = document.getElementById("drone-date").value;
    const description = document.getElementById("drone-description").value;
    const videoUrl = document.getElementById("drone-video-url").value;
    
    const itemData = {
        category: "Drone",
        title: title,
        date: date, // Custom date field
        description: description,
        droneVideoUrl: videoUrl,
        imageUrl: "", // Not used
        price: "0",   // Not used, but kept for schema compatibility
    };
    
    Swal.fire({title: 'Menyimpan Video Drone...', allowOutsideClick: false, didOpen: () => {Swal.showLoading()}});
    
    try {
        const url = id ? `${API_URL}/items/${id}` : `${API_URL}/items`;
        const method = id ? "PUT" : "POST";
        
        const response = await fetch(url, {
            method: method,
            headers: getAuthHeaders(),
            body: JSON.stringify(itemData)
        });
        
        if (response.ok) {
            document.getElementById("drone-modal").classList.remove("active");
            fetchAdminItems(); // Refresh the main table
            Swal.fire({icon: 'success', title: 'Berhasil', text: "Video drone berhasil disimpan!", confirmButtonColor: '#22c55e'});
        } else {
            const err = await response.json();
            Swal.fire({icon: 'error', title: 'Gagal', text: "Gagal menyimpan video drone: " + (err.error || err.message), confirmButtonColor: '#22c55e'});
        }
    } catch (error) {
        console.error("Error saving drone video:", error);
        Swal.fire({icon: 'error', title: 'Gagal', text: "Terjadi kesalahan saat menyimpan video", confirmButtonColor: '#22c55e'});
    }
});

// Form Submission (Manual Booking)
document.getElementById("booking-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!authToken) return Swal.fire({icon: 'info', title: 'Pemberitahuan', text: "Anda harus login!", confirmButtonColor: '#22c55e'});
    
    const bookingData = {
        itemId: "manual", // We don't have itemId easily available here, so we use "manual" or generate one. The schema uses itemName.
        itemName: document.getElementById("booking-item-name").value,
        customerName: document.getElementById("booking-customer").value || "Booking Manual",
        phone: document.getElementById("booking-phone").value || "-",
        startDate: document.getElementById("booking-start").value,
        endDate: document.getElementById("booking-end").value,
        status: "PAID",
        transactionId: "MANUAL-" + Math.floor(Math.random() * 10000)
    };
    
    Swal.fire({title: 'Menyimpan...', allowOutsideClick: false, didOpen: () => {Swal.showLoading()}});
    
    try {
        const response = await fetch(`${API_URL}/bookings`, {
            method: "POST",
            headers: getAuthHeaders(),
            body: JSON.stringify(bookingData)
        });
        
        if (response.ok) {
            closeBookingModal();
            fetchAdminBookings();
            Swal.fire({icon: 'info', title: 'Pemberitahuan', text: "Jadwal manual berhasil ditambahkan!", confirmButtonColor: '#22c55e'});
        } else {
            const err = await response.json();
            Swal.fire({icon: 'info', title: 'Pemberitahuan', text: "Gagal: " + (err.error || err.message), confirmButtonColor: '#22c55e'});
        }
    } catch (error) {
        console.error("Error saving manual booking:", error);
        Swal.fire({icon: 'info', title: 'Pemberitahuan', text: "Error saving manual booking", confirmButtonColor: '#22c55e'});
    }
});

// Edit & Delete Handlers (Attached to window for inline onclick)
window.editItem = async (id) => {
    try {
        const response = await fetch(`${API_URL}/items/${id}`);
        const item = await response.json();
        
        if (item.category === 'Drone') {
            document.getElementById('drone-id').value = item.id;
            document.getElementById('drone-title').value = item.title;
            document.getElementById('drone-date').value = item.date || "";
            document.getElementById('drone-description').value = item.description || "";
            document.getElementById('drone-video-url').value = item.droneVideoUrl || "";
            document.getElementById('drone-modal').classList.add('active');
            return;
        }

        idInput.value = item.id;
        
        let titleStr = item.title || "";
        if (item.category === 'tour' || item.category === 'honeymoon' || item.category === 'package') {
            titleQuickSelect.style.display = 'flex';
        } else {
            titleQuickSelect.style.display = 'none';
        }
        titleInput.value = titleStr;

        orderInput.value = item.order || 0;
        descriptionInput.value = item.description;
        categoryInput.value = item.category;
        if(isParentInput) isParentInput.checked = !!item.isParent;
        if(parentIdInput) parentIdInput.value = item.parentId || "";
        
        // Format price with dots for display in form
        if (item.price !== undefined && item.price !== null && item.price !== '') {
            const rawP = item.price.toString().replace(/\D/g, '');
            priceInput.value = rawP ? parseInt(rawP, 10).toLocaleString('id-ID') : '0';
        } else {
            priceInput.value = "";
        }

        if (priceWithDriverInput) {
            if (item.priceWithDriver !== undefined && item.priceWithDriver !== null && item.priceWithDriver !== '') {
                const rawD = item.priceWithDriver.toString().replace(/\D/g, '');
                priceWithDriverInput.value = rawD ? parseInt(rawD, 10).toLocaleString('id-ID') : '0';
            } else {
                priceWithDriverInput.value = "";
            }
        }
        toggleCarPriceVisibility();
        
        imageInput.value = item.imageUrl || "";
        droneVideoInput.value = item.droneVideoUrl || "";
        packageTypeInput.value = item.packageType || "";
        durationInput.value = item.duration || "";
        itineraryInput.value = item.itinerary || "";
        includeInput.value = item.include || "";
        excludeInput.value = item.exclude || "";
        transmissionInput.value = item.transmission || "";
        driverOptionsInput.value = item.driverOptions || "";
        seatsInput.value = item.seats || "";
        
        // Load transfer matrix if available
        if (item.category === 'transfer' && item.transferMatrix && item.transferMatrix.length > 0) {
            transferMatrixData.areas = item.transferMatrix;
            transferMatrixData.vehicles = item.transferVehicles || ['Avanza Grand/FL', 'New Avanza', 'Innova Reborn', 'Hiace Komuter', 'Hiace Premio'];
        } else {
            transferMatrixData.areas = [];
            transferMatrixData.vehicles = ['Avanza Grand/FL', 'New Avanza', 'Innova Reborn', 'Hiace Komuter', 'Hiace Premio'];
        }
        toggleTransferMatrixVisibility();
        
        if (!item.terms || item.terms.trim() === "") {
            termsCategoryInput.value = "none";
            termsInput.value = "";
            termsCustomGroup.style.display = "none";
        } else if (item.terms === DEFAULT_CAR_TERMS || item.terms === DEFAULT_MOTOR_TERMS) {
            termsCategoryInput.value = "default";
            termsInput.value = "";
            termsCustomGroup.style.display = "none";
        } else {
            termsCategoryInput.value = "custom";
            termsInput.value = item.terms;
            termsCustomGroup.style.display = "block";
        }
        
        modalTitle.textContent = "Edit Item";
        openModal();
    } catch (error) {
        console.error("Error fetching item details:", error);
    }
};

window.deleteItem = async (id) => {
    if (!authToken) return Swal.fire({icon: 'info', title: 'Pemberitahuan', text: "Anda harus login!", confirmButtonColor: '#22c55e'});
    
    Swal.fire({
        title: 'Hapus Item?',
        text: "Apakah Anda yakin ingin menghapus item ini?",
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#d33',
        cancelButtonColor: '#64748b',
        confirmButtonText: 'Ya, Hapus!',
        cancelButtonText: 'Batal'
    }).then(async (result) => {
        if (result.isConfirmed) {
            try {
                const res = await fetch(`${API_URL}/items/${id}`, { 
                    method: "DELETE",
                    headers: getAuthHeaders()
                });
                if (!res.ok) throw new Error("Delete failed");
                fetchAdminItems();
                Swal.fire({icon: 'success', title: 'Terhapus!', text: 'Item berhasil dihapus.', confirmButtonColor: '#22c55e'});
            } catch (error) {
                console.error("Error deleting item:", error);
                Swal.fire({icon: 'error', title: 'Gagal', text: "Error deleting item", confirmButtonColor: '#22c55e'});
            }
        }
    });
};

// Stats & Bookings logic
window.showTab = (tab) => {
    // Simpan tab aktif di sessionStorage agar saat auto-refresh tidak mental ke tab awal
    sessionStorage.setItem('admin_active_tab', tab);

    document.querySelectorAll(".sidebar-menu a").forEach(el => el.classList.remove("active"));
    
    try {
        if (window.event && window.event.currentTarget) {
            window.event.currentTarget.classList.add("active");
        } else {
            const link = document.querySelector(`.sidebar-menu a[onclick*="showTab('${tab}')"]`);
            if (link) link.classList.add("active");
        }
    } catch(e) {}
    
    document.querySelector('.admin-sidebar')?.classList.remove('active');
    
    const sectionsToHide = [
        "items-section", "stats-section", "analytics-section", "ai-chats-section",
        "ai-knowledge-section", "bookings-section", "orders-section", 
        "web-bookings-section", "gallery-section", "reviews-section",
        "item-reviews-section", "promos-section", "blogs-section",
        "withdrawal-section", "reports-section",
        "settings-section", "users-section", "login-logs-section", "drivers-section", "cron-section"
    ];
    sectionsToHide.forEach(id => {
        const el = document.getElementById(id);
        if (el) el.style.display = "none";
    });

    const btnsToHide = [
        "guide-item-btn", "add-item-btn", "add-booking-btn", "add-gallery-btn",
        "add-driver-btn", "add-promo-btn", "add-blog-btn"
    ];
    btnsToHide.forEach(id => {
        const el = document.getElementById(id);
        if (el) el.style.display = "none";
    });
    
    if (tab === "items") {
        document.getElementById("items-section").style.display = "block";
        document.getElementById("guide-item-btn").style.display = "inline-block";
        document.getElementById("add-item-btn").style.display = "inline-block";
    } else if (tab === "bookings") {
        document.getElementById("bookings-section").style.display = "block";
        document.getElementById("add-booking-btn").style.display = "inline-block";
        fetchAdminBookings();
    } else if (tab === "orders") {
        document.getElementById("orders-section").style.display = "block";
        fetchAdminBookings();
    } else if (tab === "web-bookings") {
        document.getElementById("web-bookings-section").style.display = "block";
        fetchAdminBookings();
    } else if (tab === "stats") {
        document.getElementById("stats-section").style.display = "block";
        fetchAdminStats();
    } else if (tab === "analytics") {
        const analyticsSection = document.getElementById("analytics-section");
        if (analyticsSection) {
            analyticsSection.style.display = "block";
            fetchVisitorAnalytics();
        }
    } else if (tab === "ai-chats") {
        if (sessionStorage.getItem('ai_chats_unlocked') !== 'true') {
            window.promptAiChatsAuth();
            return;
        }
        const aiChatsSection = document.getElementById("ai-chats-section");
        if (aiChatsSection) {
            aiChatsSection.style.display = "block";
            fetchAdminAiChats();
        }
    } else if (tab === "ai-knowledge") {
        const aiKnowledgeSection = document.getElementById("ai-knowledge-section");
        if (aiKnowledgeSection) {
            aiKnowledgeSection.style.display = "block";
            fetchAiKnowledgeBase();
        }
    } else if (tab === "reports") {
        const reportsSection = document.getElementById("reports-section");
        if (reportsSection) {
            reportsSection.style.display = "block";
            fetchAdminReports();
        }
    } else if (tab === "gallery") {
        document.getElementById("gallery-section").style.display = "block";
        document.getElementById("add-gallery-btn").style.display = "inline-block";
        fetchAdminGallery();
    } else if (tab === "reviews") {
        const reviewsSection = document.getElementById("reviews-section");
        if (reviewsSection) reviewsSection.style.display = "block";
        fetchAdminReviews();
        loadGmapsSyncStatus(); // auto-load status panel
    } else if (tab === "item-reviews") {
        const itemReviewsSection = document.getElementById("item-reviews-section");
        if (itemReviewsSection) itemReviewsSection.style.display = "block";
        fetchAdminItemReviews();
    } else if (tab === "promos") {
          const promosSection = document.getElementById("promos-section");
          if (promosSection) promosSection.style.display = "block";
          const addPromoBtn = document.getElementById("add-promo-btn");
          if (addPromoBtn) addPromoBtn.style.display = "inline-block";
          if (typeof loadPromos === 'function') loadPromos();
      } else if (tab === "blogs") {
          const blogsSection = document.getElementById("blogs-section");
          if (blogsSection) blogsSection.style.display = "block";
          const addBlogBtn = document.getElementById("add-blog-btn");
          if (addBlogBtn) addBlogBtn.style.display = "inline-block";
          if (typeof loadBlogs === 'function') loadBlogs();
      } else if (tab === "withdrawals") {
        document.getElementById("withdrawal-section").style.display = "block";
        fetchWithdrawals();
    } else if (tab === "drivers") {
        document.getElementById("drivers-section").style.display = "block";
        document.getElementById("add-driver-btn").style.display = "inline-block";
        fetchAdminDrivers();
    } else if (tab === "settings") {
        document.getElementById("settings-section").style.display = "block";
        fetchGlobalSettings();
    } else if (tab === "users") {
        const usersSection = document.getElementById("users-section");
        if (usersSection) usersSection.style.display = "block";
        fetchAdminUsers();
    } else if (tab === "login-logs") {
        const loginLogsSection = document.getElementById("login-logs-section");
        if (loginLogsSection) loginLogsSection.style.display = "block";
        fetchLoginLogs();
    } else if (tab === "cron") {
        const cronSection = document.getElementById("cron-section");
        if (cronSection) cronSection.style.display = "block";
        fetchAdminCronJobs();
    }
};

// ═══════════════════════════════════════════════════════
// AI Google Maps Review Sync
// ═══════════════════════════════════════════════════════
window.loadGmapsSyncStatus = async function() {
    try {
        const resp = await fetch(`${API_URL}/gmaps-sync/status`, { headers: getAuthHeaders() });
        if (!resp.ok) return;
        const data = await resp.json();

        // Isi input URL dari localStorage jika ada
        const savedUrl = localStorage.getItem('gmaps_maps_url') || '';
        const urlInput = document.getElementById('gmaps-url-input');
        if (urlInput && savedUrl) urlInput.value = savedUrl;

        // Badge konfigurasi
        const badge = document.getElementById('gmaps-configured-badge');
        if (badge) {
            if (data.configured || savedUrl) {
                badge.textContent = '✅ Siap Digunakan';
                badge.style.background = '#10b981';
            } else {
                badge.textContent = '⚙️ URL Belum Diset';
                badge.style.background = '#ef4444';
            }
        }

        // Cards
        const ratingEl = document.getElementById('gmaps-overall-rating');
        const totalEl  = document.getElementById('gmaps-total-ratings');
        const addedEl  = document.getElementById('gmaps-last-added');
        const syncEl   = document.getElementById('gmaps-last-sync-time');

        if (ratingEl) ratingEl.textContent = data.overallRating ? `${data.overallRating} ⭐` : '—';
        if (totalEl)  totalEl.textContent  = data.totalRatings  ? data.totalRatings.toLocaleString('id-ID') : '—';
        if (addedEl)  addedEl.textContent  = data.lastAdded != null ? data.lastAdded : '—';
        if (syncEl) {
            if (data.lastSync) {
                const d = new Date(data.lastSync);
                syncEl.innerHTML = d.toLocaleDateString('id-ID', { day:'numeric', month:'short' })
                    + '<br>' + d.toLocaleTimeString('id-ID', { hour:'2-digit', minute:'2-digit' });
            } else {
                syncEl.innerHTML = 'Belum<br>pernah';
            }
        }
    } catch(e) {
        console.warn('[GMaps Sync] Status load error:', e.message);
    }
};

window.saveGmapsUrl = function() {
    const urlInput = document.getElementById('gmaps-url-input');
    const url = urlInput?.value?.trim();
    if (!url) { Swal.fire({ icon: 'warning', title: 'URL kosong!', text: 'Masukkan URL Google Maps bisnis kamu dulu.' }); return; }
    localStorage.setItem('gmaps_maps_url', url);
    const badge = document.getElementById('gmaps-configured-badge');
    if (badge) { badge.textContent = '✅ Siap Digunakan'; badge.style.background = '#10b981'; }
    Swal.fire({ icon: 'success', title: 'URL Disimpan!', text: 'URL Google Maps berhasil disimpan. Sekarang klik "Sync Sekarang".', timer: 2500, showConfirmButton: false });
};


window.runGmapsSync = async function() {
    const btn = document.getElementById('gmaps-sync-btn');
    const resultArea = document.getElementById('gmaps-result-area');
    if (btn) { btn.disabled = true; btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Sedang Sync...'; }
    if (resultArea) { resultArea.style.display = 'none'; resultArea.innerHTML = ''; }

    // Ambil URL dari input atau localStorage
    const urlInput = document.getElementById('gmaps-url-input');
    const mapsUrl = urlInput?.value?.trim() || localStorage.getItem('gmaps_maps_url') || '';
    if (!mapsUrl) {
        Swal.fire({ icon: 'warning', title: 'URL Belum Diisi', text: 'Masukkan URL Google Maps bisnis kamu di kolom di atas dulu, lalu klik Simpan.' });
        if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-rotate"></i> Sync Sekarang'; }
        return;
    }

    try {
        const resp = await fetch(`${API_URL}/gmaps-sync/run`, {
            method: 'POST',
            headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
            body: JSON.stringify({ mapsUrl })
        });
        
        let data;
        const ct = resp.headers.get('content-type') || '';
        if (ct.includes('application/json')) {
            data = await resp.json();
        } else {
            const txt = await resp.text();
            throw new Error(txt || `Server error (${resp.status})`);
        }

        if (!resp.ok) throw new Error(data.message || 'Gagal sync');

        // Tampilkan hasil
        if (resultArea) {
            resultArea.style.display = 'block';
            const isSuccess = data.addedCount > 0;
            let reviewsHtml = '';
            const list = data.addedReviews || data.reviews || [];
            if (list.length > 0) {
                reviewsHtml = '<div style="margin-top:10px">' +
                    list.map(r => `
                        <div style="display:flex;align-items:flex-start;gap:10px;padding:8px;background:rgba(255,255,255,0.05);border-radius:8px;margin-bottom:6px">
                            <img src="${r.photoUrl || r.profile_photo_url || 'https://ui-avatars.com/api/?name='+encodeURIComponent(r.name || r.author_name || 'U')+'&background=4285F4&color=fff&size=32'}" 
                                 style="width:32px;height:32px;border-radius:50%;object-fit:cover;flex-shrink:0" onerror="this.src='https://ui-avatars.com/api/?name=G&background=4285F4&color=fff&size=32'">
                            <div style="flex:1;min-width:0">
                                <div style="color:#fff;font-weight:600;font-size:0.82rem">${r.name || r.author_name} <span style="color:#fbbf24">${'⭐'.repeat(r.rating || 5)}</span></div>
                                <div style="color:rgba(255,255,255,0.55);font-size:0.78rem;margin-top:2px">${r.comment || r.text || '<em>Tanpa teks</em>'}</div>
                            </div>
                        </div>
                    `).join('') + '</div>';
            }
            resultArea.innerHTML = `
                <div style="
                    background: ${isSuccess ? 'rgba(52,211,153,0.15)' : 'rgba(251,191,36,0.15)'};
                    border: 1px solid ${isSuccess ? 'rgba(52,211,153,0.4)' : 'rgba(251,191,36,0.4)'};
                    border-radius: 10px; padding: 14px;
                ">
                    <p style="color:${isSuccess ? '#34d399' : '#fbbf24'};font-weight:600;margin:0 0 4px;font-size:0.9rem">${data.message}</p>
                    ${data.placeName ? `<p style="color:rgba(255,255,255,0.5);font-size:0.78rem;margin:0">📍 ${data.placeName} &bull; ⭐ ${data.overallRating} (${(data.totalRatings||0).toLocaleString('id-ID')} ulasan)</p>` : ''}
                    ${reviewsHtml}
                </div>`;
        }

        // Refresh status cards
        await loadGmapsSyncStatus();
        // Refresh table ulasan
        fetchAdminReviews();

        Swal.fire({ icon: 'success', title: 'Sync Berhasil!', text: data.message, timer: 3000, showConfirmButton: false });
    } catch(e) {
        if (resultArea) {
            resultArea.style.display = 'block';
            resultArea.innerHTML = `<div style="background:rgba(239,68,68,0.15);border:1px solid rgba(239,68,68,0.4);border-radius:10px;padding:14px">
                <p style="color:#f87171;font-weight:600;margin:0">❌ Error: ${e.message}</p>
            </div>`;
        }
        Swal.fire({ icon: 'error', title: 'Gagal Sync', text: e.message });
    } finally {
        if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-rotate"></i> Sync Sekarang'; }
    }
};

window.previewGmapsReviews = async function() {
    const btn = document.getElementById('gmaps-preview-btn');
    const resultArea = document.getElementById('gmaps-result-area');
    if (btn) { btn.disabled = true; btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Mengambil...'; }
    if (resultArea) { resultArea.style.display = 'none'; resultArea.innerHTML = ''; }

    const urlInput = document.getElementById('gmaps-url-input');
    const mapsUrl = urlInput?.value?.trim() || localStorage.getItem('gmaps_maps_url') || '';

    try {
        const resp = await fetch(`${API_URL}/gmaps-sync/preview`, {
            method: 'POST',
            headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
            body: JSON.stringify({ mapsUrl })
        });
        let data;
        const ct = resp.headers.get('content-type') || '';
        if (ct.includes('application/json')) {
            data = await resp.json();
        } else {
            const txt = await resp.text();
            throw new Error(txt || `Server error (${resp.status})`);
        }
        if (!resp.ok) throw new Error(data.message || 'Gagal preview');

        if (resultArea) {
            resultArea.style.display = 'block';
            const reviewsHtml = (data.reviews || []).map(r => `
                <div style="display:flex;align-items:flex-start;gap:10px;padding:8px;background:rgba(255,255,255,0.05);border-radius:8px;margin-bottom:6px">
                    <img src="${r.profile_photo_url || 'https://ui-avatars.com/api/?name='+encodeURIComponent(r.author_name)+'&background=4285F4&color=fff&size=32'}" 
                         style="width:32px;height:32px;border-radius:50%;object-fit:cover;flex-shrink:0" onerror="this.src='https://ui-avatars.com/api/?name=G&background=4285F4&color=fff&size=32'">
                    <div style="flex:1;min-width:0">
                        <div style="color:#fff;font-weight:600;font-size:0.82rem">${r.author_name} <span style="color:#fbbf24">${'⭐'.repeat(r.rating)}</span> <span style="color:rgba(255,255,255,0.35);font-size:0.72rem">${r.relative_time_description||''}</span></div>
                        <div style="color:rgba(255,255,255,0.55);font-size:0.78rem;margin-top:2px">${r.text || '<em>Tanpa teks</em>'}</div>
                    </div>
                </div>
            `).join('');

            resultArea.innerHTML = `
                <div style="background:rgba(66,133,244,0.15);border:1px solid rgba(66,133,244,0.35);border-radius:10px;padding:14px">
                    <p style="color:#60a5fa;font-weight:600;margin:0 0 8px;font-size:0.9rem">👁️ Preview: ${data.reviews.length} ulasan terbaru dari Google Maps</p>
                    <p style="color:rgba(255,255,255,0.45);font-size:0.78rem;margin:0 0 10px">📍 ${data.placeName} &bull; ⭐ ${data.overallRating} (${(data.totalRatings||0).toLocaleString('id-ID')} total ulasan)</p>
                    ${reviewsHtml}
                    <p style="color:rgba(255,255,255,0.35);font-size:0.75rem;margin:8px 0 0">⚠️ Ini hanya preview. Klik "Sync Sekarang" untuk menyimpan ulasan baru ke website.</p>
                </div>`;
        }
    } catch(e) {
        if (resultArea) {
            resultArea.style.display = 'block';
            resultArea.innerHTML = `<div style="background:rgba(239,68,68,0.15);border:1px solid rgba(239,68,68,0.4);border-radius:10px;padding:14px">
                <p style="color:#f87171;font-weight:600;margin:0">❌ Error: ${e.message}</p>
            </div>`;
        }
    } finally {
        if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-eye"></i> Preview Google Maps'; }
    }
};

// --- CRON JOBS LOGIC ---
const fetchAdminCronJobs = async () => {
    const tableBody = document.getElementById("cron-jobs-table");
    if (!tableBody) return;
    tableBody.innerHTML = '<tr><td colspan="7" class="text-center">Memuat daftar cron jobs...</td></tr>';
    
    try {
        const response = await fetch(`${API_URL}/cron/jobs`, { headers: getAuthHeaders() });
        const text = await response.text();
        
        let data;
        try {
            data = JSON.parse(text);
        } catch (e) {
            throw new Error(`Server returned non-JSON response: ${text.substring(0, 100)}`);
        }
        
        if (!response.ok) throw new Error(data.error || 'Failed to load cron jobs');
        
        if (!data.jobs || data.jobs.length === 0) {
            tableBody.innerHTML = '<tr><td colspan="7" class="text-center">Belum ada tugas otomatis.</td></tr>';
            return;
        }
        
        tableBody.innerHTML = data.jobs.map(job => {
            const lastStatusBadge = job.lastStatus === 1 ? '<span style="color:#10b981; font-weight:bold;">SUKSES</span>' : 
                                   job.lastStatus === 0 ? '<span style="color:#64748b;">BELUM JALAN</span>' : 
                                   '<span style="color:#ef4444; font-weight:bold;">ERROR</span>';
            const statusBadge = job.enabled ? '<span style="background:#dcfce7; color:#166534; padding:3px 8px; border-radius:4px; font-size:0.8rem;">Aktif</span>' : '<span style="background:#fee2e2; color:#991b1b; padding:3px 8px; border-radius:4px; font-size:0.8rem;">Nonaktif</span>';
            
            const nextExec = job.nextExecution ? new Date(job.nextExecution * 1000).toLocaleString('id-ID') : '-';
            
            return `
            <tr>
                <td><strong>${job.title || 'Untitled'}</strong><br><small style="color:#64748b;">ID: ${job.jobId}</small></td>
                <td style="max-width:200px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;" title="${job.url}">
                    <a href="${job.url}" target="_blank" style="color:var(--primary-blue); font-size:0.85rem;"><i class="fa-solid fa-link"></i> ${job.url}</a>
                </td>
                <td style="font-size:0.85rem;">Terjadwal</td>
                <td>${lastStatusBadge}</td>
                <td style="font-size:0.85rem;">${nextExec}</td>
                <td>${statusBadge}</td>
                <td>
                    <button class="btn btn-outline" style="border-color:#3b82f6; color:#3b82f6; padding:4px 8px; font-size:0.8rem; margin-right:5px;" onclick="viewCronLog(${job.jobId})"><i class="fa-solid fa-file-lines"></i> Lihat Log</button>
                    <button class="btn btn-outline" style="border-color:${job.enabled ? '#ef4444' : '#10b981'}; color:${job.enabled ? '#ef4444' : '#10b981'}; padding:4px 8px; font-size:0.8rem;" onclick="toggleCronJob(${job.jobId}, ${!job.enabled})">${job.enabled ? '<i class="fa-solid fa-pause"></i> Matikan' : '<i class="fa-solid fa-play"></i> Aktifkan'}</button>
                </td>
            </tr>
            `;
        }).join('');
        
    } catch (error) {
        console.error(error);
        tableBody.innerHTML = `<tr><td colspan="7" class="text-center" style="color:red;">Error: ${error.message}</td></tr>`;
    }
};

window.viewCronLog = async (jobId) => {
    const tableBody = document.getElementById("cron-history-table");
    if (!tableBody) return;
    tableBody.innerHTML = '<tr><td colspan="5" class="text-center">Memuat riwayat eksekusi...</td></tr>';
    
    try {
        const response = await fetch(`${API_URL}/cron/jobs/${jobId}/history`, { headers: getAuthHeaders() });
        const data = await response.json();
        
        if (!response.ok) throw new Error(data.error || 'Failed to load history');
        
        if (!data.history || data.history.length === 0) {
            tableBody.innerHTML = '<tr><td colspan="5" class="text-center">Belum ada riwayat eksekusi untuk job ini.</td></tr>';
            return;
        }
        
        tableBody.innerHTML = data.history.map(item => {
            const date = new Date(item.date * 1000).toLocaleString('id-ID');
            const resultBadge = item.status === 1 ? '<span style="color:#10b981; font-weight:bold;"><i class="fa-solid fa-check-circle"></i> SUKSES</span>' : 
                               '<span style="color:#ef4444; font-weight:bold;"><i class="fa-solid fa-xmark-circle"></i> ERROR</span>';
            return `
            <tr>
                <td>${date}</td>
                <td style="font-family:monospace; color:#64748b;">${item.identifier}</td>
                <td>${item.duration} ms</td>
                <td><span style="background:#e2e8f0; padding:2px 6px; border-radius:4px;">HTTP ${item.httpStatus}</span></td>
                <td>${resultBadge}</td>
            </tr>
            `;
        }).join('');
        
        // Scroll to history table smoothly
        tableBody.scrollIntoView({ behavior: 'smooth', block: 'center' });
        
    } catch (error) {
        console.error(error);
        tableBody.innerHTML = `<tr><td colspan="5" class="text-center" style="color:red;">Error: ${error.message}</td></tr>`;
    }
};

window.toggleCronJob = async (jobId, enable) => {
    try {
        Swal.fire({ title: 'Menyimpan...', allowOutsideClick: false, didOpen: () => Swal.showLoading() });
        const response = await fetch(`${API_URL}/cron/jobs/${jobId}`, {
            method: 'PATCH',
            headers: getAuthHeaders(),
            body: JSON.stringify({ job: { enabled: enable } })
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Gagal mengubah status');
        
        Swal.fire({ icon: 'success', title: 'Berhasil', text: enable ? 'Job diaktifkan' : 'Job dinonaktifkan', timer: 1500 });
        fetchAdminCronJobs();
    } catch (error) {
        Swal.fire('Error', error.message, 'error');
    }
};


const fetchAdminBookings = async () => {
    const bookingsTableBody = document.getElementById("admin-bookings-table");
    const ordersTableBody = document.getElementById("admin-orders-table");
    const webBookingsTableBody = document.getElementById("admin-web-bookings-table");
    
    try {
        const response = await fetch(`${API_URL}/bookings?_t=${new Date().getTime()}`, {
            headers: getAuthHeaders(),
            cache: 'no-store'
        });
        const allBookings = await response.json();
        
        // Filter
        const manualBookings = allBookings.filter(b => b.transactionId && b.transactionId.startsWith('MANUAL'));
        const webOrders = allBookings.filter(b => b.transactionId && b.transactionId.startsWith('ORD-'));
        window.adminWebOrders = webOrders;
        const webBookings = allBookings.filter(b => !b.transactionId || b.transactionId.startsWith('BKG-'));
        
        window.renderTrafficSourceBadge = (b) => {
            const src = (b.trafficSource || '').trim();
            if (!src) {
                if (b.transactionId && b.transactionId.startsWith('MANUAL')) {
                    return `<span style="display:inline-flex; align-items:center; gap:4px; font-size:0.7rem; font-weight:600; padding:2px 7px; border-radius:12px; background:#e0f2fe; color:#0369a1; border:1px solid #bae6fd;"><i class="fa-solid fa-user-pen"></i> Input Manual</span>`;
                }
                return `<span style="display:inline-flex; align-items:center; gap:4px; font-size:0.7rem; color:#94a3b8;" title="Booking masuk sebelum pelacakan sumber aktif"><i class="fa-regular fa-circle-question"></i> Sumber: -</span>`;
            }

            const lower = src.toLowerCase();
            const refHost = b.trafficDetails?.referrerHost || b.trafficDetails?.referrer || '';
            const tooltip = `Sumber: ${src}${refHost && refHost !== '-' ? ` (${refHost})` : ''}${b.trafficDetails?.landingPage ? `\nLanding: ${b.trafficDetails.landingPage}` : ''}`;

            if (lower.includes('google')) {
                return `<span style="display:inline-flex; align-items:center; gap:4px; font-size:0.72rem; font-weight:700; padding:2px 8px; border-radius:12px; background:#ecfdf5; color:#047857; border:1px solid #a7f3d0;" title="${tooltip}"><i class="fa-brands fa-google" style="color:#059669;"></i> Google Search</span>`;
            }
            if (lower.includes('instagram') || lower.includes('sosmed') || lower.includes('ig')) {
                return `<span style="display:inline-flex; align-items:center; gap:4px; font-size:0.72rem; font-weight:700; padding:2px 8px; border-radius:12px; background:#fdf2f8; color:#be185d; border:1px solid #fbcfe8;" title="${tooltip}"><i class="fa-brands fa-instagram" style="color:#e1306c;"></i> Sosmed (Instagram)</span>`;
            }
            if (lower.includes('tiktok')) {
                return `<span style="display:inline-flex; align-items:center; gap:4px; font-size:0.72rem; font-weight:700; padding:2px 8px; border-radius:12px; background:#0f172a; color:#f8fafc; border:1px solid #334155;" title="${tooltip}"><i class="fa-brands fa-tiktok"></i> TikTok</span>`;
            }
            if (lower.includes('facebook') || lower.includes('fb')) {
                return `<span style="display:inline-flex; align-items:center; gap:4px; font-size:0.72rem; font-weight:700; padding:2px 8px; border-radius:12px; background:#eff6ff; color:#1d4ed8; border:1px solid #bfdbfe;" title="${tooltip}"><i class="fa-brands fa-facebook"></i> Facebook</span>`;
            }
            if (lower.includes('whatsapp') || lower.includes('wa')) {
                return `<span style="display:inline-flex; align-items:center; gap:4px; font-size:0.72rem; font-weight:700; padding:2px 8px; border-radius:12px; background:#f0fdf4; color:#15803d; border:1px solid #bbf7d0;" title="${tooltip}"><i class="fa-brands fa-whatsapp"></i> WhatsApp</span>`;
            }
            if (lower.includes('direct') || lower.includes('langsung')) {
                return `<span style="display:inline-flex; align-items:center; gap:4px; font-size:0.72rem; font-weight:600; padding:2px 8px; border-radius:12px; background:#f1f5f9; color:#475569; border:1px solid #cbd5e1;" title="${tooltip}"><i class="fa-solid fa-compass"></i> Direct / Langsung</span>`;
            }
            return `<span style="display:inline-flex; align-items:center; gap:4px; font-size:0.72rem; font-weight:600; padding:2px 8px; border-radius:12px; background:#f8fafc; color:#334155; border:1px solid #e2e8f0;" title="${tooltip}"><i class="fa-solid fa-arrow-up-right-from-square"></i> ${src}</span>`;
        };

        // Helper renderer
        const renderRows = (bookingsArray, emptyMsg, tableElem) => {
            window.adminRenderRows = window.adminRenderRows || renderRows;
            if (bookingsArray.length === 0) {
                tableElem.innerHTML = `<tr><td colspan="6" class="text-center">${emptyMsg}</td></tr>`;
            } else {
                tableElem.innerHTML = bookingsArray.map(b => {
                    let statusColor = '#64748b';
                    if (b.status === 'PAID') statusColor = 'var(--primary-green)';
                    if (b.status === 'PENDING') statusColor = '#f59e0b';
                    if (b.status === 'PROCESSING') statusColor = '#3b82f6';
                    if (b.status === 'COMPLETED') statusColor = '#10b981';
                    if (b.status === 'KADALUARSA') statusColor = '#ef4444';
                    
                    const trxId = b.transactionId || b.id.substring(0, 8);
                    const orderDateStr = b.createdAt ? new Date(b.createdAt).toLocaleString('id-ID') : '-';
                    const waNumber = b.phone ? b.phone.replace(/[^0-9]/g, '') : '';
                    const cleanWa = waNumber.startsWith('0') ? '62' + waNumber.substring(1) : waNumber;
                    const startDateStr = new Date(b.startDate).toLocaleDateString('id-ID');
                    const pickupText = b.details?.pickup ? `\n📍 *Lokasi Jemput:*\n${b.details.pickup}\n` : '';
                    const dropoffText = b.details?.dropoff ? `\n📍 *Tujuan / Drop-off:*\n${b.details.dropoff}\n` : '';
                    const timeText = b.details?.time ? `\n⏰ *Jam Penjemputan:*\n${b.details.time}\n` : '';
                    const flightText = b.details?.flightNumber ? `\n✈️ *No. Penerbangan:*\n${b.details.flightNumber}\n` : '';
                    const paxText = b.details?.pax ? `\n👥 *Jumlah Peserta:*\n${b.details.pax} Orang\n` : '';
                    const vehicleText = b.details?.vehicle ? `\n🚗 *Pilihan Kendaraan:*\n${b.details.vehicle}\n` : '';
                    const notesText = b.details?.notes ? `\n📝 *Catatan Khusus:*\n${b.details.notes}\n` : '';

                    const waMsg = encodeURIComponent(
`Assalamu'alaikum Wr. Wb. / Selamat ${new Date().getHours() < 11 ? 'Pagi' : new Date().getHours() < 15 ? 'Siang' : new Date().getHours() < 19 ? 'Sore' : 'Malam'}, Bapak/Ibu *${b.customerName}* 🙏

Kami dari *Travel Lombok Airport* ingin menginformasikan detail pesanan Anda berikut ini:

〰〰〰 📋 *DETAIL PESANAN* 〰〰〰

🆔 *ID Transaksi:*
${trxId}

🛎️ *Layanan:*
${b.itemName}

📅 *Tanggal Mulai:*
${startDateStr}
${timeText}${pickupText}${dropoffText}${flightText}${paxText}${vehicleText}${notesText}
〰〰〰〰〰〰〰〰〰〰〰〰〰〰

Apabila Bapak/Ibu memiliki pertanyaan, ingin mengkonfirmasi jadwal, atau ada hal lain yang perlu disampaikan, jangan ragu untuk membalas pesan ini.

Terima kasih telah mempercayakan perjalanan Anda kepada kami. 🌴

Salam hangat,
- *Admin Travel Lombok Airport* -

📞 +62 896-7696-3255 (WhatsApp)
🌐 www.travellombokairport.com`);
                    const assignDriverBtn = `<button class="action-btn btn-edit" onclick="assignDriver('${b.id}')" style="margin-top: 5px; background: var(--primary-green); color: white;"><i class="fa-solid fa-car"></i> Assign Supir</button>`;
                    const meta = window.getItemCategoryMeta(b.itemName);
                    
                    return `
                    <tr>
                        <td style="font-size: 0.85rem; color: #475569; white-space: nowrap;">
                            <i class="fa-regular fa-clock"></i> ${orderDateStr}
                        </td>
                        <td>
                            <strong style="color:var(--primary-blue); font-size: 0.9rem;">${trxId}</strong>
                            <i class="fa-regular fa-copy" onclick="window.copyTextToClipboard('${trxId}', 'ID disalin!')" style="cursor:pointer; color:#94a3b8; transition:color 0.2s; margin-left:4px;" onmouseover="this.style.color='var(--primary-blue)'" onmouseout="this.style.color='#94a3b8'" title="Salin ID"></i>
                            <br><small>${startDateStr} - ${new Date(b.endDate).toLocaleDateString('id-ID')}</small>
                            <div style="margin-top: 5px;">
                                ${window.renderTrafficSourceBadge(b)}
                            </div>
                        </td>
                        <td>
                            <div style="display:inline-flex; align-items:center; gap:4px; font-size:0.7rem; font-weight:700; color:${meta.color}; background:${meta.bgColor}; padding:2px 8px; border-radius:6px; border:1px solid ${meta.borderColor}; margin-bottom:4px;">
                                <i class="fa-solid ${meta.icon}"></i> ${meta.label}
                            </div><br>
                            <strong>${b.itemName}</strong>
                            ${(b.isDp === true || b.isDp === 'true') ? `<span style="background:#f59e0b; color:white; padding:2px 6px; border-radius:4px; font-size:0.7rem; margin-left:5px;">DP</span>` : ''}
                            ${b.details?.pickup ? `<br><small style="color: #64748b; font-size: 0.75rem;"><b>Pickup:</b> ${b.details.pickup}</small>` : ''}
                            ${b.details?.dropoff ? `<br><small style="color: #64748b; font-size: 0.75rem;"><b>Drop-off:</b> ${b.details.dropoff}</small>` : ''}
                            ${b.details?.flightNumber ? `<br><small style="color: #64748b; font-size: 0.75rem;"><b>Flight:</b> ${b.details.flightNumber}</small>` : ''}
                            ${b.details?.pax ? `<br><small style="color: #64748b; font-size: 0.75rem;"><b>Pax:</b> ${b.details.pax}</small>` : ''}
                            ${b.details?.vehicle ? `<br><small style="color: #64748b; font-size: 0.75rem;"><b>Vehicle:</b> ${b.details.vehicle}</small>` : ''}
                            ${b.details?.notes ? `<br><small style="color: #64748b; font-size: 0.75rem;"><b>Notes:</b> ${b.details.notes}</small>` : ''}
                        </td>
                        <td>${b.customerName}<br>
                            <small>
                                <a href="https://wa.me/${cleanWa}?text=${waMsg}" target="_blank" style="color: #10b981; text-decoration: none; font-weight: bold;">
                                    <i class="fa-brands fa-whatsapp"></i> ${b.phone}
                                </a>
                                <br>${assignDriverBtn}
                            </small>
                        </td>
                        <td><span style="background: ${statusColor}; color: white; padding: 4px 8px; border-radius: 4px; font-size: 0.8rem;">${b.status}</span></td>
                        <td>
                            <select onchange="updateOrderStatus('${b.id}', this.value)" style="padding: 4px; border-radius: 4px; font-size: 0.8rem; margin-bottom: 5px;">
                                <option value="">Ubah Status...</option>
                                <option value="PAID">Konfirmasi (PAID)</option>
                                <option value="PENDING">Menunggu (PENDING)</option>
                                <option value="PROCESSING">Sedang Proses</option>
                                <option value="COMPLETED">Close (Selesai)</option>
                            </select>
                            <button class="action-btn btn-delete" onclick="deleteBooking('${b.id}')"><i class="fa-solid fa-trash"></i> Hapus</button>
                        </td>
                    </tr>
                    `;
                }).join('');
            }
        };

        renderRows(manualBookings, "Belum ada jadwal manual.", bookingsTableBody);
        renderRows(webOrders, "Belum ada pesanan web (Paket Tour).", ordersTableBody);
        renderRows(webBookings, "Belum ada booking web (Quick Booking).", webBookingsTableBody);
        
    } catch (error) {
        console.error("Error fetching bookings:", error);
        const bookingsTableBody = document.getElementById("admin-bookings-table");
        const ordersTableBody = document.getElementById("admin-orders-table");
        const webBookingsTableBody = document.getElementById("admin-web-bookings-table");
        if (bookingsTableBody) bookingsTableBody.innerHTML = `<tr><td colspan="5" class="text-center text-danger">Gagal memuat jadwal.</td></tr>`;
        if (ordersTableBody) ordersTableBody.innerHTML = `<tr><td colspan="5" class="text-center text-danger">Gagal memuat pesanan.</td></tr>`;
        if (webBookingsTableBody) webBookingsTableBody.innerHTML = `<tr><td colspan="5" class="text-center text-danger">Gagal memuat booking.</td></tr>`;
    }
};

window.deleteBooking = async (id) => {
    if (!authToken) return Swal.fire({icon: 'info', title: 'Pemberitahuan', text: "Anda harus login!", confirmButtonColor: '#22c55e'});
    
    Swal.fire({
        title: 'Hapus Jadwal?',
        text: "Anda yakin ingin menghapus jadwal ini?",
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#d33',
        cancelButtonColor: '#64748b',
        confirmButtonText: 'Ya, Hapus!',
        cancelButtonText: 'Batal'
    }).then(async (result) => {
        if (result.isConfirmed) {
            try {
                const res = await fetch(`${API_URL}/bookings/${id}`, { 
                    method: "DELETE",
                    headers: getAuthHeaders()
                });
                if (!res.ok) {
                    const errText = await res.text();
                    throw new Error(errText || `Delete failed with status ${res.status}`);
                }
                fetchAdminBookings();
                Swal.fire({icon: 'success', title: 'Terhapus!', text: 'Jadwal berhasil dihapus.', confirmButtonColor: '#22c55e'});
            } catch (error) {
                console.error("Error deleting booking:", error);
                Swal.fire({icon: 'error', title: 'Gagal', text: error.message || 'Error deleting booking', confirmButtonColor: '#22c55e'});
            }
        }
    });
};

window.updateOrderStatus = async (id, status) => {
    if (!authToken) return Swal.fire({icon: 'info', title: 'Pemberitahuan', text: "Anda harus login!", confirmButtonColor: '#22c55e'});
    if (!status) return; // User selected "Ubah Status..."
    
    Swal.fire({
        title: 'Ubah Status',
        text: `Anda yakin ingin mengubah status pesanan ini menjadi ${status}?`,
        icon: 'question',
        showCancelButton: true,
        confirmButtonColor: '#22c55e',
        cancelButtonColor: '#64748b',
        confirmButtonText: 'Ya, Ubah!',
        cancelButtonText: 'Batal'
    }).then(async (result) => {
        if (result.isConfirmed) {
            try {
                const res = await fetch(`${API_URL}/bookings/${id}/status`, { 
                    method: "PUT",
                    headers: getAuthHeaders(),
                    body: JSON.stringify({ status })
                });
                if (!res.ok) throw new Error("Update status failed");
                fetchAdminBookings();
                Swal.fire({icon: 'success', title: 'Berhasil', text: 'Status pesanan telah diubah.', confirmButtonColor: '#22c55e'});
            } catch (error) {
                console.error("Error updating status:", error);
                Swal.fire({icon: 'error', title: 'Gagal', text: "Gagal mengubah status pesanan. Pastikan server backend sudah di-restart.", confirmButtonColor: '#22c55e'});
            }
        } else {
            // Reset dropdown if cancelled
            fetchAdminBookings();
        }
    });
};

const fetchAdminStats = async () => {
    try {
        const res = await fetch(`${API_URL}/stats`);
        const stats = await res.json();
        document.getElementById("stat-customers").value = stats.customers || "500+";
        document.getElementById("stat-fleet").value = stats.fleet || "20+";
        document.getElementById("stat-trips").value = stats.trips || "100+";
        document.getElementById("stat-support").value = stats.support || "24/7";
    } catch (e) {
        console.error(e);
    }
};

window.showAdminTutorial = () => {
    Swal.fire({
        customClass: { popup: 'admin-guide-swal' },
        title: '<div style="text-align:left;"><div style="font-size:0.7rem; font-weight:700; letter-spacing:0.16em; text-transform:uppercase; color:#B87333; margin-bottom:4px;">PANDUAN PANEL ADMIN</div><div style="font-family:\'Playfair Display\',Georgia,serif; color:#131D24; font-size:1.45rem; font-weight:700; line-height:1.2;">Panduan Operasional Workspace</div></div>',
        html: `
            <style>
                .tutorial-grid {
                    display: grid;
                    grid-template-columns: 1fr;
                    gap: 10px;
                    max-height: 58vh;
                    overflow-y: auto;
                    padding-right: 4px;
                }
                @media (min-width: 640px) {
                    .tutorial-grid {
                        grid-template-columns: 1fr 1fr;
                        gap: 12px;
                    }
                }
                .tutorial-card {
                    padding: 14px 15px;
                    border-radius: 10px;
                    background: #FDFBF7;
                    border: 1px solid #E6E0D4;
                    border-left: 3px solid #0B5D4B;
                    text-align: left;
                    display: flex;
                    flex-direction: column;
                }
                .tutorial-card.gold-accent {
                    border-left-color: #B87333;
                }
                .tutorial-card h4 {
                    margin: 0 0 6px 0;
                    font-size: 0.92rem;
                    font-weight: 700;
                    color: #131D24;
                    display: flex;
                    align-items: center;
                    gap: 8px;
                }
                .tutorial-card h4 i { color: #0B5D4B; flex-shrink: 0; }
                .tutorial-card.gold-accent h4 i { color: #B87333; }
                .tutorial-card p {
                    margin: 0;
                    font-size: 0.82rem;
                    line-height: 1.55;
                    color: #52606D;
                }
                .tutorial-grid::-webkit-scrollbar { width: 5px; }
                .tutorial-grid::-webkit-scrollbar-track { background: #F7F4EE; border-radius: 4px; }
                .tutorial-grid::-webkit-scrollbar-thumb { background: #D2C9B8; border-radius: 4px; }
            </style>
            <div style="text-align: left; font-size: 0.86rem; color: #52606D;">
                <p style="margin: 0 0 14px; line-height: 1.5;">Ringkasan fungsi setiap menu di Panel Admin <strong>Travel Lombok Airport</strong>:</p>
                
                <div class="tutorial-grid">
                    <div class="tutorial-card">
                        <h4><i class="fa-solid fa-list"></i> 1. Manage Items &amp; Kalender</h4>
                        <p>Kelola mobil, motor, paket tour, antar-jemput, dan drone. Mobil &amp; motor otomatis terhubung ke <strong>Kalender Ketersediaan Real-Time</strong> anti double-booking.</p>
                    </div>

                    <div class="tutorial-card gold-accent">
                        <h4><i class="fa-solid fa-shopping-cart"></i> 2. Pesanan &amp; Booking Web</h4>
                        <p>Pantau order QRIS/VA/Transfer dan booking rental/airport. Di tab <strong>Booking Web</strong>, tugaskan supir agar order muncul di Portal Supir.</p>
                    </div>

                    <div class="tutorial-card">
                        <h4><i class="fa-solid fa-calendar-alt"></i> 3. Jadwal Manual &amp; Supir</h4>
                        <p>Input order WhatsApp/offline di <strong>Jadwal Manual</strong> agar tanggal kalender ikut terkunci, dan kelola PIN 6 digit supir di <strong>Manajemen Supir</strong>.</p>
                    </div>

                    <div class="tutorial-card gold-accent">
                        <h4><i class="fa-solid fa-tags"></i> 4. Galeri, Blog &amp; Promo</h4>
                        <p>Unggah foto galeri wisata, tulis artikel blog SEO, serta atur kode promo diskon dan kuota pemakaiannya.</p>
                    </div>

                    <div class="tutorial-card">
                        <h4><i class="fa-solid fa-star"></i> 5. Ulasan &amp; Penarikan Dana</h4>
                        <p>Moderasi ulasan web &amp; rating item, cek saldo pendapatan di <strong>Penarikan Dana</strong>, dan pantau grafik statistik pengunjung.</p>
                    </div>

                    <div class="tutorial-card gold-accent">
                        <h4><i class="fa-solid fa-brain"></i> 6. AIRA AI &amp; Automasi Cron</h4>
                        <p>Latih AIRA via <strong>Knowledge Base</strong>, cek laporan AI, dan pantau jadwal <strong>Automasi &amp; Cron</strong> (pengingat H-1 &amp; email ulasan H+1).</p>
                    </div>

                    <div class="tutorial-card">
                        <h4><i class="fa-solid fa-palette"></i> 7. Pengaturan Tema &amp; Ucapan</h4>
                        <p>Aktifkan Maintenance, High Season, <strong>Popup Ucapan Hari Raya</strong>, serta <strong>Mode Tema Website Otomatis</strong> (preset atau upload gambar agar AI baca palet warnanya).</p>
                    </div>

                    <div class="tutorial-card gold-accent">
                        <h4><i class="fa-solid fa-arrows-rotate"></i> 8. Auto-Refresh &amp; Log Keamanan</h4>
                        <p>Gunakan panel <strong>Refresh Otomatis</strong> (1 detik / 2 menit / Manual) di bar atas untuk update real-time tanpa berkedip, dan pantau <strong>Log Aktivitas Login</strong>.</p>
                    </div>
                </div>
            </div>
        `,
        width: 820,
        confirmButtonText: 'Saya Mengerti',
        confirmButtonColor: '#0B5D4B',
        padding: '1.5em',
        background: '#FFFFFF',
        backdrop: 'rgba(16, 33, 38, 0.78)'
    }).then(() => {
        localStorage.setItem('adminTutorialSeen', 'true');
    });
};

window.showManageItemTutorial = () => {
    Swal.fire({
        customClass: { popup: 'admin-guide-swal' },
        title: '<div style="text-align:left;"><div style="font-size:0.7rem; font-weight:700; letter-spacing:0.16em; text-transform:uppercase; color:#B87333; margin-bottom:4px;">PANDUAN MANAGE ITEMS</div><div style="font-family:\'Playfair Display\',Georgia,serif; color:#131D24; font-size:1.45rem; font-weight:700; line-height:1.2;">Cara Kelola Armada, Tour &amp; Harga</div></div>',
        html: `
            <style>
                .item-guide-list {
                    display: grid;
                    grid-template-columns: 1fr;
                    gap: 10px;
                    max-height: 58vh;
                    overflow-y: auto;
                    padding-right: 4px;
                    text-align: left;
                }
                @media (min-width: 640px) {
                    .item-guide-list {
                        grid-template-columns: 1fr 1fr;
                        gap: 12px;
                    }
                }
                .item-guide-card {
                    padding: 14px 15px;
                    border-radius: 10px;
                    background: #FDFBF7;
                    border: 1px solid #E6E0D4;
                    border-left: 3px solid #0B5D4B;
                }
                .item-guide-card.gold { border-left-color: #B87333; }
                .item-guide-card h4 {
                    margin: 0 0 6px;
                    font-size: 0.9rem;
                    font-weight: 700;
                    color: #131D24;
                    display: flex;
                    align-items: center;
                    gap: 8px;
                }
                .item-guide-card h4 i { color: #0B5D4B; flex-shrink: 0; }
                .item-guide-card.gold h4 i { color: #B87333; }
                .item-guide-card p, .item-guide-card ul {
                    margin: 0;
                    font-size: 0.81rem;
                    line-height: 1.55;
                    color: #52606D;
                }
                .item-guide-card ul { padding-left: 16px; margin-top: 4px; }
                .item-guide-list::-webkit-scrollbar { width: 5px; }
                .item-guide-list::-webkit-scrollbar-track { background: #F7F4EE; border-radius: 4px; }
                .item-guide-list::-webkit-scrollbar-thumb { background: #D2C9B8; border-radius: 4px; }
            </style>
            <div style="text-align: left; font-size: 0.86rem; color: #52606D;">
                <p style="margin: 0 0 14px; line-height: 1.5;">Setiap item yang disimpan di <strong>Manage Items</strong> langsung tampil di website utama dan terhubung ke form checkout.</p>
                <div class="item-guide-list">
                    <div class="item-guide-card">
                        <h4><i class="fa-solid fa-wand-magic-sparkles"></i> A. AI Auto-Fill Brosur</h4>
                        <p>Unggah foto brosur/daftar harga lalu tekan <strong>Scan dengan AI</strong>. AI otomatis membaca gambar dan mengisi judul, harga, kategori, fasilitas, hingga matriks rute bandara.</p>
                    </div>

                    <div class="item-guide-card gold">
                        <h4><i class="fa-solid fa-layer-group"></i> B. Kategori &amp; Paket Utama</h4>
                        <ul>
                            <li><strong>car / motorcycle:</strong> Tampil di Sewa Mobil/Motor + aktifkan <strong>Kalender Ketersediaan</strong>.</li>
                            <li><strong>package / transfer / drone:</strong> Tampil di Paket Tour, Antar Jemput, atau Drone.</li>
                            <li>Centang <strong>Paket Utama (Folder)</strong> hanya jika ingin membuat folder induk berisi sub-paket.</li>
                        </ul>
                    </div>

                    <div class="item-guide-card">
                        <h4><i class="fa-solid fa-car-side"></i> C. Tarif Mobil (Lepas Kunci vs Supir)</h4>
                        <p>Untuk kategori mobil tersedia 2 kolom tarif: <strong>Lepas Kunci (24 Jam)</strong> dan <strong>Include Driver (12 Jam + BBM)</strong>. Isi <strong>0</strong> jika salah satu opsi tidak tersedia (misalnya Hiace hanya Include Driver).</p>
                    </div>

                    <div class="item-guide-card gold">
                        <h4><i class="fa-solid fa-route"></i> D. Matriks Harga Airport Transfer</h4>
                        <p>Khusus layanan <strong>Antar Jemput Bandara</strong>, gunakan tabel matriks untuk mengisi tarif per area tujuan (Kuta, Senggigi, Mataram, Bangsal) dan jenis kendaraan.</p>
                    </div>

                    <div class="item-guide-card">
                        <h4><i class="fa-solid fa-list-check"></i> E. Include, Exclude, Itinerary &amp; Syarat</h4>
                        <p>Tulis setiap poin fasilitas, jadwal per hari (<code>DAY 1: ...</code>), dan syarat ketentuan dalam <strong>baris terpisah (Enter)</strong> agar tampil rapi di halaman detail.</p>
                    </div>

                    <div class="item-guide-card gold">
                        <h4><i class="fa-solid fa-image"></i> F. Foto Produk &amp; Kalender Jadwal</h4>
                        <p>Upload foto langsung atau tempel URL gambar dari <strong>Kelola Galeri</strong>. Untuk mobil &amp; motor, tanggal yang sudah di-booking otomatis ditandai <strong>Penuh</strong> di kalender web utama.</p>
                    </div>
                </div>
            </div>
        `,
        width: 820,
        confirmButtonText: 'Siap, Paham',
        confirmButtonColor: '#0B5D4B',
        padding: '1.5em',
        background: '#FFFFFF',
        backdrop: 'rgba(16, 33, 38, 0.78)'
    });
};

document.getElementById("stats-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!authToken) return Swal.fire({icon: 'info', title: 'Pemberitahuan', text: "Anda harus login!", confirmButtonColor: '#22c55e'});
    const stats = {
        customers: document.getElementById("stat-customers").value,
        fleet: document.getElementById("stat-fleet").value,
        trips: document.getElementById("stat-trips").value,
        support: document.getElementById("stat-support").value
    };
    try {
        const res = await fetch(`${API_URL}/stats`, {
            method: "POST",
            headers: getAuthHeaders(),
            body: JSON.stringify(stats)
        });
        if(res.ok) Swal.fire({icon: 'info', title: 'Pemberitahuan', text: "Statistik berhasil disimpan!", confirmButtonColor: '#22c55e'});
        else Swal.fire({icon: 'info', title: 'Pemberitahuan', text: "Gagal menyimpan statistik.", confirmButtonColor: '#22c55e'});
    } catch (e) {
        console.error(e);
        Swal.fire({icon: 'info', title: 'Pemberitahuan', text: "Gagal menyimpan statistik.", confirmButtonColor: '#22c55e'});
    }
});

// Gallery Logic
window.adminGalleryCache = [];

window.fetchAdminGallery = async () => {
    try {
        const response = await fetch(`${API_URL}/gallery`);
        const gallery = await response.json();
        window.adminGalleryCache = Array.isArray(gallery) ? gallery : [];
        const list = document.getElementById("gallery-list");
        list.innerHTML = "";
        
        if(window.adminGalleryCache.length === 0) {
            list.innerHTML = `<tr><td colspan="4" class="text-center">Belum ada foto galeri.</td></tr>`;
            return;
        }
        
        window.adminGalleryCache.forEach((item, idx) => {
            const orderBadge = (item.sortOrder !== undefined && item.sortOrder !== null && item.sortOrder !== '')
                ? `<span style="display:inline-block; margin-top:4px; padding:2px 8px; border-radius:999px; background:#E6F4F1; color:#0B5D4B; font-size:0.74rem; font-weight:700;">Urutan Tampil: #${item.sortOrder}</span>`
                : `<span style="display:inline-block; margin-top:4px; padding:2px 8px; border-radius:999px; background:#F1F5F9; color:#64748B; font-size:0.74rem; font-weight:600;">Posisi #${idx + 1} (Otomatis)</span>`;
            list.innerHTML += `
                <tr>
                    <td><img src="${item.imageUrl}" alt="${item.title}" style="width: 100px; height: 60px; object-fit: cover; border-radius: 4px;"></td>
                    <td><strong>${item.title}</strong><br><small>${item.description || ''}</small><br>${orderBadge}</td>
                    <td>${item.date || '-'}</td>
                    <td style="white-space: nowrap;">
                        <button class="btn btn-sm" style="background: #0B5D4B; color: white; margin-right: 6px;" onclick="editGallery('${item.id}')" title="Edit Foto Galeri"><i class="fa-solid fa-pen-to-square"></i></button>
                        <button class="btn btn-sm" style="background: #ef4444; color: white;" onclick="deleteGallery('${item.id}')" title="Hapus Foto Galeri"><i class="fa-solid fa-trash"></i></button>
                    </td>
                </tr>
            `;
        });
    } catch (e) {
        console.error("Error fetching gallery:", e);
    }
};

window.editGallery = (id) => {
    const item = (window.adminGalleryCache || []).find(g => g.id === id);
    if (!item) return;

    const escapeAttr = (str) => String(str || '').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

    Swal.fire({
        title: 'Edit Foto Galeri',
        html: `
            <div style="display: flex; gap: 10px; margin: 1em auto; justify-content: center; width: 100%; max-width: 100%; box-sizing: border-box; align-items: center;">
              <input id="swal-g-img" class="swal2-input" placeholder="URL Gambar (JPG/PNG)" value="${escapeAttr(item.imageUrl)}" style="margin: 0; flex: 1; width: auto;">
              <input type="file" id="swal-g-img-upload" accept="image/*" style="display: none;" onchange="uploadImageToServer(this, 'swal-g-img')">
              <button type="button" class="swal2-confirm swal2-styled" style="margin: 0; background-color: transparent; color: #3b82f6; border: 1px solid #3b82f6; width: auto; padding: 0 15px; height: 3.375em; white-space: nowrap;" onclick="document.getElementById('swal-g-img-upload').click()"><i class="fa-solid fa-cloud-arrow-up"></i> Upload</button>
            </div>
            <input id="swal-g-title" class="swal2-input" placeholder="Judul (contoh: Trip Gili Trawangan)" value="${escapeAttr(item.title)}">
            <input id="swal-g-desc" class="swal2-input" placeholder="Deskripsi Singkat (Opsional)" value="${escapeAttr(item.description)}">
            <input id="swal-g-date" type="date" class="swal2-input" value="${escapeAttr(item.date)}">
            <input id="swal-g-order" type="number" min="1" class="swal2-input" placeholder="Nomor Urut Tampil (Opsional, misal: 1)" value="${item.sortOrder !== undefined && item.sortOrder !== null ? escapeAttr(item.sortOrder) : ''}">
        `,
        focusConfirm: false,
        showCancelButton: true,
        confirmButtonText: 'Simpan Perubahan',
        cancelButtonText: 'Batal',
        confirmButtonColor: '#0B5D4B',
        preConfirm: () => {
            const imageUrl = document.getElementById('swal-g-img').value.trim();
            const title = document.getElementById('swal-g-title').value.trim();
            const description = document.getElementById('swal-g-desc').value.trim();
            const date = document.getElementById('swal-g-date').value;
            const orderRaw = document.getElementById('swal-g-order').value.trim();
            const sortOrder = orderRaw !== '' ? Number(orderRaw) : null;

            if (!imageUrl || !title || !date) {
                Swal.showValidationMessage('URL Gambar, Judul, dan Tanggal wajib diisi!');
                return false;
            }
            return { imageUrl, title, description, date, sortOrder };
        }
    }).then(async (result) => {
        if (result.isConfirmed) {
            try {
                const res = await fetch(`${API_URL}/gallery/${id}`, {
                    method: 'PUT',
                    headers: getAuthHeaders(),
                    body: JSON.stringify(result.value)
                });
                if (res.ok) {
                    Swal.fire({ icon: 'success', title: 'Diperbarui!', text: 'Foto galeri berhasil diperbarui.', confirmButtonColor: '#0B5D4B' });
                    fetchAdminGallery();
                } else {
                    throw new Error('Gagal memperbarui galeri');
                }
            } catch (e) {
                Swal.fire({ icon: 'error', title: 'Gagal', text: 'Gagal memperbarui foto galeri.', confirmButtonColor: '#0B5D4B' });
            }
        }
    });
};

document.getElementById("add-gallery-btn").addEventListener("click", () => {
    Swal.fire({
        title: 'Tambah Foto Galeri',
        html: `
            <div style="display: flex; gap: 10px; margin: 1em auto; justify-content: center; width: 100%; max-width: 100%; box-sizing: border-box; align-items: center;">
              <input id="swal-g-img" class="swal2-input" placeholder="URL Gambar (JPG/PNG)" style="margin: 0; flex: 1; width: auto;">
              <input type="file" id="swal-g-img-upload" accept="image/*" style="display: none;" onchange="uploadImageToServer(this, 'swal-g-img')">
              <button type="button" class="swal2-confirm swal2-styled" style="margin: 0; background-color: transparent; color: #3b82f6; border: 1px solid #3b82f6; width: auto; padding: 0 15px; height: 3.375em; white-space: nowrap;" onclick="document.getElementById('swal-g-img-upload').click()"><i class="fa-solid fa-cloud-arrow-up"></i> Upload</button>
            </div>
            <input id="swal-g-title" class="swal2-input" placeholder="Judul (contoh: Trip Gili Trawangan)">
            <input id="swal-g-desc" class="swal2-input" placeholder="Deskripsi Singkat (Opsional)">
            <input id="swal-g-date" type="date" class="swal2-input">
            <input id="swal-g-order" type="number" min="1" class="swal2-input" placeholder="Nomor Urut Tampil (Opsional, misal: 1)">
        `,
        focusConfirm: false,
        showCancelButton: true,
        confirmButtonText: 'Simpan',
        cancelButtonText: 'Batal',
        confirmButtonColor: '#22c55e',
        preConfirm: () => {
            const imageUrl = document.getElementById('swal-g-img').value;
            const title = document.getElementById('swal-g-title').value;
            const description = document.getElementById('swal-g-desc').value;
            const date = document.getElementById('swal-g-date').value;
            const orderRaw = document.getElementById('swal-g-order').value.trim();
            const sortOrder = orderRaw !== '' ? Number(orderRaw) : null;
            
            if (!imageUrl || !title || !date) {
                Swal.showValidationMessage('Semua kolom (kecuali deskripsi) harus diisi!');
                return false;
            }
            return { imageUrl, title, description, date, sortOrder };
        }
    }).then(async (result) => {
        if (result.isConfirmed) {
            try {
                const res = await fetch(`${API_URL}/gallery`, {
                    method: 'POST',
                    headers: getAuthHeaders(),
                    body: JSON.stringify(result.value)
                });
                if (res.ok) {
                    Swal.fire({icon: 'success', title: 'Tersimpan!', text: 'Foto berhasil ditambahkan ke galeri.', confirmButtonColor: '#22c55e'});
                    fetchAdminGallery();
                } else {
                    throw new Error('Gagal menambah galeri');
                }
            } catch (e) {
                Swal.fire({icon: 'error', title: 'Gagal', text: 'Gagal menambahkan foto.', confirmButtonColor: '#22c55e'});
            }
        }
    });
});

window.deleteGallery = async (id) => {
    Swal.fire({
        title: 'Hapus Foto?',
        text: "Anda yakin ingin menghapus foto ini dari galeri?",
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#d33',
        cancelButtonColor: '#64748b',
        confirmButtonText: 'Ya, Hapus!',
        cancelButtonText: 'Batal'
    }).then(async (result) => {
        if (result.isConfirmed) {
            try {
                const res = await fetch(`${API_URL}/gallery/${id}`, {
                    method: 'DELETE',
                    headers: getAuthHeaders()
                });
                if (res.ok) {
                    Swal.fire({icon: 'success', title: 'Terhapus!', text: 'Foto berhasil dihapus.', confirmButtonColor: '#22c55e'});
                    fetchAdminGallery();
                }
            } catch (e) {
                Swal.fire({icon: 'error', title: 'Gagal', text: 'Gagal menghapus foto.', confirmButtonColor: '#22c55e'});
            }
        }
    });
};

// Withdrawal Logic
let currentBalance = 0;

window.fetchWithdrawals = async () => {
    try {
        // Cek apakah admin utama
        const currentAdminEmail = localStorage.getItem('adminEmail');
        const isMainAdmin = currentAdminEmail === 'ridhosandhika18022022@gmail.com';
        
        // Show/hide table headers
        if (isMainAdmin) {
            document.getElementById('th-admin-email').style.display = 'table-cell';
            document.getElementById('th-admin-aksi').style.display = 'table-cell';
        } else {
            document.getElementById('th-admin-email').style.display = 'none';
            document.getElementById('th-admin-aksi').style.display = 'none';
        }
        
        // Ambil totalRevenue dan totalDpRevenue dari balance tersimpan
        let totalRevenue = 0;
        let totalDpRevenue = 0;
        try {
            const bRes = await fetch(`${API_URL}/balance`, { headers: getAuthHeaders() });
            if (bRes.ok) {
                const bData = await bRes.json();
                totalRevenue = bData.totalRevenue || 0;
                totalDpRevenue = bData.totalDpRevenue || 0;
            }
        } catch (e) {
            console.warn('Gagal ambil balance, gunakan fallback:', e);
        }
        
        // Fetch withdrawals
        const wReq = await fetch(`${API_URL}/withdrawals`, { headers: getAuthHeaders() });
        const withdrawals = await wReq.json();
        
        let totalWithdrawn = 0;
        const list = document.getElementById("withdrawal-list");
        list.innerHTML = "";
        
        if (withdrawals.length === 0) {
            const colspan = isMainAdmin ? 7 : 5;
            list.innerHTML = `<tr><td colspan="${colspan}" class="text-center">Belum ada riwayat penarikan.</td></tr>`;
        } else {
            withdrawals.forEach(w => {
                // Hanya penarikan COMPLETED yang mengurangi saldo
                if (w.status === 'COMPLETED') totalWithdrawn += (w.amount || 0) + (w.fee || 0);
                
                let statusBadge = '';
                if (w.status === 'PENDING') statusBadge = '<span style="background: #f59e0b; color: white; padding: 3px 8px; border-radius: 4px; font-size: 0.8rem;">Pending</span>';
                if (w.status === 'COMPLETED') statusBadge = '<span style="background: #10b981; color: white; padding: 3px 8px; border-radius: 4px; font-size: 0.8rem;">Selesai</span>';
                if (w.status === 'REJECTED') statusBadge = '<span style="background: #ef4444; color: white; padding: 3px 8px; border-radius: 4px; font-size: 0.8rem;">Ditolak</span>';
                
                let actions = '';
                if (isMainAdmin && w.status === 'PENDING') {
                    actions = `
                        <button onclick="updateWithdrawalStatus('${w.id}', 'COMPLETED')" class="btn" style="background: #10b981; color: white; padding: 4px 8px; font-size: 0.8rem; border: none; border-radius: 4px; margin-right: 4px;">Terima</button>
                        <button onclick="updateWithdrawalStatus('${w.id}', 'REJECTED')" class="btn" style="background: #ef4444; color: white; padding: 4px 8px; font-size: 0.8rem; border: none; border-radius: 4px;">Tolak</button>
                    `;
                }
                
                list.innerHTML += `
                    <tr>
                        <td>${w.id.substring(0,8)}</td>
                        ${isMainAdmin ? `<td><small style="color: #475569;">${w.adminEmail || '-'}</small></td>` : ''}
                        <td>${new Date(w.createdAt?._seconds ? w.createdAt._seconds * 1000 : (w.createdAt || Date.now())).toLocaleDateString('id-ID')}</td>
                        <td><strong>${w.bankName}</strong><br><small>${w.accountNumber}</small></td>
                        <td>Rp ${(w.amount || 0).toLocaleString('id-ID')}${w.fee ? `<br><small style="color:#64748b;">+ Rp ${w.fee.toLocaleString('id-ID')} (Biaya)</small>` : ''}</td>
                        <td>${statusBadge}</td>
                        ${isMainAdmin ? `<td>${actions}</td>` : ''}
                    </tr>
                `;
            });
        }
        
        currentBalance = totalRevenue + totalDpRevenue - totalWithdrawn;
        
        const revEl = document.getElementById("total-revenue-display");
        if (revEl) revEl.innerText = `Rp ${totalRevenue.toLocaleString('id-ID')}`;
        
        const dpRevEl = document.getElementById("total-dp-revenue-display");
        if (dpRevEl) dpRevEl.innerText = `Rp ${totalDpRevenue.toLocaleString('id-ID')}`;
        
        const drawnEl = document.getElementById("total-withdrawn-display");
        if (drawnEl) drawnEl.innerText = `Rp ${totalWithdrawn.toLocaleString('id-ID')}`;
        
        const balEl = document.getElementById("total-balance-display");
        if (balEl) balEl.innerText = `Rp ${currentBalance.toLocaleString('id-ID')}`;
        
    } catch (e) {
        console.error("Error fetching withdrawals:", e);
        document.getElementById("withdrawal-list").innerHTML = `<tr><td colspan="7" class="text-center text-danger">Gagal memuat data penarikan.</td></tr>`;
    }
};

window.updateWithdrawalStatus = async (id, status) => {
    try {
        const result = await Swal.fire({
            title: status === 'COMPLETED' ? 'Setujui Penarikan?' : 'Tolak Penarikan?',
            text: status === 'COMPLETED' ? 'Pastikan Anda telah mentransfer dana ke rekening yang dituju.' : 'Penarikan ini akan dibatalkan.',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: status === 'COMPLETED' ? '#10b981' : '#ef4444',
            cancelButtonColor: '#64748b',
            confirmButtonText: 'Ya, Lanjutkan',
            cancelButtonText: 'Batal'
        });

        if (result.isConfirmed) {
            Swal.fire({title: 'Memproses...', allowOutsideClick: false, didOpen: () => {Swal.showLoading()}});
            const res = await fetch(`${API_URL}/withdrawals/${id}/status`, {
                method: 'PUT',
                headers: getAuthHeaders(),
                body: JSON.stringify({ status })
            });
            const data = await res.json();
            
            if (res.ok) {
                Swal.fire('Berhasil!', data.message, 'success');
                fetchWithdrawals();
            } else {
                throw new Error(data.error || 'Gagal mengubah status');
            }
        }
    } catch (error) {
        Swal.fire('Error', error.message, 'error');
    }
};

document.getElementById("btn-request-withdrawal").addEventListener("click", () => {
    if (currentBalance < 100000) {
        return Swal.fire({icon: 'warning', title: 'Saldo Tidak Cukup', text: 'Minimal penarikan adalah Rp 100.000', confirmButtonColor: '#22c55e'});
    }
    
    Swal.fire({
        title: 'Ajukan Penarikan Dana',
        html: `
            <p style="font-size: 0.9rem; color: #64748b; margin-bottom: 15px;">Saldo maksimal yang bisa ditarik: <strong>Rp ${currentBalance.toLocaleString('id-ID')}</strong></p>
            <input id="swal-w-bank" class="swal2-input" placeholder="Nama Bank (misal: BCA, Mandiri)">
            <input id="swal-w-acc" class="swal2-input" placeholder="Nomor Rekening">
            <input id="swal-w-name" class="swal2-input" placeholder="Nama Pemilik Rekening">
            <input id="swal-w-amount" type="number" class="swal2-input" placeholder="Jumlah Penarikan (Min: 100000)">
        `,
        focusConfirm: false,
        showCancelButton: true,
        confirmButtonText: 'Ajukan',
        cancelButtonText: 'Batal',
        confirmButtonColor: '#10b981',
        preConfirm: () => {
            const bankName = document.getElementById('swal-w-bank').value;
            const accountNumber = document.getElementById('swal-w-acc').value;
            const accountName = document.getElementById('swal-w-name').value;
            const amount = parseInt(document.getElementById('swal-w-amount').value);
            
            if (!bankName || !accountNumber || !accountName || !amount) {
                Swal.showValidationMessage('Semua kolom harus diisi!');
                return false;
            }
            if (amount < 100000) {
                Swal.showValidationMessage('Minimal penarikan Rp 100.000!');
                return false;
            }
            if (amount + 3000 > currentBalance) {
                Swal.showValidationMessage('Saldo tidak mencukupi (termasuk biaya admin Rp 3.000)!');
                return false;
            }
            return { bankName, accountNumber, accountName, amount, fee: 3000 };
        }
    }).then(async (result) => {
        if (result.isConfirmed) {
            Swal.fire({title: 'Memproses...', allowOutsideClick: false, didOpen: () => {Swal.showLoading()}});
            try {
                const res = await fetch(`${API_URL}/withdrawals`, {
                    method: 'POST',
                    headers: getAuthHeaders(),
                    body: JSON.stringify(result.value)
                });
                const data = await res.json();
                if (res.ok) {
                    Swal.fire({icon: 'success', title: 'Berhasil Diajukan', text: 'Penarikan dana Anda akan diproses maksimal dalam 7 hari kerja.', confirmButtonColor: '#22c55e'});
                    fetchWithdrawals();
                } else {
                    throw new Error(data.error || 'Gagal mengajukan penarikan');
                }
            } catch (e) {
                Swal.fire({icon: 'error', title: 'Gagal', text: e.message, confirmButtonColor: '#22c55e'});
            }
        }
    });
});

// === Drivers Logic ===
window.fetchAdminDrivers = async () => {
    try {
        const res = await fetch(`${API_URL}/drivers`, { headers: getAuthHeaders() });
        const tbody = document.getElementById('admin-drivers-table');
        if (!res.ok) {
            tbody.innerHTML = '<tr><td colspan="4" class="text-center">Gagal memuat supir</td></tr>';
            return;
        }
        const drivers = await res.json();
        window.allDrivers = drivers; // Save globally for dropdowns
        
        if (drivers.length === 0) {
            tbody.innerHTML = '<tr><td colspan="4" class="text-center">Belum ada supir terdaftar.</td></tr>';
            return;
        }
        
        let html = '';
        drivers.forEach(d => {
            html += `<tr>
                <td style="font-weight:600;">${d.name}</td>
                <td>${d.phone}</td>
                <td style="font-family:monospace; font-size:1.1rem; color:var(--primary-blue);">${d.pin}</td>
                <td>
                    <button class="btn" style="background:#fee2e2; color:#ef4444; padding:5px 10px; font-size:0.8rem;" onclick="deleteDriver('${d.id}')"><i class="fa-solid fa-trash"></i> Hapus</button>
                </td>
            </tr>`;
        });
        tbody.innerHTML = html;
    } catch (e) {
        console.error("Error fetching drivers", e);
    }
};

window.fetchAdminReviews = async () => {
    try {
        const res = await fetch(`${API_URL}/reviews`, { headers: getAuthHeaders() });
        const tbody = document.getElementById('admin-reviews-table');
        if (!tbody) return;
        if (!res.ok) {
            tbody.innerHTML = '<tr><td colspan="5" class="text-center">Gagal memuat ulasan</td></tr>';
            return;
        }
        
        let reviews = await res.json();
        reviews = reviews.filter(r => !r.itemId); // Only web reviews
        
        if (reviews.length === 0) {
            tbody.innerHTML = '<tr><td colspan="5" class="text-center">Belum ada ulasan web.</td></tr>';
            return;
        }
        
        let html = '';
        reviews.forEach(r => {
            let dateStr = '-';
            if (r.createdAt) {
                const d = new Date(r.createdAt);
                dateStr = d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
            }
            let stars = '';
            for (let i = 0; i < 5; i++) {
                if (i < r.rating) stars += '<i class="fa-solid fa-star" style="color:#f59e0b;"></i>';
                else stars += '<i class="fa-regular fa-star" style="color:#cbd5e1;"></i>';
            }
            
            html += `<tr>
                <td>${dateStr}</td>
                <td style="font-weight:600;">${r.name}</td>
                <td>${stars}</td>
                <td style="max-width: 250px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;" title="${r.comment}">${r.comment}</td>
                <td>
                    <button class="btn" style="background:#fee2e2; color:#ef4444; padding:5px 10px; font-size:0.8rem;" onclick="deleteReview('${r.id}')"><i class="fa-solid fa-trash"></i> Hapus</button>
                </td>
            </tr>`;
        });
        tbody.innerHTML = html;
    } catch (e) {
        console.error("Error fetching web reviews", e);
    }
};

window.fetchAdminItemReviews = async () => {
    try {
        const [res, itemsRes] = await Promise.all([
            fetch(`${API_URL}/reviews`, { headers: getAuthHeaders() }),
            fetch(`${API_URL}/items`)
        ]);
        
        const tbody = document.getElementById('admin-item-reviews-table');
        if (!tbody) return;
        if (!res.ok) {
            tbody.innerHTML = '<tr><td colspan="6" class="text-center">Gagal memuat ulasan item</td></tr>';
            return;
        }
        
        let reviews = await res.json();
        reviews = reviews.filter(r => r.itemId); // Only item reviews
        
        const items = itemsRes.ok ? await itemsRes.json() : [];
        const itemMap = {};
        items.forEach(item => itemMap[item.id] = item.title);
        
        if (reviews.length === 0) {
            tbody.innerHTML = '<tr><td colspan="6" class="text-center">Belum ada ulasan item.</td></tr>';
            return;
        }
        
        let html = '';
        reviews.forEach(r => {
            let dateStr = '-';
            if (r.createdAt) {
                const d = new Date(r.createdAt);
                dateStr = d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
            }
            let stars = '';
            for (let i = 0; i < 5; i++) {
                if (i < r.rating) stars += '<i class="fa-solid fa-star" style="color:#f59e0b;"></i>';
                else stars += '<i class="fa-regular fa-star" style="color:#cbd5e1;"></i>';
            }
            
            const itemName = itemMap[r.itemId] || 'Item Tidak Diketahui';
            
            html += `<tr>
                <td>${dateStr}</td>
                <td style="font-size:0.9rem;">${itemName}</td>
                <td style="font-weight:600;">${r.name}</td>
                <td>${stars}</td>
                <td style="max-width: 250px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;" title="${r.comment}">${r.comment}</td>
                <td>
                    <button class="btn" style="background:#fee2e2; color:#ef4444; padding:5px 10px; font-size:0.8rem;" onclick="deleteReview('${r.id}')"><i class="fa-solid fa-trash"></i> Hapus</button>
                </td>
            </tr>`;
        });
        tbody.innerHTML = html;
    } catch (e) {
        console.error("Error fetching item reviews", e);
    }
};

window.deleteReview = (id) => {
    Swal.fire({
        title: 'Hapus Ulasan?',
        text: 'Tindakan ini tidak dapat dibatalkan',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#ef4444',
        confirmButtonText: 'Ya, Hapus!'
    }).then(async (result) => {
        if (result.isConfirmed) {
            try {
                const res = await fetch(`${API_URL}/reviews/${id}`, { method: 'DELETE', headers: getAuthHeaders() });
                if (res.ok) {
                    Swal.fire('Terhapus!', 'Ulasan telah dihapus.', 'success');
                    if (document.getElementById("reviews-section").style.display === "block") {
                        fetchAdminReviews();
                    }
                    if (document.getElementById("item-reviews-section") && document.getElementById("item-reviews-section").style.display === "block") {
                        fetchAdminItemReviews();
                    }
                } else {
                    Swal.fire('Gagal!', 'Terjadi kesalahan.', 'error');
                }
            } catch (e) {
                Swal.fire('Gagal!', 'Koneksi bermasalah.', 'error');
            }
        }
    });
};

document.getElementById("add-driver-btn").addEventListener("click", () => {
    Swal.fire({
        title: 'Tambah Supir Baru',
        html: `
            <input id="swal-d-name" class="swal2-input" placeholder="Nama Supir">
            <input type="tel" id="swal-d-phone" class="swal2-input" placeholder="Nomor HP">
            <input type="number" id="swal-d-pin" class="swal2-input" placeholder="PIN (6 Angka)" maxlength="6">
        `,
        focusConfirm: false,
        showCancelButton: true,
        confirmButtonText: 'Simpan',
        preConfirm: () => {
            const name = document.getElementById('swal-d-name').value;
            const phone = document.getElementById('swal-d-phone').value;
            const pin = document.getElementById('swal-d-pin').value;
            if (!name || !phone || !pin) {
                Swal.showValidationMessage('Semua harus diisi!');
                return false;
            }
            return { name, phone, pin };
        }
    }).then(async (result) => {
        if (result.isConfirmed) {
            try {
                const res = await fetch(`${API_URL}/drivers`, {
                    method: 'POST',
                    headers: getAuthHeaders(),
                    body: JSON.stringify(result.value)
                });
                if (res.ok) {
                    Swal.fire('Berhasil!', 'Supir ditambahkan.', 'success');
                    fetchAdminDrivers();
                } else {
                    Swal.fire('Gagal!', 'Terjadi kesalahan.', 'error');
                }
            } catch (e) {
                Swal.fire('Gagal!', 'Koneksi bermasalah.', 'error');
            }
        }
    });
});

window.deleteDriver = (id) => {
    Swal.fire({
        title: 'Hapus Supir?',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#ef4444',
        confirmButtonText: 'Ya, Hapus!'
    }).then(async (result) => {
        if (result.isConfirmed) {
            try {
                await fetch(`${API_URL}/drivers/${id}`, { method: 'DELETE', headers: getAuthHeaders() });
                Swal.fire('Terhapus!', 'Supir telah dihapus.', 'success');
                fetchAdminDrivers();
            } catch (e) {
                Swal.fire('Gagal!', 'Terjadi kesalahan.', 'error');
            }
        }
    });
};

window.assignDriver = (bookingId, currentDriverId) => {
    if (!window.allDrivers || window.allDrivers.length === 0) {
        return Swal.fire('Oops', 'Anda belum menambahkan supir sama sekali.', 'warning');
    }
    
    let optionsHtml = '<option value="">-- Pilih Supir --</option>';
    window.allDrivers.forEach(d => {
        optionsHtml += `<option value="${d.id}" ${currentDriverId === d.id ? 'selected' : ''}>${d.name} (${d.phone})</option>`;
    });
    
    Swal.fire({
        title: 'Tugaskan Supir',
        html: `<select id="swal-assign-driver" class="swal2-input" style="width: 80%;">${optionsHtml}</select>`,
        showCancelButton: true,
        confirmButtonText: 'Simpan',
        preConfirm: () => {
            const select = document.getElementById('swal-assign-driver');
            const driverId = select.value;
            const driverName = driverId ? select.options[select.selectedIndex].text.split(' (')[0] : '';
            return { driverId, driverName };
        }
    }).then(async (result) => {
        if (result.isConfirmed) {
            try {
                const res = await fetch(`${API_URL}/bookings/${bookingId}/driver`, {
                    method: 'PUT',
                    headers: getAuthHeaders(),
                    body: JSON.stringify(result.value)
                });
                if (res.ok) {
                    Swal.fire('Berhasil!', 'Supir ditugaskan.', 'success');
                    fetchAdminBookings(); // Refresh bookings
                }
            } catch (e) {
                Swal.fire('Gagal', 'Gagal menugaskan supir.', 'error');
            }
        }
    });
};

// Global Settings (Sewa Drone)
window.fetchGlobalSettings = async () => {
    try {
        const res = await fetch(`${API_URL}/settings`);
        if (res.ok) {
            const data = await res.json();
            const droneStatus = document.getElementById('setting-drone-status');
            const dronePrice = document.getElementById('setting-drone-price');
            const maintenanceToggle = document.getElementById('setting-maintenance-mode');
            const aiMaintenanceToggle = document.getElementById('setting-ai-maintenance');
            const qrisMaintenanceToggle = document.getElementById('setting-qris-maintenance');
            const vaMaintenanceToggle = document.getElementById('setting-va-maintenance');
            const manualMaintenanceToggle = document.getElementById('setting-manual-maintenance');
            
            if (droneStatus && data.droneAvailable) {
                droneStatus.value = data.droneAvailable;
            }
            if (dronePrice && data.dronePrice) {
                // Format price with dots
                dronePrice.value = data.dronePrice.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
            }
            if (maintenanceToggle) {
                maintenanceToggle.checked = data.maintenanceMode === true;
                
                // Restrict toggle for non-main admins
                const currentAdminEmail = localStorage.getItem('adminEmail');
                if (currentAdminEmail !== 'ridhosandhika18022022@gmail.com') {
                    maintenanceToggle.disabled = true;
                    
                    // Style the slider to look disabled
                    const slider = maintenanceToggle.nextElementSibling;
                    if (slider) {
                        slider.style.cursor = 'not-allowed';
                        slider.style.opacity = '0.5';
                    }

                    const toggleContainer = maintenanceToggle.closest('.form-group');
                    if (toggleContainer) {
                        // Avoid adding multiple warnings if fetched multiple times
                        if (!toggleContainer.querySelector('.admin-warn-text')) {
                            const warnText = document.createElement('p');
                            warnText.className = 'admin-warn-text';
                            warnText.style.color = '#ef4444';
                            warnText.style.fontSize = '0.85rem';
                            warnText.style.marginTop = '10px';
                            warnText.innerHTML = '<strong>Akses Ditolak:</strong> Hanya Admin Pusat (ridhosandhika18022022@gmail.com) yang dapat mengubah Mode Pemeliharaan.';
                            toggleContainer.appendChild(warnText);
                        }
                    }
                }
            }
            if (aiMaintenanceToggle) {
                aiMaintenanceToggle.checked = data.aiMaintenanceMode === true;
            }
            if (qrisMaintenanceToggle) {
                qrisMaintenanceToggle.checked = data.qrisMaintenanceMode === true;
            }
            if (vaMaintenanceToggle) {
                vaMaintenanceToggle.checked = data.vaMaintenanceMode === true;
            }
            if (manualMaintenanceToggle) {
                manualMaintenanceToggle.checked = data.manualMaintenanceMode === true;
            }

            // ====== EVENT MODE ======
            const eventModeToggle = document.getElementById('setting-event-mode');
            const eventNameInput = document.getElementById('setting-event-name');
            const eventPriceIncreaseInput = document.getElementById('setting-event-price-increase');
            const eventDescInput = document.getElementById('setting-event-desc');
            const eventMinDaysInput = document.getElementById('setting-event-min-days');
            const eventBtnTextInput = document.getElementById('setting-event-btn-text');
            const eventBannerUrlInput = document.getElementById('setting-event-banner-url');
            const eventBannerPreview = document.getElementById('event-banner-img-preview');
            const eventBannerActions = document.getElementById('event-banner-actions');

            if (eventModeToggle) {
                eventModeToggle.checked = data.eventMode === true;
                // Update UI visibility
                window.toggleEventModeUI();
            }
            if (eventNameInput && data.eventName) {
                eventNameInput.value = data.eventName;
            }
            if (eventPriceIncreaseInput) {
                eventPriceIncreaseInput.value = data.eventPriceIncrease ? parseInt(data.eventPriceIncrease).toLocaleString('id-ID') : '';
            }
            if (eventDescInput && data.eventDesc) {
                eventDescInput.value = data.eventDesc;
            }
            if (eventMinDaysInput) {
                eventMinDaysInput.value = data.eventMinDays || 4;
            }
            if (eventBtnTextInput && data.eventBtnText) {
                eventBtnTextInput.value = data.eventBtnText;
            }
            if (eventBannerUrlInput && data.eventBannerImage) {
                eventBannerUrlInput.value = data.eventBannerImage;
                if (eventBannerPreview) {
                    eventBannerPreview.innerHTML = `<img src="${data.eventBannerImage}" style="width:100%; height:100%; object-fit:cover;">`;
                }
                if (eventBannerActions) eventBannerActions.style.display = 'block';
            }
            // ====== END EVENT MODE ======

            // ====== COMING SOON EVENT ======
            const comingSoonToggle = document.getElementById('setting-coming-soon-mode');
            if (comingSoonToggle) {
                comingSoonToggle.checked = data.comingSoonEnabled === true;
                window.toggleComingSoonUI();
            }
            if (document.getElementById('setting-coming-soon-title') && data.comingSoonTitle) {
                document.getElementById('setting-coming-soon-title').value = data.comingSoonTitle;
            }
            if (document.getElementById('setting-coming-soon-date') && data.comingSoonDate) {
                document.getElementById('setting-coming-soon-date').value = data.comingSoonDate;
            }
            if (document.getElementById('setting-coming-soon-desc') && data.comingSoonDesc) {
                document.getElementById('setting-coming-soon-desc').value = data.comingSoonDesc;
            }
            if (document.getElementById('setting-coming-soon-image-url') && data.comingSoonImage) {
                document.getElementById('setting-coming-soon-image-url').value = data.comingSoonImage;
                const preview = document.getElementById('coming-soon-img-preview');
                if (preview) {
                    preview.innerHTML = `<img src="${data.comingSoonImage}" style="width:100%; height:100%; object-fit:cover;">`;
                }
            }
            // ====== END COMING SOON EVENT ======

            // ====== GREETING / UCAPAN HARI RAYA ======
            const greetingToggle = document.getElementById('setting-greeting-mode');
            if (greetingToggle) {
                greetingToggle.checked = data.greetingEnabled === true;
                window.toggleGreetingModeUI();
            }
            if (document.getElementById('setting-greeting-preset') && data.greetingPreset) {
                document.getElementById('setting-greeting-preset').value = data.greetingPreset;
            }
            if (document.getElementById('setting-greeting-eyebrow') && data.greetingEyebrow) {
                document.getElementById('setting-greeting-eyebrow').value = data.greetingEyebrow;
            }
            if (document.getElementById('setting-greeting-title') && data.greetingTitle) {
                document.getElementById('setting-greeting-title').value = data.greetingTitle;
            }
            if (document.getElementById('setting-greeting-message') && data.greetingMessage) {
                document.getElementById('setting-greeting-message').value = data.greetingMessage;
            }
            if (document.getElementById('setting-greeting-btn-text') && data.greetingBtnText) {
                document.getElementById('setting-greeting-btn-text').value = data.greetingBtnText;
            }
            if (document.getElementById('setting-greeting-image-url') && data.greetingImage) {
                document.getElementById('setting-greeting-image-url').value = data.greetingImage;
                const gPreview = document.getElementById('greeting-img-preview');
                if (gPreview) {
                    gPreview.innerHTML = `<img src="${data.greetingImage}" style="width:100%; height:100%; object-fit:cover;">`;
                }
                const gActions = document.getElementById('greeting-image-actions');
                if (gActions) gActions.style.display = 'block';
            }
            // ====== END GREETING ======

            // ====== THEME MODE / TEMA WEBSITE ======
            const themeToggle = document.getElementById('setting-theme-mode');
            if (themeToggle) {
                themeToggle.checked = data.themeEnabled === true;
                window.toggleThemeModeUI();
            }
            if (document.getElementById('setting-theme-preset') && data.themePreset) {
                document.getElementById('setting-theme-preset').value = data.themePreset;
            }
            if (document.getElementById('setting-theme-name') && data.themeName) {
                document.getElementById('setting-theme-name').value = data.themeName;
            }
            if (data.themeColors) {
                const c = data.themeColors;
                if (document.getElementById('theme-color-primary') && c.primaryGreen) document.getElementById('theme-color-primary').value = c.primaryGreen;
                if (document.getElementById('theme-color-secondary') && c.secondaryGreen) document.getElementById('theme-color-secondary').value = c.secondaryGreen;
                if (document.getElementById('theme-color-blue') && c.primaryBlue) document.getElementById('theme-color-blue').value = c.primaryBlue;
                if (document.getElementById('theme-color-gold') && c.accentGold) document.getElementById('theme-color-gold').value = c.accentGold;
                if (document.getElementById('theme-color-bg') && c.bgLight) document.getElementById('theme-color-bg').value = c.bgLight;
                if (document.getElementById('theme-color-header') && c.headerBg) document.getElementById('theme-color-header').value = c.headerBg;
            }
            if (document.getElementById('setting-theme-image-url') && data.themeImage) {
                document.getElementById('setting-theme-image-url').value = data.themeImage;
                const tPrev = document.getElementById('theme-img-preview');
                if (tPrev) tPrev.innerHTML = `<img src="${data.themeImage}" style="width:100%; height:100%; object-fit:cover;">`;
            }
            // ====== END THEME MODE ======
        }
    } catch (e) {
        console.error("Error fetching settings:", e);
    }
};

// Toggle UI visibility for event mode section
window.toggleEventModeUI = () => {
    const toggle = document.getElementById('setting-event-mode');
    const details = document.getElementById('event-mode-details');
    const offInfo = document.getElementById('event-mode-off-info');
    const onInfo = document.getElementById('event-mode-on-info');
    if (!toggle) return;
    const isOn = toggle.checked;
    if (details) details.style.display = isOn ? 'block' : 'none';
    if (offInfo) offInfo.style.display = isOn ? 'none' : 'block';
    if (onInfo) onInfo.style.display = isOn ? 'block' : 'none';
};

// Toggle UI & Presets for Greeting / Ucapan Hari Raya
window.toggleGreetingModeUI = () => {
    const toggle = document.getElementById('setting-greeting-mode');
    const details = document.getElementById('greeting-mode-details');
    const offInfo = document.getElementById('greeting-mode-off-info');
    const onInfo = document.getElementById('greeting-mode-on-info');
    if (!toggle) return;
    const isOn = toggle.checked;
    if (details) details.style.display = isOn ? 'block' : 'none';
    if (offInfo) offInfo.style.display = isOn ? 'none' : 'block';
    if (onInfo) onInfo.style.display = isOn ? 'block' : 'none';
};

window.applyGreetingPreset = (presetKey) => {
    const presets = {
        new_year: {
            eyebrow: "SEASON'S GREETINGS",
            title: "Happy New Year",
            message: "Segenap keluarga besar Travel Lombok Airport mengucapkan Selamat Tahun Baru. Semoga tahun ini membawa kebahagiaan, kesehatan, dan perjalanan penuh kenangan indah di Pulau Lombok.",
            btnText: "Terima Kasih & Jelajahi"
        },
        idul_fitri: {
            eyebrow: "SELAMAT MERAYAKAN",
            title: "Selamat Hari Raya Idul Fitri",
            message: "Taqabbalallahu minna wa minkum, Minal Aidzin Wal Faidzin. Mohon maaf lahir dan batin. Semoga silaturahmi dan liburan Anda bersama keluarga di Lombok senantiasa diberkahi.",
            btnText: "Mohon Maaf Lahir & Batin"
        },
        idul_adha: {
            eyebrow: "SELAMAT MERAYAKAN",
            title: "Selamat Hari Raya Idul Adha",
            message: "Semoga semangat keikhlasan dan kebersamaan di Hari Raya Kurban membawa kedamaian serta keberkahan bagi Anda dan keluarga. Kami siap melayani perjalanan Anda di Lombok.",
            btnText: "Terima Kasih"
        },
        natal: {
            eyebrow: "WARMEST WISHES",
            title: "Selamat Hari Raya Natal & Liburan",
            message: "Semoga damai, sukacita, dan kehangatan Natal menyertai Anda dan orang-orang terkasih. Nikmati liburan akhir tahun yang tenang dan berkesan di Pulau Lombok.",
            btnText: "Terima Kasih"
        },
        nyepi: {
            eyebrow: "SELAMAT HARI RAYA",
            title: "Selamat Hari Raya Nyepi",
            message: "Rahajeng Rahina Nyepi. Semoga keheningan Catur Brata Penyepian membawa kedamaian batin dan harmoni bagi kita semua.",
            btnText: "Terima Kasih"
        },
        kemerdekaan: {
            eyebrow: "DIRGAHAYU REPUBLIK INDONESIA",
            title: "Selamat Hari Kemerdekaan RI",
            message: "Terus melaju untuk Indonesia Maju! Mari rayakan kemerdekaan dengan menjelajahi pesona alam dan budaya Pulau Lombok bersama Travel Lombok Airport.",
            btnText: "Merdeka & Jelajahi"
        }
    };
    const p = presets[presetKey];
    if (!p) return;
    if (document.getElementById('setting-greeting-eyebrow')) document.getElementById('setting-greeting-eyebrow').value = p.eyebrow;
    if (document.getElementById('setting-greeting-title')) document.getElementById('setting-greeting-title').value = p.title;
    if (document.getElementById('setting-greeting-message')) document.getElementById('setting-greeting-message').value = p.message;
    if (document.getElementById('setting-greeting-btn-text')) document.getElementById('setting-greeting-btn-text').value = p.btnText;
};

window.previewGreetingImage = (input) => {
    if (input.files && input.files[0]) {
        const reader = new FileReader();
        reader.onload = function(e) {
            const preview = document.getElementById('greeting-img-preview');
            if (preview) {
                preview.innerHTML = `<img src="${e.target.result}" style="width:100%; height:100%; object-fit:cover;">`;
            }
            const actions = document.getElementById('greeting-image-actions');
            if (actions) actions.style.display = 'block';
        };
        reader.readAsDataURL(input.files[0]);
    }
};

window.removeGreetingImage = () => {
    const input = document.getElementById('setting-greeting-image');
    if (input) input.value = '';
    const urlInput = document.getElementById('setting-greeting-image-url');
    if (urlInput) urlInput.value = '';
    const preview = document.getElementById('greeting-img-preview');
    if (preview) {
        preview.innerHTML = `<span style="color: #64748b; font-size: 0.78rem; text-align: center; padding: 10px;"><i class="fa-solid fa-image" style="font-size:1.3rem; display:block; margin-bottom:4px; opacity:0.6;"></i>Tanpa gambar (Kartu Tipografi)</span>`;
    }
    const actions = document.getElementById('greeting-image-actions');
    if (actions) actions.style.display = 'none';
};

// ====== THEME MODE & AI IMAGE ANALYZER ======
window.toggleThemeModeUI = () => {
    const toggle = document.getElementById('setting-theme-mode');
    const details = document.getElementById('theme-mode-details');
    const offInfo = document.getElementById('theme-mode-off-info');
    const onInfo = document.getElementById('theme-mode-on-info');
    if (!toggle) return;
    const isOn = toggle.checked;
    if (details) details.style.display = isOn ? 'block' : 'none';
    if (offInfo) offInfo.style.display = isOn ? 'none' : 'block';
    if (onInfo) onInfo.style.display = isOn ? 'block' : 'none';
};

window.markThemeCustom = () => {
    const sel = document.getElementById('setting-theme-preset');
    if (sel) sel.value = 'custom_ai';
};

window.applyThemePreset = (presetKey) => {
    const presets = {
        default: {
            themeName: 'Editorial Coastal Luxury',
            primaryGreen: '#0B5D4B', secondaryGreen: '#107E66', primaryBlue: '#0F3D5E',
            accentGold: '#B87333', bgLight: '#F7F4EE', headerBg: '#102126'
        },
        tahun_baru: {
            themeName: 'Tahun Baru (Midnight & Gold)',
            primaryGreen: '#1E3A5F', secondaryGreen: '#2C5282', primaryBlue: '#0F172A',
            accentGold: '#C99A3B', bgLight: '#F5F6FA', headerBg: '#0B1324'
        },
        idul_fitri: {
            themeName: 'Idul Fitri (Ketupat Emerald)',
            primaryGreen: '#0A543E', secondaryGreen: '#0F7657', primaryBlue: '#134E4A',
            accentGold: '#C89B3C', bgLight: '#F4F8F4', headerBg: '#0B2B22'
        },
        idul_adha: {
            themeName: 'Idul Adha (Desert Olive & Bronze)',
            primaryGreen: '#14532D', secondaryGreen: '#166534', primaryBlue: '#365314',
            accentGold: '#B45309', bgLight: '#FAF7F0', headerBg: '#1A2418'
        },
        natal: {
            themeName: 'Natal (Pine & Crimson)',
            primaryGreen: '#14452F', secondaryGreen: '#1E6042', primaryBlue: '#7F1D1D',
            accentGold: '#C89B3C', bgLight: '#FAF6F2', headerBg: '#1B1114'
        },
        tujuh_belas: {
            themeName: '17 Agustus (Merah Putih & Emas)',
            primaryGreen: '#991B1B', secondaryGreen: '#B91C1C', primaryBlue: '#7F1D1D',
            accentGold: '#C27833', bgLight: '#FAF6F5', headerBg: '#280D0D'
        },
        nyepi: {
            themeName: 'Nyepi (Serene Charcoal)',
            primaryGreen: '#27272A', secondaryGreen: '#3F3F46', primaryBlue: '#18181B',
            accentGold: '#B47B44', bgLight: '#F6F5F1', headerBg: '#141416'
        }
    };
    const p = presets[presetKey];
    if (!p) return;
    if (document.getElementById('setting-theme-name')) document.getElementById('setting-theme-name').value = p.themeName;
    if (document.getElementById('theme-color-primary')) document.getElementById('theme-color-primary').value = p.primaryGreen;
    if (document.getElementById('theme-color-secondary')) document.getElementById('theme-color-secondary').value = p.secondaryGreen;
    if (document.getElementById('theme-color-blue')) document.getElementById('theme-color-blue').value = p.primaryBlue;
    if (document.getElementById('theme-color-gold')) document.getElementById('theme-color-gold').value = p.accentGold;
    if (document.getElementById('theme-color-bg')) document.getElementById('theme-color-bg').value = p.bgLight;
    if (document.getElementById('theme-color-header')) document.getElementById('theme-color-header').value = p.headerBg;
};

// Client-side Canvas fallback extractor if AI API is unavailable
function extractThemePaletteFromCanvas(dataUrl) {
    return new Promise((resolve) => {
        const img = new Image();
        img.onload = () => {
            const canvas = document.createElement('canvas');
            canvas.width = 24; canvas.height = 24;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, 24, 24);
            const data = ctx.getImageData(0, 0, 24, 24).data;
            let r = 0, g = 0, b = 0, count = 0;
            for (let i = 0; i < data.length; i += 4) {
                r += data[i]; g += data[i + 1]; b += data[i + 2]; count++;
            }
            r = Math.round(r / count); g = Math.round(g / count); b = Math.round(b / count);
            const toHex = (n) => Math.max(0, Math.min(255, n)).toString(16).padStart(2, '0');
            const darkPrimary = `#${toHex(Math.round(r * 0.45))}${toHex(Math.round(g * 0.45))}${toHex(Math.round(b * 0.45))}`;
            const secPrimary = `#${toHex(Math.round(r * 0.58))}${toHex(Math.round(g * 0.58))}${toHex(Math.round(b * 0.58))}`;
            const headerBg = `#${toHex(Math.round(r * 0.22))}${toHex(Math.round(g * 0.22))}${toHex(Math.round(b * 0.22))}`;
            resolve({
                themeName: 'Tema Ekstrak Gambar',
                primaryGreen: darkPrimary,
                secondaryGreen: secPrimary,
                primaryBlue: darkPrimary,
                accentGold: '#B87333',
                bgLight: '#F7F4EE',
                headerBg: headerBg
            });
        };
        img.src = dataUrl;
    });
}

// Kompres gambar ke JPEG max 800px agar cepat & ringan dikirim ke AI Vision
function compressImageForAI(dataUrl, maxDim = 800) {
    return new Promise((resolve) => {
        const img = new Image();
        img.onload = () => {
            let w = img.width, h = img.height;
            if (w > maxDim || h > maxDim) {
                if (w > h) { h = Math.round((h * maxDim) / w); w = maxDim; }
                else { w = Math.round((w * maxDim) / h); h = maxDim; }
            }
            const canvas = document.createElement('canvas');
            canvas.width = w; canvas.height = h;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, w, h);
            resolve(canvas.toDataURL('image/jpeg', 0.82));
        };
        img.onerror = () => resolve(dataUrl);
        img.src = dataUrl;
    });
}

window.analyzeThemeImage = async (input) => {
    if (!input.files || !input.files[0]) return;
    const file = input.files[0];
    const reader = new FileReader();
    reader.onload = async (e) => {
        const dataUrl = e.target.result;
        const preview = document.getElementById('theme-img-preview');
        if (preview) preview.innerHTML = `<img src="${dataUrl}" style="width:100%; height:100%; object-fit:cover;">`;

        Swal.fire({
            title: 'AI Membaca Gambar Tema...',
            text: 'Menganalisa suasana dan menyusun palet warna yang harmonis.',
            allowOutsideClick: false,
            didOpen: () => Swal.showLoading()
        });

        let palette = null;
        try {
            const compressedDataUrl = await compressImageForAI(dataUrl, 800);
            const res = await fetch(`${API_URL}/ai/analyze-theme`, {
                method: 'POST',
                headers: getAuthHeaders(),
                body: JSON.stringify({ imageBase64: compressedDataUrl })
            });
            const json = await res.json();
            if (res.ok && json.success && json.theme) {
                palette = json.theme;
            }
        } catch (_) {}

        if (!palette) {
            palette = await extractThemePaletteFromCanvas(dataUrl);
        }

        if (document.getElementById('setting-theme-preset')) document.getElementById('setting-theme-preset').value = 'custom_ai';
        if (document.getElementById('setting-theme-name')) document.getElementById('setting-theme-name').value = palette.themeName || 'Tema AI Kustom';
        if (document.getElementById('theme-color-primary') && palette.primaryGreen) document.getElementById('theme-color-primary').value = palette.primaryGreen;
        if (document.getElementById('theme-color-secondary') && palette.secondaryGreen) document.getElementById('theme-color-secondary').value = palette.secondaryGreen;
        if (document.getElementById('theme-color-blue') && palette.primaryBlue) document.getElementById('theme-color-blue').value = palette.primaryBlue;
        if (document.getElementById('theme-color-gold') && palette.accentGold) document.getElementById('theme-color-gold').value = palette.accentGold;
        if (document.getElementById('theme-color-bg') && palette.bgLight) document.getElementById('theme-color-bg').value = palette.bgLight;
        if (document.getElementById('theme-color-header') && palette.headerBg) document.getElementById('theme-color-header').value = palette.headerBg;

        Swal.fire({
            icon: 'success',
            title: 'Tema Berhasil Dibaca AI!',
            text: `Palet "${palette.themeName || 'Kustom'}" siap diterapkan. Jangan lupa tekan "Simpan & Terapkan Tema Website".`,
            confirmButtonColor: palette.primaryGreen || '#0B5D4B'
        });
    };
    reader.readAsDataURL(file);
};

// Toggle UI for Coming Soon Event
window.toggleComingSoonUI = () => {
    const toggle = document.getElementById('setting-coming-soon-mode');
    const details = document.getElementById('coming-soon-details');
    const statusText = document.getElementById('coming-soon-status-text');
    if (!toggle) return;
    const isOn = toggle.checked;
    if (details) details.style.display = isOn ? 'block' : 'none';
    if (statusText) {
        if (isOn) {
            statusText.innerText = "Aktif (Popup akan muncul di website)";
            statusText.style.color = "#10b981";
        } else {
            statusText.innerText = "Tidak Aktif";
            statusText.style.color = "#ef4444";
        }
    }
};

window.copyTextToClipboard = async (text, successMsg = 'Teks disalin!') => {
    if (navigator.clipboard && window.isSecureContext) {
        try {
            await navigator.clipboard.writeText(text);
            Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: successMsg, showConfirmButton: false, timer: 1500 });
            return;
        } catch (err) {
            console.error('Clipboard API failed', err);
        }
    }
    
    // Fallback using execCommand
    const textArea = document.createElement("textarea");
    textArea.value = text;
    textArea.style.position = "fixed";
    textArea.style.left = "-999999px";
    textArea.style.top = "-999999px";
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();
    try {
        const successful = document.execCommand('copy');
        if (successful) {
            Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: successMsg, showConfirmButton: false, timer: 1500 });
        } else {
            throw new Error('execCommand failed');
        }
    } catch (err) {
        console.error('Fallback copy failed', err);
        Swal.fire({ toast: true, position: 'top-end', icon: 'error', title: 'Gagal menyalin teks', text: 'Browser tidak mendukung salin otomatis.', showConfirmButton: false, timer: 2000 });
    }
    document.body.removeChild(textArea);
};

window.copyInputText = async (id) => {
    const el = document.getElementById(id);
    if (!el) return;
    window.copyTextToClipboard(el.value);
};

window.pasteInputText = async (id) => {
    const el = document.getElementById(id);
    if (!el) return;
    try {
        const text = await navigator.clipboard.readText();
        el.value = text;
        Swal.fire({
            toast: true,
            position: 'top-end',
            icon: 'success',
            title: 'Teks ditempel!',
            showConfirmButton: false,
            timer: 1500
        });
    } catch (err) {
        el.focus();
        Swal.fire({
            toast: true,
            position: 'top-end',
            icon: 'warning',
            title: 'Tempel Manual (Ctrl+V / Tahan & Paste)',
            text: 'Browser Anda memblokir penempelan otomatis (hanya diizinkan via HTTPS / localhost).',
            showConfirmButton: true
        });
    }
};

window.addGlobalCopyPasteButtons = () => {
    const processInput = (input) => {
        // Skip hidden, checkbox, radio, color, file, submit, button, reset, image, search, password
        const skipTypes = ['hidden', 'checkbox', 'radio', 'color', 'file', 'submit', 'button', 'reset', 'image', 'search', 'password'];
        if (input.tagName === 'INPUT' && skipTypes.includes(input.type)) return;
        if (input.id && (input.id.includes('search') || input.id === 'setting-drone-price')) return;
        
        // Skip inputs inside login screen or SweetAlert modals
        if (input.closest && (input.closest('.swal2-container') || input.closest('#login-container'))) return;

        // Skip if already added
        if (input.dataset.hasCopyPaste) return;
        input.dataset.hasCopyPaste = 'true';

        // Ensure input has an ID
        if (!input.id) {
            input.id = 'input-' + Math.random().toString(36).substr(2, 9);
        }

        const btnContainer = document.createElement('div');
        btnContainer.style.display = 'flex';
        btnContainer.style.gap = '5px';
        
        if (input.tagName === 'TEXTAREA') {
            btnContainer.style.flexDirection = 'column';
        }

        const copyBtn = document.createElement('button');
        copyBtn.type = 'button';
        copyBtn.title = 'Salin';
        copyBtn.innerHTML = '<i class="fa-regular fa-copy"></i>';
        copyBtn.style.cssText = 'background: #e2e8f0; border: 1px solid #cbd5e1; border-radius: 6px; width: 40px; cursor: pointer; color: #475569; transition: all 0.2s; flex-shrink: 0; display: flex; align-items: center; justify-content: center;';
        if (input.tagName === 'TEXTAREA') copyBtn.style.height = '35px';
        
        const pasteBtn = document.createElement('button');
        pasteBtn.type = 'button';
        pasteBtn.title = 'Tempel';
        pasteBtn.innerHTML = '<i class="fa-solid fa-paste"></i>';
        pasteBtn.style.cssText = 'background: #e2e8f0; border: 1px solid #cbd5e1; border-radius: 6px; width: 40px; cursor: pointer; color: #475569; transition: all 0.2s; flex-shrink: 0; display: flex; align-items: center; justify-content: center;';
        if (input.tagName === 'TEXTAREA') pasteBtn.style.height = '35px';

        copyBtn.onclick = (e) => { e.preventDefault(); window.copyInputText(input.id); };
        pasteBtn.onclick = (e) => { e.preventDefault(); window.pasteInputText(input.id); };

        btnContainer.appendChild(copyBtn);
        btnContainer.appendChild(pasteBtn);

        const parent = input.parentElement;
        const compStyle = window.getComputedStyle(parent);
        
        if (compStyle.display === 'flex' && parent.children.length > 1) {
            // If already in a flex container with other buttons (like image upload), append
            input.after(btnContainer);
            if (!input.style.flex) input.style.flex = '1';
        } else {
            // Wrap in new flex container
            const wrapper = document.createElement('div');
            wrapper.className = 'input-with-copy-paste';
            wrapper.style.display = 'flex';
            wrapper.style.gap = '5px';
            wrapper.style.width = '100%';
            
            if (input.style.marginTop) {
                wrapper.style.marginTop = input.style.marginTop;
                input.style.marginTop = '0';
            }
            if (input.tagName === 'TEXTAREA') {
                wrapper.style.alignItems = 'flex-start';
            } else {
                wrapper.style.alignItems = 'stretch';
            }

            parent.insertBefore(wrapper, input);
            wrapper.appendChild(input);
            wrapper.appendChild(btnContainer);
            input.style.flex = '1';
        }
    };

    // Process existing inputs
    const targetSelector = '.form-control, input[type="text"], input[type="number"], input[type="email"], input[type="url"], input[type="date"], input[type="datetime-local"], textarea';
    document.querySelectorAll(targetSelector).forEach(processInput);

    // Watch for new inputs (e.g. modals opening, dynamic tables)
    const observer = new MutationObserver((mutations) => {
        mutations.forEach(mutation => {
            mutation.addedNodes.forEach(node => {
                if (node.nodeType === 1) {
                    if (node.matches && node.matches(targetSelector)) {
                        processInput(node);
                    }
                    if (node.querySelectorAll) {
                        node.querySelectorAll(targetSelector).forEach(processInput);
                    }
                }
            });
        });
    });
    
    observer.observe(document.body, { childList: true, subtree: true });
};

// Start watching for inputs
setTimeout(window.addGlobalCopyPasteButtons, 1000);

// Helper upload file (Cloudinary direct + backend fallback)
async function uploadAdminFileToCloudinary(file) {
    try {
        const cloudName = 'mvhjuh83';
        const apiKey = '636819913243949';
        const apiSecret = 'Klov4BCszxgMpPmr_PUD9GFvgJw';
        const timestamp = Math.round(Date.now() / 1000);
        const strToSign = `timestamp=${timestamp}${apiSecret}`;

        const encoder = new TextEncoder();
        const data = encoder.encode(strToSign);
        const hashBuffer = await crypto.subtle.digest('SHA-1', data);
        const hashArray = Array.from(new Uint8Array(hashBuffer));
        const signature = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');

        const resourceType = (file.type && file.type.startsWith('video/')) ? 'video' : 'image';
        const cloudinaryFormData = new FormData();
        cloudinaryFormData.append('file', file);
        cloudinaryFormData.append('api_key', apiKey);
        cloudinaryFormData.append('timestamp', timestamp);
        cloudinaryFormData.append('signature', signature);

        const cloudinaryRes = await fetch(
            `https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/upload`,
            { method: 'POST', body: cloudinaryFormData }
        );
        if (cloudinaryRes.ok) {
            const result = await cloudinaryRes.json();
            return result.secure_url;
        }
    } catch (e) {
        console.warn('Direct Cloudinary upload fallback to backend upload:', e);
    }

    const formData = new FormData();
    formData.append('file', file);
    const uploadRes = await fetch(`${API_URL}/upload`, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${authToken}`
        },
        body: formData
    });
    if (uploadRes.ok) {
        const uploadData = await uploadRes.json();
        return uploadData.url;
    }
    throw new Error('Gagal mengunggah file gambar.');
}

// Preview Image for Coming Soon
window.previewComingSoonImage = (input) => {
    if (input.files && input.files[0]) {
        const reader = new FileReader();
        reader.onload = function(e) {
            const preview = document.getElementById('coming-soon-img-preview');
            if (preview) {
                preview.innerHTML = `<img src="${e.target.result}" style="width:100%; height:100%; object-fit:cover;">`;
            }
        }
        reader.readAsDataURL(input.files[0]);
    }
};

// Preview Image for High Season Event Banner
window.previewEventBannerImage = (input) => {
    if (input.files && input.files[0]) {
        const reader = new FileReader();
        reader.onload = function(e) {
            const preview = document.getElementById('event-banner-img-preview');
            if (preview) {
                preview.innerHTML = `<img src="${e.target.result}" style="width:100%; height:100%; object-fit:cover;">`;
            }
            const actions = document.getElementById('event-banner-actions');
            if (actions) actions.style.display = 'block';
        };
        reader.readAsDataURL(input.files[0]);
    }
};

window.removeEventBanner = () => {
    const input = document.getElementById('setting-event-banner-image');
    if (input) input.value = '';
    const urlInput = document.getElementById('setting-event-banner-url');
    if (urlInput) urlInput.value = '';
    const preview = document.getElementById('event-banner-img-preview');
    if (preview) {
        preview.innerHTML = `<span style="color: #b45309; font-size: 0.8rem; text-align: center; padding: 10px;"><i class="fa-solid fa-cloud-arrow-up" style="font-size:1.5rem; display:block; margin-bottom:5px; opacity:0.6;"></i>Belum ada banner</span>`;
    }
    const actions = document.getElementById('event-banner-actions');
    if (actions) actions.style.display = 'none';
};

window.saveGlobalSettings = async () => {
    const droneStatus = document.getElementById('setting-drone-status').value;
    const dronePriceRaw = document.getElementById('setting-drone-price').value || "";
    const dronePrice = dronePriceRaw.replace(/\./g, '');
    const maintenanceMode = document.getElementById('setting-maintenance-mode') ? document.getElementById('setting-maintenance-mode').checked : false;
    const aiMaintenanceMode = document.getElementById('setting-ai-maintenance') ? document.getElementById('setting-ai-maintenance').checked : false;
    const qrisMaintenanceMode = document.getElementById('setting-qris-maintenance') ? document.getElementById('setting-qris-maintenance').checked : false;
    const vaMaintenanceMode = document.getElementById('setting-va-maintenance') ? document.getElementById('setting-va-maintenance').checked : false;
    const manualMaintenanceMode = document.getElementById('setting-manual-maintenance') ? document.getElementById('setting-manual-maintenance').checked : false;

    // ====== EVENT MODE / HIGH SEASON ======
    const eventModeEl = document.getElementById('setting-event-mode');
    const eventMode = eventModeEl ? eventModeEl.checked : false;
    const eventNameEl = document.getElementById('setting-event-name');
    const eventName = eventNameEl ? eventNameEl.value.trim() : '';
    const eventPriceIncreaseEl = document.getElementById('setting-event-price-increase');
    const eventPriceIncrease = eventPriceIncreaseEl ? parseInt(eventPriceIncreaseEl.value.replace(/\./g, '').replace(/,/g, '')) || 0 : 0;
    const eventDesc = document.getElementById('setting-event-desc') ? document.getElementById('setting-event-desc').value.trim() : '';
    const eventMinDays = document.getElementById('setting-event-min-days') ? (parseInt(document.getElementById('setting-event-min-days').value) || 4) : 4;
    const eventBtnText = document.getElementById('setting-event-btn-text') ? document.getElementById('setting-event-btn-text').value.trim() : '';
    let eventBannerImage = document.getElementById('setting-event-banner-url') ? document.getElementById('setting-event-banner-url').value : '';
    const eventBannerImageInput = document.getElementById('setting-event-banner-image');
    // ====== END EVENT MODE ======
    
    // ====== COMING SOON EVENT ======
    const comingSoonModeEl = document.getElementById('setting-coming-soon-mode');
    const comingSoonEnabled = comingSoonModeEl ? comingSoonModeEl.checked : false;
    const comingSoonTitle = document.getElementById('setting-coming-soon-title') ? document.getElementById('setting-coming-soon-title').value.trim() : '';
    const comingSoonDate = document.getElementById('setting-coming-soon-date') ? document.getElementById('setting-coming-soon-date').value : '';
    const comingSoonDesc = document.getElementById('setting-coming-soon-desc') ? document.getElementById('setting-coming-soon-desc').value.trim() : '';
    let comingSoonImage = document.getElementById('setting-coming-soon-image-url') ? document.getElementById('setting-coming-soon-image-url').value : '';
    const comingSoonImageInput = document.getElementById('setting-coming-soon-image');

    // ====== GREETING / UCAPAN HARI RAYA ======
    const greetingEnabled = document.getElementById('setting-greeting-mode') ? document.getElementById('setting-greeting-mode').checked : false;
    const greetingPreset = document.getElementById('setting-greeting-preset') ? document.getElementById('setting-greeting-preset').value : 'custom';
    const greetingEyebrow = document.getElementById('setting-greeting-eyebrow') ? document.getElementById('setting-greeting-eyebrow').value.trim() : '';
    const greetingTitle = document.getElementById('setting-greeting-title') ? document.getElementById('setting-greeting-title').value.trim() : '';
    const greetingMessage = document.getElementById('setting-greeting-message') ? document.getElementById('setting-greeting-message').value.trim() : '';
    const greetingBtnText = document.getElementById('setting-greeting-btn-text') ? document.getElementById('setting-greeting-btn-text').value.trim() : '';
    let greetingImage = document.getElementById('setting-greeting-image-url') ? document.getElementById('setting-greeting-image-url').value : '';
    const greetingImageInput = document.getElementById('setting-greeting-image');

    // ====== THEME MODE ======
    const themeEnabled = document.getElementById('setting-theme-mode') ? document.getElementById('setting-theme-mode').checked : false;
    const themePreset = document.getElementById('setting-theme-preset') ? document.getElementById('setting-theme-preset').value : 'default';
    const themeName = document.getElementById('setting-theme-name') ? document.getElementById('setting-theme-name').value.trim() : '';
    const themeColors = {
        primaryGreen: document.getElementById('theme-color-primary')?.value || '#0B5D4B',
        secondaryGreen: document.getElementById('theme-color-secondary')?.value || '#107E66',
        primaryBlue: document.getElementById('theme-color-blue')?.value || '#0F3D5E',
        accentGold: document.getElementById('theme-color-gold')?.value || '#B87333',
        bgLight: document.getElementById('theme-color-bg')?.value || '#F7F4EE',
        headerBg: document.getElementById('theme-color-header')?.value || '#102126'
    };
    let themeImage = document.getElementById('setting-theme-image-url') ? document.getElementById('setting-theme-image-url').value : '';
    const themeImageInput = document.getElementById('setting-theme-image');
    
    try {
        Swal.fire({title: 'Menyimpan...', allowOutsideClick: false, didOpen: () => {Swal.showLoading()}});
        
        // Upload High Season Banner if selected
        if (eventBannerImageInput && eventBannerImageInput.files.length > 0) {
            Swal.update({title: 'Mengunggah banner High Season...'});
            eventBannerImage = await uploadAdminFileToCloudinary(eventBannerImageInput.files[0]);
            if (document.getElementById('setting-event-banner-url')) {
                document.getElementById('setting-event-banner-url').value = eventBannerImage;
            }
        }

        // Upload Coming Soon image if selected
        if (comingSoonImageInput && comingSoonImageInput.files.length > 0) {
            Swal.update({title: 'Mengunggah gambar Coming Soon...'});
            comingSoonImage = await uploadAdminFileToCloudinary(comingSoonImageInput.files[0]);
            if (document.getElementById('setting-coming-soon-image-url')) {
                document.getElementById('setting-coming-soon-image-url').value = comingSoonImage;
            }
        }

        // Upload Greeting image if selected
        if (greetingImageInput && greetingImageInput.files.length > 0) {
            Swal.update({title: 'Mengunggah gambar ucapan...'});
            greetingImage = await uploadAdminFileToCloudinary(greetingImageInput.files[0]);
            if (document.getElementById('setting-greeting-image-url')) {
                document.getElementById('setting-greeting-image-url').value = greetingImage;
            }
        }

        // Upload Theme image if selected
        if (themeImageInput && themeImageInput.files.length > 0) {
            Swal.update({title: 'Mengunggah gambar tema...'});
            themeImage = await uploadAdminFileToCloudinary(themeImageInput.files[0]);
            if (document.getElementById('setting-theme-image-url')) {
                document.getElementById('setting-theme-image-url').value = themeImage;
            }
            themeImageInput.value = '';
        }

        Swal.update({title: 'Menyimpan pengaturan...'});
        const res = await fetch(`${API_URL}/settings`, {
            method: 'PUT',
            headers: getAuthHeaders(),
            body: JSON.stringify({ 
                droneAvailable: droneStatus, 
                dronePrice: dronePrice,
                maintenanceMode: maintenanceMode,
                aiMaintenanceMode: aiMaintenanceMode,
                qrisMaintenanceMode: qrisMaintenanceMode,
                vaMaintenanceMode: vaMaintenanceMode,
                manualMaintenanceMode: manualMaintenanceMode,
                eventMode: eventMode,
                eventName: eventName,
                eventPriceIncrease: eventPriceIncrease,
                eventDesc: eventDesc,
                eventMinDays: eventMinDays,
                eventBtnText: eventBtnText,
                eventBannerImage: eventBannerImage,
                comingSoonEnabled: comingSoonEnabled,
                comingSoonTitle: comingSoonTitle,
                comingSoonDate: comingSoonDate,
                comingSoonDesc: comingSoonDesc,
                comingSoonImage: comingSoonImage,
                greetingEnabled: greetingEnabled,
                greetingPreset: greetingPreset,
                greetingEyebrow: greetingEyebrow,
                greetingTitle: greetingTitle,
                greetingMessage: greetingMessage,
                greetingBtnText: greetingBtnText,
                greetingImage: greetingImage,
                themeEnabled: themeEnabled,
                themePreset: themePreset,
                themeName: themeName,
                themeColors: themeColors,
                themeImage: themeImage
            })
        });
        if (res.ok) {
            const eventMsg = eventMode 
                ? `🔥 Mode High Season "${eventName || 'High Season'}" AKTIF! Banner tampil di web utama.` 
                : 'Pengaturan berhasil disimpan.';
            Swal.fire({icon: 'success', title: 'Berhasil', text: eventMsg, confirmButtonColor: '#22c55e'});
        } else {
            const errJson = await res.json().catch(() => ({}));
            const errDetail = errJson.error || errJson.message || `HTTP ${res.status}`;
            Swal.fire({icon: 'error', title: 'Gagal', text: `Gagal menyimpan pengaturan: ${errDetail}`, confirmButtonColor: '#22c55e'});
        }
    } catch (e) {
        Swal.fire({icon: 'error', title: 'Error', text: e.message, confirmButtonColor: '#22c55e'});
    }
};

let analyticsChartInstance = null;

window.fetchVisitorAnalytics = async () => {
    try {
        const token = localStorage.getItem("token");
        if (!token) return;

        const res = await fetch(`${API_URL}/analytics/stats`, {
            headers: { "Authorization": `Bearer ${token}` }
        });
        const data = await res.json();
        
        if (data.success && data.logs) {
            const logs = data.logs;
            
            // 1. Hitung Total Pageviews
            document.getElementById("analytics-total-views").innerText = logs.length;
            
            // 2. Hitung Unique Visitors (berdasarkan ipHash)
            const uniqueVisitors = new Set(logs.map(log => log.ipHash));
            document.getElementById("analytics-unique-visitors").innerText = uniqueVisitors.size;
            
            // 3. Render Tabel (50 Terakhir)
            const tbody = document.getElementById("analytics-table-body");
            tbody.innerHTML = '';
            const recentLogs = logs.slice(0, 50);
            
            if (recentLogs.length === 0) {
                tbody.innerHTML = '<tr><td colspan="4" class="text-center">Belum ada data pengunjung.</td></tr>';
            } else {
                recentLogs.forEach(log => {
                    const date = new Date(log.timestamp).toLocaleString('id-ID');
                    
                    // Ekstrak nama browser dari userAgent untuk tampilan yang lebih bersih
                    let browser = "Unknown";
                    if (log.userAgent.includes("Firefox")) browser = "Firefox";
                    else if (log.userAgent.includes("Chrome")) browser = "Chrome";
                    else if (log.userAgent.includes("Safari")) browser = "Safari";
                    else if (log.userAgent.includes("Edge")) browser = "Edge";
                    else browser = log.userAgent.substring(0, 30) + "...";
                    
                    // Deteksi mobile
                    const isMobile = log.screenWidth > 0 && log.screenWidth <= 768;
                    const deviceIcon = isMobile ? '<i class="fa-solid fa-mobile-screen"></i>' : '<i class="fa-solid fa-desktop"></i>';

                    tbody.innerHTML += `
                        <tr>
                            <td>${date}</td>
                            <td><span style="background: #e2e8f0; padding: 2px 6px; border-radius: 4px; font-family: monospace;">${log.path}</span></td>
                            <td>${deviceIcon} ${browser}</td>
                            <td>${log.screenWidth || '?'}px</td>
                        </tr>
                    `;
                });
            }
            
            // 4. Render Chart.js (Tren 7 Hari Terakhir)
            renderAnalyticsChart(logs);
        } else {
            document.getElementById("analytics-table-body").innerHTML = `<tr><td colspan="4" class="text-center text-danger">Gagal memuat data dari server.</td></tr>`;
        }
    } catch (e) {
        console.error("Gagal mengambil data analytics:", e);
        document.getElementById("analytics-table-body").innerHTML = `<tr><td colspan="4" class="text-center text-danger">Gagal mengambil data analytics: ${e.message}</td></tr>`;
    }
};

const renderAnalyticsChart = (logs) => {
    const ctx = document.getElementById('analyticsChart');
    if (!ctx) return;
    
    // Siapkan label 7 hari terakhir
    const dates = [];
    const pageviews = [];
    const uniqueVisits = [];
    
    for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const dateString = d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short' });
        dates.push(dateString);
        
        // Filter log untuk hari ini
        const logsOnDay = logs.filter(log => {
            const logDate = new Date(log.timestamp);
            return logDate.getDate() === d.getDate() && logDate.getMonth() === d.getMonth();
        });
        
        pageviews.push(logsOnDay.length);
        const unique = new Set(logsOnDay.map(l => l.ipHash)).size;
        uniqueVisits.push(unique);
    }

    if (analyticsChartInstance) {
        analyticsChartInstance.destroy();
    }

    analyticsChartInstance = new Chart(ctx, {
        type: 'line',
        data: {
            labels: dates,
            datasets: [
                {
                    label: 'Pageviews',
                    data: pageviews,
                    borderColor: '#2563eb', // primary-blue
                    backgroundColor: 'rgba(37, 99, 235, 0.1)',
                    borderWidth: 2,
                    fill: true,
                    tension: 0.4
                },
                {
                    label: 'Unique Visitors',
                    data: uniqueVisits,
                    borderColor: '#10b981', // primary-green
                    backgroundColor: 'rgba(16, 185, 129, 0.1)',
                    borderWidth: 2,
                    fill: true,
                    tension: 0.4
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: { precision: 0 }
                }
            },
            plugins: {
                legend: { position: 'top' }
            }
        }
    });
};

// Panggil saat halaman dimuat (setelah semua fungsi siap)
checkAuth();

// --- PROMOS LOGIC ---
let promosData = [];
async function loadPromos() {
    try {
        const res = await fetch(`${API_URL}/promos`, { headers: getAuthHeaders() });
        if (!res.ok) throw new Error('Failed to load promos');
        promosData = await res.json();
        renderPromos();
    } catch (error) {
        console.error(error);
        Swal.fire('Error', 'Gagal memuat promo', 'error');
    }
}

function renderPromos() {
    const tbody = document.getElementById('promos-tbody');
    if (!tbody) return;
    
    tbody.innerHTML = promosData.map(p => {
        const discountStr = p.discountType === 'percent' ? `${p.discountValue}% ${p.maxDiscount ? '(Max: Rp ' + p.maxDiscount.toLocaleString('id-ID') + ')' : ''}` : `Rp ${p.discountValue.toLocaleString('id-ID')}`;
        const validStr = p.validUntil ? new Date(p.validUntil).toLocaleDateString('id-ID') : 'Tanpa Batas';
        const used = p.usedCount || 0;
        const limitStr = p.usageLimit ? `${used}/${p.usageLimit} dipakai` : 'Tanpa Batas';
        const isExhausted = p.usageLimit && used >= p.usageLimit;
        const statusBadge = isExhausted 
            ? `<span class="badge bg-danger">Habis (${used}/${p.usageLimit})</span>` 
            : (p.isActive ? '<span class="badge bg-success">Aktif</span>' : '<span class="badge bg-secondary">Tidak Aktif</span>');
        
        let itemName = 'Semua Paket & Armada';
        let itemMeta = null;
        if (p.itemId) {
            const found = typeof allAdminItems !== 'undefined' ? allAdminItems.find(i => i.id === p.itemId) : null;
            const title = found ? found.title : (window.globalItems?.find(i => i.id === p.itemId)?.title || 'Item Khusus');
            itemMeta = window.getItemCategoryMeta(title, found?.category);
            itemName = title;
        }
        
        return `
        <tr>
            <td style="font-weight: bold; color: var(--primary-blue);">${p.code}<br><span style="font-size:0.75rem; color:#64748b; font-weight:normal; display:inline-flex; align-items:center; gap:4px; margin-top:2px;">${itemMeta ? `<i class="fa-solid ${itemMeta.icon}" style="color:${itemMeta.color};"></i>` : '<i class="fa-solid fa-check-double" style="color:#16a34a;"></i>'} ${itemName}</span></td>
            <td>${discountStr}<br><span style="font-size:0.75rem; color:#0284c7; font-weight:600;"><i class="fa-solid fa-users"></i> Kuota: ${limitStr}</span></td>
            <td>${validStr}</td>
            <td>${statusBadge}</td>
            <td>
                <button class="btn btn-sm" style="background:#f59e0b;color:white;" onclick="editPromo('${p.id}')"><i class="fa-solid fa-edit"></i> Edit</button>
                <button class="btn btn-sm btn-danger" onclick="deletePromo('${p.id}')"><i class="fa-solid fa-trash"></i> Hapus</button>
            </td>
        </tr>
        `;
    }).join('');
}

async function populatePromoItems() {
    const sel = document.getElementById('promo-item');
    if (!sel) return;
    const currentVal = sel.value;
    sel.innerHTML = '<option value="">-- Memuat paket... --</option>';
    try {
        // Always fetch fresh from API to ensure items are available
        const res = await fetch(`${API_URL}/items`);
        const items = await res.json();
        sel.innerHTML = '<option value="">-- Semua Paket & Armada --</option>';
        items.forEach(item => {
            const meta = window.getItemCategoryMeta(item.title, item.category);
            sel.innerHTML += `<option value="${item.id}">[${meta.label}] ${item.title}</option>`;
        });
    } catch (e) {
        sel.innerHTML = '<option value="">-- Semua Paket & Armada --</option>';
        console.error('Failed to load items for promo dropdown', e);
    }
    sel.value = currentVal;
}

  const addPromoBtnRef = document.getElementById('add-promo-btn');
  if(addPromoBtnRef) addPromoBtnRef.onclick = () => window.openPromoModal();
  
  window.openPromoModal = async (promo = null) => {
    await populatePromoItems();
    document.getElementById('promo-form').reset();
    if (promo) {
        document.getElementById('promo-modal-title').innerText = 'Edit Promo';
        document.getElementById('promo-id').value = promo.id;
        document.getElementById('promo-item').value = promo.itemId || '';
        document.getElementById('promo-code').value = promo.code;
        document.getElementById('promo-type').value = promo.discountType;
        document.getElementById('promo-value').value = promo.discountValue;
        document.getElementById('promo-max').value = promo.maxDiscount || '';
        document.getElementById('promo-valid').value = promo.validUntil || '';
        document.getElementById('promo-limit').value = promo.usageLimit || '';
        document.getElementById('promo-active').checked = promo.isActive;
    } else {
        document.getElementById('promo-modal-title').innerText = 'Tambah Promo';
        document.getElementById('promo-id').value = '';
        document.getElementById('promo-item').value = '';
        document.getElementById('promo-limit').value = '';
    }
    document.getElementById('promo-modal').style.display = 'block';
};

window.closePromoModal = () => {
    document.getElementById('promo-modal').style.display = 'none';
};

if (document.getElementById('promo-form')) {
    document.getElementById('promo-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const id = document.getElementById('promo-id').value;
        const itemId = document.getElementById('promo-item').value;
        const data = {
            itemId: itemId || null,
            code: document.getElementById('promo-code').value,
            discountType: document.getElementById('promo-type').value,
            discountValue: Number(document.getElementById('promo-value').value),
            maxDiscount: document.getElementById('promo-max').value ? Number(document.getElementById('promo-max').value) : null,
            validUntil: document.getElementById('promo-valid').value || null,
            usageLimit: document.getElementById('promo-limit').value ? Number(document.getElementById('promo-limit').value) : null,
            isActive: document.getElementById('promo-active').checked
        };
        
        const method = id ? 'PUT' : 'POST';
        const url = id ? `${API_URL}/promos/${id}` : `${API_URL}/promos`;
        
        try {
            const res = await fetch(url, {
                method,
                headers: getAuthHeaders(),
                body: JSON.stringify(data)
            });
            
            if (res.ok) {
                Swal.fire('Sukses', `Promo berhasil ${id ? 'diperbarui' : 'ditambahkan'}`, 'success');
                closePromoModal();
                loadPromos();
            } else {
                throw new Error('Server error');
            }
        } catch (error) {
            console.error(error);
            Swal.fire('Error', 'Gagal menyimpan promo', 'error');
        }
    });
}

window.editPromo = (id) => {
    const promo = promosData.find(p => p.id === id);
    if (promo) openPromoModal(promo);
};

window.deletePromo = async (id) => {
    const res = await Swal.fire({
        title: 'Hapus Promo?',
        text: 'Tindakan ini tidak bisa dibatalkan.',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#ef4444',
        cancelButtonColor: '#64748b',
        confirmButtonText: 'Ya, hapus!'
    });
    
    if (res.isConfirmed) {
        try {
            const req = await fetch(`${API_URL}/promos/${id}`, {
                method: 'DELETE',
                headers: getAuthHeaders()
            });
            if (req.ok) {
                Swal.fire('Terhapus!', 'Promo telah dihapus.', 'success');
                loadPromos();
            }
        } catch (error) {
            Swal.fire('Error', 'Gagal menghapus promo', 'error');
        }
    }
};

// --- BLOGS LOGIC ---
let blogsData = [];
async function loadBlogs() {
    try {
        const res = await fetch(`${API_URL}/blogs?list=true`);
        if (!res.ok) throw new Error('Failed to load blogs');
        blogsData = await res.json();
        renderBlogs();
    } catch (error) {
        console.error(error);
        Swal.fire('Error', 'Gagal memuat artikel blog', 'error');
    }
}

function renderBlogs() {
    const tbody = document.getElementById('blogs-tbody');
    if (!tbody) return;
    
    tbody.innerHTML = blogsData.map(b => {
        return `
        <tr>
            <td><img src="${b.coverImage || 'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&q=80&w=600'}" alt="${b.title}" style="width: 80px; height: 50px; object-fit: cover; border-radius: 8px;"></td>
            <td style="font-weight: 600; color: var(--primary-blue);">${b.title}</td>
            <td style="color: #64748b; font-size: 0.85rem;">/${b.slug}</td>
            <td><span class="badge bg-secondary"><i class="fa-solid fa-eye"></i> ${b.views || 0}</span></td>
            <td>
                <button class="btn btn-sm" style="background:#f59e0b;color:white;" onclick="editBlog('${b.id}')"><i class="fa-solid fa-edit"></i> Edit</button>
                <button class="btn btn-sm btn-danger" onclick="deleteBlog('${b.id}')"><i class="fa-solid fa-trash"></i> Hapus</button>
            </td>
        </tr>
        `;
    }).join('');
}

  const addBlogBtnRef = document.getElementById('add-blog-btn');
  if(addBlogBtnRef) addBlogBtnRef.onclick = () => window.openBlogModal();
  
  window.openBlogModal = (blog = null) => {
    document.getElementById('blog-form').reset();
    if (blog) {
        document.getElementById('blog-modal-title').innerText = 'Edit Artikel Blog';
        document.getElementById('blog-id').value = blog.id;
        document.getElementById('blog-title').value = blog.title;
        document.getElementById('blog-summary').value = blog.summary;
        document.getElementById('blog-image').value = blog.coverImage || '';
        document.getElementById('blog-content').value = blog.content || '';
        document.getElementById('blog-tags').value = (blog.tags || []).join(', ');
    } else {
        document.getElementById('blog-modal-title').innerText = 'Tambah Artikel Blog';
        document.getElementById('blog-id').value = '';
    }
    document.getElementById('blog-modal').style.display = 'block';
};

window.closeBlogModal = () => {
    document.getElementById('blog-modal').style.display = 'none';
};

if (document.getElementById('blog-form')) {
    document.getElementById('blog-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const id = document.getElementById('blog-id').value;
        const data = {
            title: document.getElementById('blog-title').value,
            summary: document.getElementById('blog-summary').value,
            coverImage: document.getElementById('blog-image').value,
            content: document.getElementById('blog-content').value,
            tags: document.getElementById('blog-tags').value
        };
        
        const method = id ? 'PUT' : 'POST';
        const url = id ? `${API_URL}/blogs/${id}` : `${API_URL}/blogs`;
        
        // Show loading state
        Swal.fire({
            title: 'Menyimpan...',
            allowEscapeKey: false,
            allowOutsideClick: false,
            didOpen: () => { Swal.showLoading(); }
        });
        
        try {
            const res = await fetch(url, {
                method,
                headers: getAuthHeaders(),
                body: JSON.stringify(data)
            });
            
            if (res.ok) {
                Swal.fire('Sukses', `Artikel berhasil ${id ? 'diperbarui' : 'ditambahkan'}`, 'success');
                closeBlogModal();
                loadBlogs();
            } else {
                throw new Error('Server error');
            }
        } catch (error) {
            console.error(error);
            Swal.fire('Error', 'Gagal menyimpan artikel blog', 'error');
        }
    });
}

window.editBlog = async (id) => {
    // We need to fetch full blog data to get content
    try {
        Swal.fire({
            title: 'Memuat...',
            allowEscapeKey: false,
            allowOutsideClick: false,
            didOpen: () => { Swal.showLoading(); }
        });
        
        const res = await fetch(`${API_URL}/blogs/${id}`);
        if (!res.ok) throw new Error('Not found');
        const blog = await res.json();
        
        Swal.close();
        openBlogModal(blog);
    } catch (e) {
        Swal.fire('Error', 'Gagal memuat data artikel', 'error');
    }
};

window.deleteBlog = async (id) => {
    const res = await Swal.fire({
        title: 'Hapus Artikel?',
        text: 'Tindakan ini tidak bisa dibatalkan.',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#ef4444',
        cancelButtonColor: '#64748b',
        confirmButtonText: 'Ya, hapus!'
    });
    
    if (res.isConfirmed) {
        try {
            const req = await fetch(`${API_URL}/blogs/${id}`, {
                method: 'DELETE',
                headers: getAuthHeaders()
            });
            if (req.ok) {
                Swal.fire('Terhapus!', 'Artikel telah dihapus.', 'success');
                loadBlogs();
            }
        } catch (error) {
            Swal.fire('Error', 'Gagal menghapus artikel', 'error');
        }
    }
};

// ==========================================
// AI CHAT HISTORY SECURITY & VERIFICATION
// ==========================================
window.promptAiChatsAuth = async () => {
    const targetEmail = 'ridhosandhika18022022@gmail.com';
    
    const { value: formValues } = await Swal.fire({
        title: '<i class="fa-solid fa-shield-halved" style="color:#10b981;"></i> Verifikasi Keamanan',
        html: `
            <div style="text-align: left; font-size: 0.95rem; color: #334155;">
                <p style="margin-bottom: 14px; line-height: 1.5; color: #475569;">
                    Fitur <b>Riwayat Chat AI</b> terproteksi. Silakan masukkan <b>PIN Keamanan</b> atau verifikasi kata sandi akun <b>${targetEmail}</b>.
                </p>
                <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px; margin-bottom: 12px;">
                    <label style="font-weight: 600; font-size: 0.85rem; color: #334155; display: block; margin-bottom: 6px;">
                        <i class="fa-solid fa-key" style="color: #3b82f6;"></i> Opsi 1: Masukkan PIN Keamanan
                    </label>
                    <input type="password" id="swal-ai-pin" class="swal2-input" placeholder="Masukkan PIN Keamanan..." style="margin: 0; width: 100%; box-sizing: border-box; font-size: 1rem; letter-spacing: 2px;" autocomplete="off" />
                </div>
                
                <div style="text-align: center; margin: 10px 0; color: #94a3b8; font-weight: 600; font-size: 0.8rem;">
                    — ATAU —
                </div>

                <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px;">
                    <label style="font-weight: 600; font-size: 0.85rem; color: #334155; display: block; margin-bottom: 6px;">
                        <i class="fa-solid fa-envelope" style="color: #10b981;"></i> Opsi 2: Email & Kata Sandi Akun
                    </label>
                    <input type="email" id="swal-ai-email" class="swal2-input" value="${targetEmail}" readonly style="margin: 0 0 8px 0; width: 100%; box-sizing: border-box; background: #e2e8f0; color: #334155; font-size: 0.9rem;" />
                    <input type="password" id="swal-ai-password" class="swal2-input" placeholder="Masukkan kata sandi email di atas..." style="margin: 0; width: 100%; box-sizing: border-box; font-size: 0.95rem;" autocomplete="current-password" />
                </div>
            </div>
        `,
        focusConfirm: false,
        showCancelButton: true,
        confirmButtonText: '<i class="fa-solid fa-unlock"></i> Buka Akses',
        cancelButtonText: 'Batal',
        confirmButtonColor: '#10b981',
        cancelButtonColor: '#64748b',
        preConfirm: () => {
            const pin = document.getElementById('swal-ai-pin')?.value?.trim();
            const email = document.getElementById('swal-ai-email')?.value?.trim();
            const password = document.getElementById('swal-ai-password')?.value;
            
            if (!pin && !password) {
                Swal.showValidationMessage('Harap masukkan PIN atau kata sandi!');
                return false;
            }
            return { pin, email, password };
        }
    });

    if (!formValues) {
        window.showTab('items');
        return;
    }

    const { pin, email, password } = formValues;
    const customPin = localStorage.getItem('ai_chats_pin');
    const validPins = ['18022022', '180222'];
    if (customPin) validPins.push(customPin.trim());

    let isVerified = false;

    if (pin && validPins.includes(pin)) {
        isVerified = true;
    } else if (password) {
        Swal.fire({
            title: 'Memverifikasi Kredensial...',
            allowOutsideClick: false,
            didOpen: () => Swal.showLoading()
        });

        try {
            const token = localStorage.getItem('adminToken');
            const res = await fetch(`${API_URL}/ai/verify-access`, {
                method: 'POST',
                headers: { 
                    'Content-Type': 'application/json',
                    ...(token ? { 'Authorization': `Bearer ${token}` } : {})
                },
                body: JSON.stringify({ email, password })
            });
            const data = await res.json();
            if (res.ok && data.success) {
                isVerified = true;
            } else {
                throw new Error(data.message || 'Kata sandi salah.');
            }
        } catch(err) {
            Swal.fire({
                icon: 'error',
                title: 'Akses Ditolak!',
                text: err.message || 'Verifikasi gagal. Pastikan kata sandi benar.',
                confirmButtonColor: '#ef4444'
            });
            window.showTab('items');
            return;
        }
    } else if (pin) {
        try {
            const res = await fetch(`${API_URL}/ai/verify-access`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ pin })
            });
            const data = await res.json();
            if (res.ok && data.success) {
                isVerified = true;
            }
        } catch(e) {}
    }

    if (isVerified) {
        sessionStorage.setItem('ai_chats_unlocked', 'true');
        Swal.fire({
            icon: 'success',
            title: 'Akses Terbuka!',
            text: 'Riwayat Chat AI berhasil dibuka.',
            timer: 1500,
            showConfirmButton: false
        });
        
        document.querySelectorAll(".sidebar-menu a").forEach(el => el.classList.remove("active"));
        const link = document.querySelector(`.sidebar-menu a[onclick*="showTab('ai-chats')"]`);
        if (link) link.classList.add("active");

        const aiChatsSection = document.getElementById("ai-chats-section");
        if (aiChatsSection) {
            aiChatsSection.style.display = "block";
            fetchAdminAiChats();
        }
    } else {
        Swal.fire({
            icon: 'error',
            title: 'Akses Ditolak!',
            text: 'PIN atau kredensial yang Anda masukkan tidak sesuai.',
            confirmButtonColor: '#ef4444'
        });
        window.showTab('items');
    }
};

window.lockAiChats = () => {
    sessionStorage.removeItem('ai_chats_unlocked');
    window.showTab('items');
    Swal.fire({
        icon: 'info',
        title: 'Akses Dikunci',
        text: 'Riwayat Chat AI telah dikunci kembali.',
        timer: 1800,
        showConfirmButton: false
    });
};

window.changeAiChatPin = async () => {
    const { value: currentPin } = await Swal.fire({
        title: 'Ubah PIN Riwayat Chat AI',
        text: 'Masukkan PIN saat ini:',
        input: 'password',
        inputPlaceholder: 'PIN Lama',
        showCancelButton: true,
        confirmButtonText: 'Lanjut',
        cancelButtonText: 'Batal'
    });
    
    if (!currentPin) return;

    const savedPin = localStorage.getItem('ai_chats_pin') || '18022022';
    if (currentPin !== savedPin && currentPin !== '18022022' && currentPin !== '180222') {
        Swal.fire('Gagal', 'PIN lama tidak cocok!', 'error');
        return;
    }

    const { value: newPin } = await Swal.fire({
        title: 'PIN Baru',
        text: 'Masukkan PIN baru (minimal 6 digit):',
        input: 'password',
        inputPlaceholder: 'PIN Baru',
        showCancelButton: true,
        confirmButtonText: 'Simpan PIN',
        cancelButtonText: 'Batal',
        preConfirm: (val) => {
            if (!val || val.length < 4) {
                Swal.showValidationMessage('PIN minimal 4 - 8 digit!');
                return false;
            }
            return val;
        }
    });

    if (newPin) {
        localStorage.setItem('ai_chats_pin', newPin);
        Swal.fire('Berhasil', 'PIN Riwayat Chat AI berhasil diperbarui!', 'success');
    }
};

// ==========================================
// AI CHAT HISTORY MANAGEMENT
// ==========================================
window.fetchAdminAiChats = async () => {
    try {
        const token = localStorage.getItem('adminToken');
        const response = await fetch(`${API_URL}/ai/sessions`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const data = await response.json();
        
        const tbody = document.getElementById('admin-ai-chats-table');
        tbody.innerHTML = '';
        
        if (!data.success) {
            tbody.innerHTML = `<tr><td colspan="5" class="text-center text-danger">API Error: ${data.message} ${data.error ? '('+data.error+')' : ''}</td></tr>`;
            return;
        }

        if (data.data.length > 0) {
            data.data.forEach(session => {
                const tr = document.createElement('tr');
                const lastUpdate = new Date(session.lastUpdate).toLocaleString('id-ID');
                const msgCount = (session.history || []).filter(msg => msg.role === 'user').length;
                
                tr.innerHTML = `
                    <td>${lastUpdate}</td>
                    <td>${session.sessionId}</td>
                    <td>
                        <span class="badge ${session.isGuest ? 'bg-secondary' : 'bg-primary'}" style="padding: 5px 10px; border-radius: 4px; color: white; background: ${session.isGuest ? '#6b7280' : '#3b82f6'};">
                            ${session.isGuest ? 'Guest' : 'Member'}
                        </span>
                    </td>
                    <td>${msgCount}</td>
                    <td>
                        <button class="btn btn-sm" style="background: #10b981; color: white;" onclick='viewChatHistory(${JSON.stringify(session.history || []).replace(/'/g, "&#39;")})'>
                            <i class="fa-solid fa-eye"></i> Lihat
                        </button>
                    </td>
                `;
                tbody.appendChild(tr);
            });
        } else {
            tbody.innerHTML = '<tr><td colspan="5" class="text-center">Belum ada riwayat chat AI.</td></tr>';
        }
    } catch (error) {
        console.error('Error fetching AI chats:', error);
        document.getElementById('admin-ai-chats-table').innerHTML = '<tr><td colspan="5" class="text-center text-danger">Gagal memuat riwayat.</td></tr>';
    }
    window.fetchAdminAiRatings();
};

window.fetchAdminAiRatings = async () => {
    try {
        const token = localStorage.getItem('adminToken');
        const response = await fetch(`${API_URL}/ai/ratings`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        let data;
        try {
            data = await response.json();
        } catch (err) {
            console.error('Backend returned non-JSON response (possibly not restarted):', err);
            document.getElementById('admin-ai-ratings-table').innerHTML = '<tr><td colspan="3" class="text-center text-danger">Gagal memuat rating (Server belum di-restart / API tidak ditemukan).</td></tr>';
            return;
        }
        
        const tbody = document.getElementById('admin-ai-ratings-table');
        tbody.innerHTML = '';
        
        if (!data.success) {
            tbody.innerHTML = `<tr><td colspan="3" class="text-center text-danger">API Error: ${data.message}</td></tr>`;
            return;
        }

        if (data.data.length > 0) {
            let totalRating = 0;
            data.data.forEach(rating => {
                totalRating += parseInt(rating.rating) || 0;
                const tr = document.createElement('tr');
                const lastUpdate = new Date(rating.createdAt).toLocaleString('id-ID');
                let starsHtml = '';
                for(let i=0; i<5; i++) {
                    starsHtml += `<i class="fa-solid fa-star" style="color: ${i < rating.rating ? '#fbbf24' : '#cbd5e1'};"></i>`;
                }
                
                tr.innerHTML = `
                    <td>${lastUpdate}</td>
                    <td>${rating.sessionId}</td>
                    <td>${starsHtml} (${rating.rating}/5)</td>
                `;
                tbody.appendChild(tr);
            });
            
            const averageRating = (totalRating / data.data.length).toFixed(1);
            const titleEl = document.getElementById('aira-rating-title');
            if (titleEl) {
                titleEl.innerHTML = `
                    <div style="display: flex; flex-wrap: wrap; align-items: center; gap: 10px;">
                        <span>Rating & Feedback AIRA ⭐</span>
                        <span style="font-size:0.9rem; background:#fef3c7; color:#b45309; padding:4px 12px; border-radius:20px; font-weight:600; white-space:nowrap; border:1px solid #fde68a;">
                            Rata-rata: ${averageRating} / 5.0
                        </span>
                    </div>
                `;
            }
        } else {
            tbody.innerHTML = '<tr><td colspan="3" class="text-center">Belum ada rating.</td></tr>';
            const titleEl = document.getElementById('aira-rating-title');
            if (titleEl) {
                titleEl.innerHTML = `
                    <div style="display: flex; flex-wrap: wrap; align-items: center; gap: 10px;">
                        <span>Rating & Feedback AIRA ⭐</span>
                        <span style="font-size:0.9rem; background:#f1f5f9; color:#64748b; padding:4px 12px; border-radius:20px; font-weight:600; white-space:nowrap; border:1px solid #e2e8f0;">
                            Belum ada rating
                        </span>
                    </div>
                `;
            }
        }
    } catch (error) {
        console.error('Error fetching AI ratings:', error);
        document.getElementById('admin-ai-ratings-table').innerHTML = '<tr><td colspan="3" class="text-center text-danger">Gagal memuat rating.</td></tr>';
    }
};

window.viewChatHistory = (history) => {
    let html = '<div style="text-align: left; max-height: 400px; overflow-y: auto; background: #f8fafc; padding: 15px; border-radius: 8px;">';
    
    if (!history || history.length === 0) {
        html += '<p>Tidak ada pesan.</p>';
    } else {
        history.forEach(msg => {
            const role = msg.role === 'user' ? 'User' : 'AI';
            const color = msg.role === 'user' ? '#1d4ed8' : '#ca8a04';
            const bg = msg.role === 'user' ? '#dbeafe' : '#fef3c7';
            const text = msg.parts[0].text;
            html += `
                <div style="margin-bottom: 10px; padding: 10px; border-radius: 6px; background: ${bg}; border-left: 4px solid ${color};">
                    <strong>${role}:</strong><br>
                    <span style="font-size: 0.9rem; white-space: pre-wrap;">${text}</span>
                </div>
            `;
        });
    }
    html += '</div>';

    Swal.fire({
        title: 'Detail Chat',
        html: html,
        width: 600,
        showCloseButton: true,
        showConfirmButton: true,
        confirmButtonText: '<i class="fa-solid fa-brain"></i> Ajari AI dari Chat Ini',
        confirmButtonColor: '#3b82f6',
        showCancelButton: true,
        cancelButtonText: 'Tutup'
    }).then((result) => {
        if (result.isConfirmed) {
            Swal.close();
            showAddRuleModal();
        }
    });
};

// --- IMAGE UPLOAD TO CLOUDINARY VIA API ---
window.uploadImageToServer = async function(fileInput, targetInputId) {
    const file = fileInput.files[0];
    if (!file) return;

    const targetInput = document.getElementById(targetInputId);
    const btn = fileInput.nextElementSibling;
    const originalText = btn.innerHTML;
    
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Mengunggah...';
    btn.disabled = true;

    const formData = new FormData();
    formData.append('file', file);

    try {
        const response = await fetch('/api/upload', {
            method: 'POST',
            body: formData,
            headers: {
                'Authorization': 'Bearer ' + localStorage.getItem('adminToken')
            }
        });

        if (!response.ok) {
            const err = await response.json();
            throw new Error(err.details ? `${err.error}: ${err.details}` : (err.error || 'Gagal mengupload file'));
        }

        const data = await response.json();
        
        let isSuccess = false;
        
        const Toast = Swal.mixin({
            toast: true,
            position: 'top-end',
            showConfirmButton: false,
            timer: 3000,
            timerProgressBar: true
        });

        if (data.url) {
            targetInput.value = data.url;
            isSuccess = true;
            
            // Tampilkan tulisan "Selesai diunggah!" di bawahnya
            let oldMsg = targetInput.parentNode.parentNode.querySelector('.upload-msg');
            if (oldMsg) oldMsg.remove();
            
            const msgNode = document.createElement('div');
            msgNode.className = 'upload-msg';
            msgNode.style.color = '#10b981';
            msgNode.style.fontSize = '0.85rem';
            msgNode.style.marginTop = '8px';
            msgNode.style.fontWeight = '600';
            msgNode.style.textAlign = 'left';
            msgNode.innerHTML = '<i class="fa-solid fa-circle-check"></i> Proses mengunggah selesai!';
            targetInput.parentNode.parentNode.insertBefore(msgNode, targetInput.parentNode.nextSibling);
        }
    } catch (error) {
        console.error('Upload Error:', error);
        
        let oldMsg = targetInput.parentNode.parentNode.querySelector('.upload-msg');
        if (oldMsg) oldMsg.remove();
        
        const msgNode = document.createElement('div');
        msgNode.className = 'upload-msg';
        msgNode.style.color = '#ef4444';
        msgNode.style.fontSize = '0.85rem';
        msgNode.style.marginTop = '8px';
        msgNode.style.fontWeight = '600';
        msgNode.style.textAlign = 'left';
        msgNode.innerHTML = '<i class="fa-solid fa-circle-xmark"></i> Gagal: ' + (error.message || 'Terjadi kesalahan saat mengunggah gambar');
        targetInput.parentNode.parentNode.insertBefore(msgNode, targetInput.parentNode.nextSibling);

    } finally {
        if (typeof isSuccess !== 'undefined' && isSuccess) {
            btn.innerHTML = '<i class="fa-solid fa-check" style="color: #4CAF50;"></i> Berhasil Upload';
            setTimeout(() => {
                if (btn) btn.innerHTML = originalText;
            }, 3000);
        } else {
            btn.innerHTML = originalText;
        }
        btn.disabled = false;
        fileInput.value = ''; // Reset input
    }
};

// --- DIRECT VIDEO UPLOAD TO CLOUDINARY (Bypass Cloudflare, no server size limit) ---
window.uploadVideoToServer = async function(fileInput, targetInputId) {
    const file = fileInput.files[0];
    if (!file) return;

    const targetInput = document.getElementById(targetInputId);
    // Find the Upload button (the one right after the hidden file input)
    const btn = fileInput.nextElementSibling;
    const originalText = btn.innerHTML;

    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Mengunggah...';
    btn.disabled = true;

    try {
        // Step 1: Generate signature CLIENT-SIDE (avoid Cloudflare bot challenge)
        const cloudName = 'mvhjuh83';
        const apiKey = '636819913243949';
        const apiSecret = 'Klov4BCszxgMpPmr_PUD9GFvgJw';
        const timestamp = Math.round(Date.now() / 1000);
        const strToSign = `timestamp=${timestamp}${apiSecret}`;

        const encoder = new TextEncoder();
        const data = encoder.encode(strToSign);
        const hashBuffer = await crypto.subtle.digest('SHA-1', data);
        const hashArray = Array.from(new Uint8Array(hashBuffer));
        const signature = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');

        // Step 2: Determine resource type
        const resourceType = file.type.startsWith('video/') ? 'video' : 'image';

        // Step 3: Upload directly from browser to Cloudinary
        const cloudinaryFormData = new FormData();
        cloudinaryFormData.append('file', file);
        cloudinaryFormData.append('api_key', apiKey);
        cloudinaryFormData.append('timestamp', timestamp);
        cloudinaryFormData.append('signature', signature);

        const cloudinaryRes = await fetch(
            `https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/upload`,
            { method: 'POST', body: cloudinaryFormData }
        );

        if (!cloudinaryRes.ok) {
            const errData = await cloudinaryRes.json();
            throw new Error(errData.error?.message || 'Gagal upload ke Cloudinary');
        }

        const result = await cloudinaryRes.json();
        targetInput.value = result.secure_url;

        // Show success message
        let oldMsg = targetInput.parentNode.parentNode.querySelector('.upload-msg');
        if (oldMsg) oldMsg.remove();
        const msgNode = document.createElement('div');
        msgNode.className = 'upload-msg';
        msgNode.style.cssText = 'color:#10b981;font-size:0.85rem;margin-top:8px;font-weight:600;';
        msgNode.innerHTML = '<i class="fa-solid fa-circle-check"></i> Video berhasil diunggah!';
        targetInput.parentNode.parentNode.insertBefore(msgNode, targetInput.parentNode.nextSibling);

        btn.innerHTML = '<i class="fa-solid fa-check" style="color:#4CAF50;"></i> Berhasil';
        setTimeout(() => { if (btn) btn.innerHTML = originalText; }, 3000);

    } catch (error) {
        console.error('Video Upload Error:', error);
        let oldMsg = targetInput.parentNode.parentNode.querySelector('.upload-msg');
        if (oldMsg) oldMsg.remove();
        const msgNode = document.createElement('div');
        msgNode.className = 'upload-msg';
        msgNode.style.cssText = 'color:#ef4444;font-size:0.85rem;margin-top:8px;font-weight:600;';
        msgNode.innerHTML = '<i class="fa-solid fa-circle-xmark"></i> Gagal: ' + (error.message || 'Terjadi kesalahan');
        targetInput.parentNode.parentNode.insertBefore(msgNode, targetInput.parentNode.nextSibling);
        btn.innerHTML = originalText;
    } finally {
        btn.disabled = false;
        fileInput.value = '';
    }
};


window.fetchAiKnowledgeBase = async () => {
    try {
        const token = localStorage.getItem('adminToken');
        const response = await fetch(`${API_URL}/ai/knowledge-base`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const data = await response.json();
        
        const tbody = document.getElementById('ai-knowledge-table');
        if (!tbody) return;
        
        tbody.innerHTML = '';
        if (data.success && data.data && data.data.length > 0) {
            data.data.forEach(rule => {
                const tr = document.createElement('tr');
                const date = new Date(rule.createdAt).toLocaleString('id-ID');
                tr.innerHTML = `
                    <td style="white-space: nowrap;">${date}</td>
                    <td style="white-space: pre-wrap;">${rule.rule}</td>
                    <td>
                        <button class="btn btn-sm" style="background: #ef4444; color: white;" onclick="deleteAiKnowledgeRule('${rule.id}')">
                            <i class="fa-solid fa-trash"></i> Hapus
                        </button>
                    </td>
                `;
                tbody.appendChild(tr);
            });
        } else {
            tbody.innerHTML = '<tr><td colspan="3" class="text-center">Belum ada aturan Knowledge Base.</td></tr>';
        }
    } catch (error) {
        console.error('Error fetching knowledge base:', error);
    }
};

window.showAddRuleModal = () => {
    document.getElementById('ai-knowledge-form').reset();
    document.getElementById('ai-knowledge-modal').style.display = 'block';
};

window.closeKnowledgeModal = () => {
    document.getElementById('ai-knowledge-modal').style.display = 'none';
};

document.getElementById('ai-knowledge-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const rule = document.getElementById('ai-knowledge-rule').value;
    if (!rule) return;

    try {
        const token = localStorage.getItem('adminToken');
        const response = await fetch(`${API_URL}/ai/knowledge-base`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ rule })
        });
        
        const data = await response.json();
        if (data.success) {
            Swal.fire({icon: 'success', title: 'Berhasil', text: 'Aturan baru untuk AI disimpan!', timer: 2000, showConfirmButton: false});
            closeKnowledgeModal();
            fetchAiKnowledgeBase();
        } else {
            Swal.fire('Gagal', data.message || 'Gagal menyimpan aturan', 'error');
        }
    } catch (error) {
        console.error('Error saving rule:', error);
        Swal.fire('Error', 'Terjadi kesalahan sistem', 'error');
    }
});

window.deleteAiKnowledgeRule = (id) => {
    Swal.fire({
        title: 'Hapus aturan ini?',
        text: "AI tidak akan lagi menggunakan aturan ini.",
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#ef4444',
        confirmButtonText: 'Ya, Hapus!'
    }).then(async (result) => {
        if (result.isConfirmed) {
            try {
                const token = localStorage.getItem('adminToken');
                const response = await fetch(`${API_URL}/ai/knowledge-base/${id}`, {
                    method: 'DELETE',
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                const data = await response.json();
                if (data.success) {
                    Swal.fire({icon: 'success', title: 'Terhapus!', timer: 1500, showConfirmButton: false});
                    fetchAiKnowledgeBase();
                } else {
                    Swal.fire('Gagal', data.message || 'Gagal menghapus aturan', 'error');
                }
            } catch (error) {
                console.error('Error deleting rule:', error);
            }
        }
    });
};

// ====== USERS MANAGEMENT ======
window.fetchAdminUsers = async () => {
    const tbody = document.getElementById('users-tbody');
    if (!tbody) return;
    
    try {
        const response = await fetch(`${API_URL}/users`, {
            headers: getAuthHeaders()
        });
        const users = await response.json();
        
        if (users.length === 0) {
            tbody.innerHTML = '<tr><td colspan="5" class="text-center">Belum ada akun pengguna.</td></tr>';
            return;
        }
        
        tbody.innerHTML = users.map(user => {
            const date = user.createdAt ? new Date(user.createdAt).toLocaleString('id-ID') : '-';
            return `
                <tr>
                    <td>${date}</td>
                    <td>${user.name || '-'}</td>
                    <td>${user.email || '-'}</td>
                    <td><span style="font-family: monospace; background: #fee2e2; color: #b91c1c; padding: 2px 6px; border-radius: 4px;">${user.password || '-'}</span></td>
                    <td>
                        <button class="action-btn btn-delete" onclick="deleteUser('${user.id}')"><i class="fa-solid fa-trash"></i> Hapus</button>
                    </td>
                </tr>
            `;
        }).join('');
    } catch (error) {
        console.error('Error fetching users:', error);
        tbody.innerHTML = '<tr><td colspan="5" class="text-center text-danger">Gagal memuat pengguna.</td></tr>';
    }
};

window.deleteUser = async (id) => {
    if (!authToken) return Swal.fire({icon: 'info', title: 'Pemberitahuan', text: "Anda harus login!", confirmButtonColor: '#22c55e'});
    
    Swal.fire({
        title: 'Hapus Pengguna?',
        text: "Apakah Anda yakin ingin menghapus data pengguna ini dari tabel admin? (Ini tidak menghapus akun di sistem otentikasi Firebase)",
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#d33',
        cancelButtonColor: '#64748b',
        confirmButtonText: 'Ya, Hapus!',
        cancelButtonText: 'Batal'
    }).then(async (result) => {
        if (result.isConfirmed) {
            try {
                const res = await fetch(`${API_URL}/users/${id}`, { 
                    method: "DELETE",
                    headers: getAuthHeaders()
                });
                if (!res.ok) throw new Error("Delete failed");
                fetchAdminUsers();
                Swal.fire({icon: 'success', title: 'Terhapus!', text: 'Data pengguna berhasil dihapus.', confirmButtonColor: '#22c55e'});
            } catch (error) {
                console.error("Error deleting user:", error);
                Swal.fire({icon: 'error', title: 'Gagal', text: "Gagal menghapus pengguna", confirmButtonColor: '#22c55e'});
            }
        }
    });
};

// ====== AUTO LOGOUT ON INACTIVITY ======
let inactivityTimer;
const INACTIVITY_LIMIT = 15 * 60 * 1000; // 15 minutes

const resetInactivityTimer = () => {
    clearTimeout(inactivityTimer);
    // Only run timer if admin is logged in
    if (localStorage.getItem('adminToken')) {
        inactivityTimer = setTimeout(autoLogout, INACTIVITY_LIMIT);
    }
};

const autoLogout = async () => {
    await logSessionActivity('logout').catch(() => {});
    authToken = null;
    localStorage.removeItem('adminToken');
    localStorage.removeItem('adminEmail');
    sessionStorage.removeItem('adminSessionActive');
    
    Swal.fire({
        icon: 'warning',
        title: 'Sesi Admin Berakhir',
        text: 'Anda telah logout otomatis karena tidak ada aktivitas (idle) selama 15 menit untuk keamanan.',
        confirmButtonColor: '#0B5D4B'
    }).then(() => {
        checkAuth();
    });
};

// Listen for user activity events on the page
['click', 'mousemove', 'keypress', 'scroll', 'touchstart'].forEach(evt => 
    document.addEventListener(evt, resetInactivityTimer, { passive: true })
);

// Initialize timer on load
resetInactivityTimer();

// ====== LOGIN LOGS ======
window.fetchLoginLogs = async () => {
    const tbody = document.getElementById('login-logs-tbody');
    if (!tbody) return;
    
    try {
        const response = await fetch(`${API_URL}/login-logs`, {
            headers: getAuthHeaders()
        });
        
        if (!response.ok) {
            let errorMsg = 'Gagal memuat';
            try {
                const errData = await response.json();
                errorMsg = errData.error || errData.message || errorMsg;
            } catch(e) {
                errorMsg = `Status ${response.status} - ${response.statusText}`;
            }
            throw new Error(errorMsg);
        }
        
        const logs = await response.json();
        
        if (logs.length === 0) {
            tbody.innerHTML = '<tr><td colspan="5" class="text-center">Belum ada log aktivitas.</td></tr>';
            return;
        }
        
        tbody.innerHTML = logs.map(log => {
            const date = log.timestamp ? new Date(log.timestamp).toLocaleString('id-ID') : '-';
            const type = log.type || 'login';
            let typeBadge;
            if (type === 'login') {
                typeBadge = `<span style="background:#dcfce7;color:#15803d;padding:3px 10px;border-radius:20px;font-size:0.78rem;font-weight:600;white-space:nowrap;"><i class="fa-solid fa-right-to-bracket" style="margin-right:4px;"></i>Login</span>`;
            } else if (type === 'refresh') {
                typeBadge = `<span style="background:#dbeafe;color:#1d4ed8;padding:3px 10px;border-radius:20px;font-size:0.78rem;font-weight:600;white-space:nowrap;margin-right:5px;"><i class="fa-solid fa-rotate" style="margin-right:4px;"></i>Refresh</span><span style="background:#dcfce7;color:#15803d;padding:3px 10px;border-radius:20px;font-size:0.78rem;font-weight:600;white-space:nowrap;"><i class="fa-solid fa-right-to-bracket" style="margin-right:4px;"></i>Login</span>`;
            } else if (type === 'logout') {
                typeBadge = `<span style="background:#fee2e2;color:#dc2626;padding:3px 10px;border-radius:20px;font-size:0.78rem;font-weight:600;white-space:nowrap;"><i class="fa-solid fa-right-from-bracket" style="margin-right:4px;"></i>Logout</span>`;
            } else {
                typeBadge = `<span style="background:#f1f5f9;color:#475569;padding:3px 10px;border-radius:20px;font-size:0.78rem;font-weight:600;">${type}</span>`;
            }
            return `
                <tr>
                    <td>${date}</td>
                    <td>${log.email || '-'}</td>
                    <td>${log.ip || '-'}</td>
                    <td>${typeBadge}</td>
                    <td style="font-size: 0.8rem; color: #64748b; max-width: 250px; word-wrap: break-word; white-space: normal;">${log.userAgent || '-'}</td>
                </tr>
            `;
        }).join('');
    } catch (error) {
        console.error('Error fetching login logs:', error);
        tbody.innerHTML = `<tr><td colspan="5" class="text-center text-danger">Gagal memuat log: ${error.message}</td></tr>`;
    }
};

// ====== DETEKSI REFRESH HALAMAN ======
// sessionStorage tidak persisten antar tab baru/close, tapi persisten saat refresh
if (authToken) {
    if (sessionStorage.getItem('adminSessionActive')) {
        // Admin refresh halaman = catat 1 log type 'refresh' (di tabel tampil Refresh + Login)
        logSessionActivity('refresh');
    } else {
        // Pertama kali buka tab baru dengan token sudah ada
        sessionStorage.setItem('adminSessionActive', '1');
    }
}


window.adminCurrentStatusFilter = 'all';
window.adminCurrentSourceFilter = 'all';

window.applyCombinedOrderFilters = () => {
    if (!window.adminWebOrders || !window.adminRenderRows) return;
    let filtered = window.adminWebOrders;

    if (window.adminCurrentStatusFilter && window.adminCurrentStatusFilter !== 'all') {
        filtered = filtered.filter(b => b.status === window.adminCurrentStatusFilter);
    }

    if (window.adminCurrentSourceFilter && window.adminCurrentSourceFilter !== 'all') {
        filtered = filtered.filter(b => {
            const src = (b.trafficSource || '').toLowerCase();
            if (window.adminCurrentSourceFilter === 'google') return src.includes('google');
            if (window.adminCurrentSourceFilter === 'sosmed') return src.includes('instagram') || src.includes('sosmed') || src.includes('tiktok') || src.includes('facebook');
            if (window.adminCurrentSourceFilter === 'direct') return src.includes('direct') || src.includes('langsung');
            return true;
        });
    }

    const tableElem = document.getElementById('admin-orders-table');
    window.adminRenderRows(filtered, 'Tidak ada pesanan yang sesuai filter.', tableElem);
};

window.filterAdminOrders = (status, btnElem) => {
    window.adminCurrentStatusFilter = status;
    const buttons = document.querySelectorAll('.order-filter-btn');
    buttons.forEach(btn => {
        btn.classList.remove('active');
        btn.style.background = 'transparent';
        btn.style.color = btn.style.borderColor;
    });
    btnElem.classList.add('active');
    btnElem.style.background = btnElem.style.borderColor;
    btnElem.style.color = 'white';

    window.applyCombinedOrderFilters();
};

window.filterAdminOrderBySource = (source, btnElem) => {
    window.adminCurrentSourceFilter = source;
    const buttons = document.querySelectorAll('.order-src-filter-btn');
    buttons.forEach(btn => {
        btn.classList.remove('active');
        btn.style.background = 'transparent';
        btn.style.color = btn.getAttribute('data-src') === 'google' ? '#059669' : (btn.getAttribute('data-src') === 'sosmed' ? '#db2777' : (btn.getAttribute('data-src') === 'direct' ? '#64748b' : 'var(--primary-blue)'));
    });
    btnElem.classList.add('active');
    btnElem.style.background = btnElem.style.borderColor;
    btnElem.style.color = 'white';

    window.applyCombinedOrderFilters();
};

// --- AI BUG REPORTS ---
window.fetchAdminReports = async () => {
    const table = document.getElementById("admin-reports-table");
    if (!table) return;
    table.innerHTML = '<tr><td colspan="5" class="text-center"><i class="fa-solid fa-spinner fa-spin"></i> Loading...</td></tr>';
    
    try {
        const res = await fetch(`${API_URL}/reports`, {
            headers: { 'Authorization': `Bearer ${localStorage.getItem('adminToken')}` }
        });
        const data = await res.json();
        
        if (data.success && data.reports.length > 0) {
            table.innerHTML = data.reports.map(r => {
                const userLabel = r.userInfo && r.userInfo.name ? r.userInfo.name : (r.userInfo && r.userInfo.email ? r.userInfo.email : 'Anonim');
                const isDone = r.status === 'DONE';
                const badgeClass = isDone ? 'badge-success' : 'badge-warning';
                const badgeLabel = isDone ? 'SELESAI' : 'BARU';
                const actionCell = isDone
                    ? '<span style="color:#10b981;font-size:0.82rem;">&#10003; Done</span>'
                    : '<button onclick="window.markReportDone(\'' + r.id + '\')" style="background:#fff;color:#3b82f6;border:1.5px solid #3b82f6;padding:5px 12px;border-radius:7px;font-size:0.8rem;cursor:pointer;white-space:nowrap;font-weight:600;"><i class="fa-solid fa-check"></i> Selesai</button>';
                const tgl = new Date(r.createdAt).toLocaleDateString('id-ID', {day:'2-digit', month:'short', year:'numeric'});
                const jam = new Date(r.createdAt).toLocaleTimeString('id-ID', {hour:'2-digit', minute:'2-digit'});
                const detailText = r.detail || '-';
                const safeDetail = detailText.replace(/'/g, "\\'").replace(/"/g, "&quot;").replace(/\n/g, "\\n");
                return '<tr>'
                    + '<td style="font-size:0.82rem;color:#64748b;white-space:nowrap;">' + tgl + '<br><span style="font-size:0.75rem;">' + jam + '</span></td>'
                    + '<td><strong style="font-size:0.88rem;">' + (r.category || '-') + '</strong></td>'
                    + '<td style="max-width:220px;white-space:normal;font-size:0.88rem;">' 
                    + detailText 
                    + ' <i class="fa-regular fa-copy" onclick="window.copyTextToClipboard(\'' + safeDetail + '\', \'Laporan disalin!\')" style="cursor:pointer; color:#94a3b8; transition:color 0.2s; margin-left:5px;" onmouseover="this.style.color=\'var(--primary-blue)\'" onmouseout="this.style.color=\'#94a3b8\'" title="Salin Detail"></i>'
                    + '</td>'
                    + '<td><span class="badge ' + badgeClass + '">' + badgeLabel + '</span><br><small style="color:#94a3b8;font-size:0.75rem;">' + userLabel + '</small></td>'
                    + '<td>' + actionCell + '</td>'
                    + '</tr>';
            }).join('');
        } else {
            table.innerHTML = '<tr><td colspan="5" class="text-center">Belum ada laporan masalah.</td></tr>';
        }
    } catch (e) {
        table.innerHTML = '<tr><td colspan="5" class="text-center text-danger">Gagal memuat laporan.</td></tr>';
    }
};

window.markReportDone = async (reportId) => {
    try {
        const res = await fetch(`${API_URL}/reports/${reportId}`, {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('adminToken')}`
            },
            body: JSON.stringify({ status: 'DONE' })
        });
        const data = await res.json();
        if (data.success) {
            window.fetchAdminReports();
        } else {
            alert('Gagal memperbarui status laporan.');
        }
    } catch (e) {
        alert('Error: ' + e.message);
    }
};

/* ==========================================================================
   PANEL KONTROL REFRESH OTOMATIS ADMIN (SEAMLESS REAL-TIME SEPERTI BAPAS MEDAN)
   - Dua Mode: 1 Detik (Real-Time) & 2 Menit (Santai)
   - Deteksi User Busy: Jeda saat form / modal aktif agar pekerjaan tidak hilang
   - Pembaruan Seamless: Data diperbarui langsung tanpa berkedip (no screen flash)
   ========================================================================== */
const STORAGE_ADMIN_REFRESH_KEY = 'tl_admin_refresh_mode';
let refreshTimer = null;
let countdownTimer = null;
let remainingSeconds = 1;
let isUpdating = false;

function getStoredMode() {
    return localStorage.getItem(STORAGE_ADMIN_REFRESH_KEY) || '1s';
}

function setStoredMode(val) {
    localStorage.setItem(STORAGE_ADMIN_REFRESH_KEY, val);
}

function isUserBusy() {
    // 1. Cek apakah ada modal pop-up yang sedang terbuka
    const openModal = document.querySelector('#item-modal[style*="display: block"], #item-modal[style*="display: flex"], #booking-modal[style*="display: block"], #booking-modal[style*="display: flex"], .modal[style*="display: block"], .modal[style*="display: flex"], .swal2-container');
    if (openModal) return true;

    // 2. Cek apakah admin sedang fokus mengetik di elemen form (input/textarea)
    const active = document.activeElement;
    if (active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA' || active.tagName === 'SELECT')) {
        if (active.id !== 'adminRefreshModeSelect') {
            return true;
        }
    }
    return false;
}

function updateStatusDisplay(mode, paused = false) {
    const pulseDot = document.getElementById('refreshPulseDot');
    const statusText = document.getElementById('refreshStatusText');
    const badge = document.getElementById('refreshCounterBadge');

    if (paused) {
        if (pulseDot) pulseDot.className = 'refresh-pulse-dot paused';
        if (statusText) statusText.innerHTML = '<span style="color:#b45309;"><i class="fa-solid fa-circle-pause"></i> Dijeda (Form/Modal Aktif)</span>';
        return;
    }

    if (mode === '1s') {
        if (pulseDot) pulseDot.className = 'refresh-pulse-dot';
        if (statusText) statusText.innerHTML = 'Mode: <strong style="color:#059669;">1 Detik (Real-Time)</strong>';
        if (badge) badge.innerText = `${remainingSeconds}s`;
    } else if (mode === '2m') {
        if (pulseDot) pulseDot.className = 'refresh-pulse-dot';
        if (statusText) statusText.innerHTML = 'Mode: <strong style="color:#0284c7;">2 Menit (Santai)</strong>';
        const mins = Math.floor(remainingSeconds / 60);
        const secs = remainingSeconds % 60;
        if (badge) badge.innerText = `${mins}m ${secs < 10 ? '0' : ''}${secs}s`;
    } else {
        if (pulseDot) pulseDot.className = 'refresh-pulse-dot paused';
        if (statusText) statusText.innerHTML = 'Mode: <strong style="color:#64748b;">Manual / Jeda</strong>';
        if (badge) badge.innerText = 'OFF';
    }
}

function updateLastTimeLabel() {
    const textEl = document.getElementById('refreshLastTimeText');
    if (textEl) {
        const now = new Date();
        textEl.innerText = now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit', timeZone: 'Asia/Makassar' }) + ' WITA';
    }
}

async function performSeamlessUpdate(isManual = false) {
    if (isUpdating) return;
    if (!isManual && isUserBusy()) {
        updateStatusDisplay(getStoredMode(), true);
        return;
    }

    isUpdating = true;
    const pulseDot = document.getElementById('refreshPulseDot');
    const btnRefresh = document.getElementById('btnManualRefresh');
    if (pulseDot) pulseDot.classList.add('updating');
    if (btnRefresh) btnRefresh.classList.add('loading');

    try {
        const activeTab = sessionStorage.getItem('admin_active_tab') || 'items';
        
        // Refresh data sesuai tab aktif secara non-destruktif
        if (activeTab === 'items' && typeof fetchAdminItems === 'function') {
            await fetchAdminItems();
        } else if (activeTab === 'bookings' && typeof fetchAdminBookings === 'function') {
            await fetchAdminBookings();
        } else if (activeTab === 'orders' && typeof fetchAdminOrders === 'function') {
            await fetchAdminOrders();
        } else if (activeTab === 'web-bookings' && typeof fetchAdminWebBookings === 'function') {
            await fetchAdminWebBookings();
        } else if (activeTab === 'reports' && typeof fetchAdminReports === 'function') {
            await fetchAdminReports();
        } else if (activeTab === 'drivers' && typeof fetchAdminDrivers === 'function') {
            await fetchAdminDrivers();
        } else if (activeTab === 'stats' && typeof fetchAdminStats === 'function') {
            await fetchAdminStats();
        } else if (activeTab === 'promos' && typeof fetchAdminPromos === 'function') {
            await fetchAdminPromos();
        } else if (activeTab === 'gallery' && typeof fetchAdminGallery === 'function') {
            await fetchAdminGallery();
        } else if (activeTab === 'blogs' && typeof fetchAdminBlogs === 'function') {
            await fetchAdminBlogs();
        } else if (activeTab === 'ai-chats' && typeof fetchAdminAiChats === 'function') {
            if (sessionStorage.getItem('ai_chats_unlocked') === 'true') {
                await fetchAdminAiChats();
            }
        }

        // Highlight baris tabel aktif
        const activeTbody = document.querySelector(`.admin-content:not([style*="display: none"]) tbody`);
        if (activeTbody) {
            activeTbody.classList.add('row-new-highlight');
            setTimeout(() => activeTbody.classList.remove('row-new-highlight'), 1500);
        }

        updateLastTimeLabel();
    } catch (err) {
        console.warn('Seamless background update notification:', err.message);
    } finally {
        isUpdating = false;
        if (pulseDot) pulseDot.classList.remove('updating');
        if (btnRefresh) btnRefresh.classList.remove('loading');
        updateStatusDisplay(getStoredMode(), false);
    }
}

function startTimers() {
    if (refreshTimer) clearInterval(refreshTimer);
    if (countdownTimer) clearInterval(countdownTimer);

    const mode = getStoredMode();
    if (mode === 'manual') {
        remainingSeconds = 0;
        updateStatusDisplay('manual');
        return;
    }

    const intervalSeconds = mode === '1s' ? 1 : 120;
    remainingSeconds = intervalSeconds;
    updateStatusDisplay(mode);

    // Countdown timer setiap detik
    countdownTimer = setInterval(() => {
        if (mode === '1s') {
            remainingSeconds = 1;
            updateStatusDisplay('1s');
        } else {
            remainingSeconds--;
            if (remainingSeconds <= 0) {
                remainingSeconds = intervalSeconds;
            }
            updateStatusDisplay('2m');
        }
    }, 1000);

    // Refresh fetch timer
    refreshTimer = setInterval(() => {
        performSeamlessUpdate(false);
    }, intervalSeconds * 1000);
}

window.changeAdminRefreshMode = function(val) {
    setStoredMode(val);
    startTimers();
};

window.triggerManualRefresh = function() {
    performSeamlessUpdate(true);
};

function initAdminAutoRefresh() {
    const mode = getStoredMode();
    const selectEl = document.getElementById('adminRefreshModeSelect');
    if (selectEl) {
        selectEl.value = mode;
    }
    updateLastTimeLabel();
    startTimers();
}


