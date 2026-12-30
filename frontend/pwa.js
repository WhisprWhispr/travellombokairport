let deferredPrompt;

window.addEventListener('beforeinstallprompt', (e) => {
  // Prevent the mini-infobar from appearing on mobile
  e.preventDefault();
  // Stash the event so it can be triggered later.
  deferredPrompt = e;
  console.log("PWA Install Ready");
});

window.installPWA = async (event) => {
  if (event) event.preventDefault();

  const apkUrl = '/downloads/Travel%20Lombok%20Airport.apk';
  const apkName = 'Travel Lombok Airport.apk';
  const isIOS = /iPhone|iPad|iPod/i.test(navigator.userAgent);

  if (isIOS) {
    Swal.fire({
      icon: 'info',
      title: '📲 Cara Install di iPhone/iPad',
      html: `
        <div style="text-align:left; font-size: 0.9rem; line-height: 1.8;">
          <b>Langkah-langkah install:</b><br>
          1. Ketuk tombol <b>Share</b> (kotak dengan panah ↑) di bawah layar<br>
          2. Gulir ke bawah, pilih <b>"Add to Home Screen"</b><br>
          3. Ketuk <b>"Add"</b> di pojok kanan atas<br><br>
          ✅ Aplikasi Travel Lombok Airport akan muncul di layar utama Anda!
        </div>
      `,
      confirmButtonColor: '#0B5D4B',
      confirmButtonText: 'Mengerti'
    });
    return;
  }

  Swal.fire({
    title: 'Unduh Aplikasi Travel Lombok Airport',
    html: `
      <div style="text-align:left; font-size:0.9rem; line-height:1.65; color:#52606D;">
        <p style="margin:0 0 14px;">Nikmati akses lebih cepat untuk pesan antar-jemput Bandara BIL, rental armada, dan paket wisata langsung dari HP Android Anda.</p>
        <a href="${apkUrl}" download="${apkName}" style="display:flex; align-items:center; justify-content:center; gap:10px; width:100%; padding:13px 16px; border-radius:12px; background:#0B5D4B; color:#FFFFFF; font-weight:700; font-size:0.94rem; text-decoration:none; box-shadow:0 6px 18px rgba(11,93,75,0.25); margin-bottom:10px;">
          <i class="fa-brands fa-android" style="font-size:1.2rem;"></i>
          Download Travel Lombok Airport.apk (14.7 MB)
        </a>
        ${deferredPrompt ? `
        <button type="button" id="pwa-direct-install-btn" style="display:flex; align-items:center; justify-content:center; gap:8px; width:100%; padding:11px 16px; border-radius:12px; background:#F7F4EE; color:#131D24; border:1px solid #E6E0D4; font-weight:600; font-size:0.86rem; cursor:pointer;">
          <i class="fa-solid fa-mobile-screen"></i> Install Versi Web App (PWA)
        </button>` : ''}
        <p style="margin:12px 0 0; font-size:0.78rem; color:#64748B;">
          Tips Android: Setelah selesai mengunduh <b>Travel Lombok Airport.apk</b>, buka file tersebut dan izinkan instalasi aplikasi.
        </p>
      </div>
    `,
    showConfirmButton: false,
    showCloseButton: true,
    didOpen: () => {
      const pwaBtn = document.getElementById('pwa-direct-install-btn');
      if (pwaBtn && deferredPrompt) {
        pwaBtn.addEventListener('click', async () => {
          Swal.close();
          deferredPrompt.prompt();
          await deferredPrompt.userChoice;
          deferredPrompt = null;
        });
      }
    }
  });
};

// Register Service Worker
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js')
      .then(registration => {
        console.log('ServiceWorker registered with scope: ', registration.scope);
      })
      .catch(err => {
        console.log('ServiceWorker registration failed: ', err);
      });
  });
}
