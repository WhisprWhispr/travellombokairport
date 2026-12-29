const API_URL = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1' ? '/api' : '/api';

document.addEventListener('DOMContentLoaded', async () => {
    const container = document.getElementById('article-container');
    if (!container) return;

    const params = new URLSearchParams(window.location.search);
    const id = params.get('id');

    if (!id) {
        container.innerHTML = '<div style="text-align: center; padding: 50px;"><p style="color: #ef4444;">Artikel tidak ditemukan.</p></div>';
        return;
    }

    try {
        const res = await fetch(`${API_URL}/blogs/${id}`);
        if (!res.ok) throw new Error('Failed to load article');
        const blog = await res.json();
        
        // Update document title & canonical/meta tags dynamically for SEO
        document.title = `${blog.title} | Travel Lombok Airport`;
        const canonicalUrl = `https://travellombokairport.com/article?id=${encodeURIComponent(id)}`;
        const canonicalLink = document.querySelector('link[rel="canonical"]');
        if (canonicalLink) canonicalLink.setAttribute('href', canonicalUrl);
        const ogUrl = document.querySelector('meta[property="og:url"]');
        if (ogUrl) ogUrl.setAttribute('content', canonicalUrl);
        const twUrl = document.querySelector('meta[property="twitter:url"]');
        if (twUrl) twUrl.setAttribute('content', canonicalUrl);
        const ogTitle = document.querySelector('meta[property="og:title"]');
        if (ogTitle) ogTitle.setAttribute('content', `${blog.title} | Travel Lombok Airport`);
        const twTitle = document.querySelector('meta[property="twitter:title"]');
        if (twTitle) twTitle.setAttribute('content', `${blog.title} | Travel Lombok Airport`);
        if (blog.excerpt || blog.content) {
            const plainDesc = (blog.excerpt || blog.content.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()).slice(0, 155);
            const metaDesc = document.querySelector('meta[name="description"]');
            if (metaDesc && plainDesc) metaDesc.setAttribute('content', plainDesc);
            const ogDesc = document.querySelector('meta[property="og:description"]');
            if (ogDesc && plainDesc) ogDesc.setAttribute('content', plainDesc);
        }
        
        const dateStr = blog.createdAt ? new Date(blog.createdAt).toLocaleDateString('id-ID', {day: 'numeric', month: 'long', year: 'numeric'}) : '';
        const tagsHtml = (blog.tags || []).map(t => `<a href="/blog.html?search=${encodeURIComponent(t)}" style="background: #e2e8f0; color: #475569; padding: 4px 10px; border-radius: 20px; font-size: 0.8rem; margin-right: 5px; text-decoration: none; display: inline-block; margin-bottom: 5px; transition: background 0.3s;" onmouseover="this.style.background='#cbd5e1'" onmouseout="this.style.background='#e2e8f0'">#${t}</a>`).join('');

        container.innerHTML = `
            <style>
                .article-cover { width: 100%; height: auto; max-height: 400px; object-fit: contain; background: #f8fafc; display: block; }
                @media(min-width: 768px) { .article-cover { max-height: 600px; } }
            </style>
            <div style="margin-bottom: 20px;">
                <a href="/blog.html" style="display: inline-flex; align-items: center; gap: 8px; color: var(--primary-blue); font-weight: 700; text-decoration: none; padding: 8px 16px; background: white; border-radius: 30px; box-shadow: 0 4px 10px rgba(0,0,0,0.05); transition: all 0.3s ease;" onmouseover="this.style.transform='translateX(-5px)'; this.style.boxShadow='0 6px 15px rgba(0,0,0,0.1)';" onmouseout="this.style.transform='translateX(0)'; this.style.boxShadow='0 4px 10px rgba(0,0,0,0.05)';">
                    <i class="fa-solid fa-arrow-left"></i> Kembali ke Daftar Artikel
                </a>
            </div>
            <div style="background: white; border-radius: 20px; overflow: hidden; box-shadow: 0 15px 40px rgba(0,0,0,0.08); border: 1px solid rgba(0,0,0,0.02);">
                <div style="position: relative; width: 100%;">
                    <img src="${blog.coverImage || 'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&q=80&w=1200'}" alt="${blog.title}" class="article-cover">
                    <div style="position: absolute; bottom: 0; left: 0; right: 0; height: 50%; background: linear-gradient(to top, rgba(0,0,0,0.5), transparent);"></div>
                </div>
                <div style="padding: 30px 20px;">
                    <h1 style="color: var(--primary-blue); font-size: 2rem; margin-bottom: 20px; font-weight: 800; line-height: 1.3;">${blog.title}</h1>
                    <div style="display: flex; gap: 15px; color: #64748b; font-size: 0.85rem; margin-bottom: 30px; padding-bottom: 20px; border-bottom: 2px dashed #f1f5f9; flex-wrap: wrap;">
                        <span style="display: flex; align-items: center; gap: 6px;"><i class="fa-solid fa-user-circle" style="color: var(--primary-green);"></i> Ditulis oleh <strong style="color: var(--text-dark);">${blog.author}</strong></span>
                        <span style="display: flex; align-items: center; gap: 6px;"><i class="fa-solid fa-calendar-days" style="color: var(--primary-green);"></i> ${dateStr}</span>
                        <span style="display: flex; align-items: center; gap: 6px;"><i class="fa-solid fa-eye" style="color: var(--primary-green);"></i> ${blog.views || 0} kali dibaca</span>
                    </div>
                    <div class="article-content" style="line-height: 1.8; color: #334155; font-size: 1.05rem; min-height: 200px;">
                        ${(blog.content || '').split('\n').filter(p => p.trim() !== '').map(p => {
                            let text = p.trim();
                            if (!text.includes('<a ')) {
                                const combinedRegex = /(https?:\/\/[^\s]+|www\.[^\s]+)|#([\w]+)/gi;
                                text = text.replace(combinedRegex, function(match, url, hashtag) {
                                    if (url) {
                                        let punctuation = '';
                                        const lastChar = url.slice(-1);
                                        if (['.', ',', ':', ';', '?', '!', ')'].includes(lastChar)) {
                                            punctuation = lastChar;
                                            url = url.slice(0, -1);
                                        }
                                        let href = url;
                                        if (!href.toLowerCase().startsWith('http://') && !href.toLowerCase().startsWith('https://')) {
                                            href = 'https://' + href;
                                        }
                                        return `<a href="${href}" target="_blank" rel="noopener noreferrer" style="color: var(--primary-blue); text-decoration: underline; font-weight: 600;">${url}</a>${punctuation}`;
                                    } else if (hashtag) {
                                        return `<a href="/blog.html?search=${encodeURIComponent(hashtag)}" style="color: var(--primary-green); text-decoration: none; font-weight: 600;">#${hashtag}</a>`;
                                    }
                                    return match;
                                });
                            }
                            return `<p style="margin-bottom: 1.5em; text-align: left;">${text}</p>`;
                        }).join('')}
                    </div>
                    
                    <!-- Advertisement / Iklan -->
                    <div style="margin: 40px 0 10px; text-align: center; padding: 20px; background: #f8fafc; border: 1px dashed #cbd5e1; border-radius: 16px; box-shadow: inset 0 2px 4px rgba(0,0,0,0.02);">
                        <span style="font-size: 0.7rem; color: #94a3b8; text-transform: uppercase; letter-spacing: 1.5px; display: block; margin-bottom: 10px;"><i class="fa-solid fa-ad"></i> Advertisement / Iklan</span>
                        <div class="ad-placeholder" style="min-height: 100px; display: flex; align-items: center; justify-content: center; color: #94a3b8; font-weight: 600; font-size: 0.95rem; background: #f1f5f9; border-radius: 10px;">
                            <!-- Masukkan Script Kode Iklan (Google AdSense, dll) Di Sini -->
                            [ Ruang Iklan Banner Horizontal ]
                        </div>
                    </div>
                    
                    <!-- Share Buttons -->
                    <div style="margin-top: 40px; padding-top: 25px; border-top: 2px dashed #f1f5f9;">
                        <h4 style="margin: 0 0 15px 0; font-size: 1rem; color: var(--primary-blue); font-weight: 700;">Bagikan artikel ini ke teman & keluargamu! 🚀</h4>
                        <div style="display: flex; gap: 10px; flex-wrap: wrap;">
                            <a href="https://api.whatsapp.com/send?text=${encodeURIComponent(blog.title + ' - Baca selengkapnya: ' + window.location.href)}" target="_blank" style="display: inline-flex; align-items: center; justify-content: center; width: 40px; height: 40px; border-radius: 50%; background: #25D366; color: white; text-decoration: none; transition: transform 0.2s;" onmouseover="this.style.transform='scale(1.1)'" onmouseout="this.style.transform='scale(1)'" title="Bagikan ke WhatsApp">
                                <i class="fa-brands fa-whatsapp" style="font-size: 1.3rem;"></i>
                            </a>
                            <a href="https://t.me/share/url?url=${encodeURIComponent(window.location.href)}&text=${encodeURIComponent(blog.title)}" target="_blank" style="display: inline-flex; align-items: center; justify-content: center; width: 40px; height: 40px; border-radius: 50%; background: #0088cc; color: white; text-decoration: none; transition: transform 0.2s;" onmouseover="this.style.transform='scale(1.1)'" onmouseout="this.style.transform='scale(1)'" title="Bagikan ke Telegram">
                                <i class="fa-brands fa-telegram" style="font-size: 1.2rem;"></i>
                            </a>
                            <a href="https://www.threads.net/intent/post?text=${encodeURIComponent('Cek artikel menarik ini: ' + blog.title + ' ' + window.location.href)}" target="_blank" style="display: inline-flex; align-items: center; justify-content: center; width: 40px; height: 40px; border-radius: 50%; background: #000000; color: white; text-decoration: none; transition: transform 0.2s;" onmouseover="this.style.transform='scale(1.1)'" onmouseout="this.style.transform='scale(1)'" title="Bagikan ke Threads">
                                <i class="fa-brands fa-threads" style="font-size: 1.2rem;"></i>
                            </a>
                            <a href="https://twitter.com/intent/tweet?url=${encodeURIComponent(window.location.href)}&text=${encodeURIComponent('Cek artikel menarik ini: ' + blog.title)}" target="_blank" style="display: inline-flex; align-items: center; justify-content: center; width: 40px; height: 40px; border-radius: 50%; background: #1DA1F2; color: white; text-decoration: none; transition: transform 0.2s;" onmouseover="this.style.transform='scale(1.1)'" onmouseout="this.style.transform='scale(1)'" title="Bagikan ke Twitter / X">
                                <i class="fa-brands fa-twitter" style="font-size: 1.2rem;"></i>
                            </a>
                            <button onclick="navigator.clipboard.writeText(window.location.href); Swal.fire({toast:true, position:'top-end', icon:'success', title:'Tautan disalin! Siap dibagikan ke Instagram/Lainnya.', showConfirmButton:false, timer:2000});" style="display: inline-flex; align-items: center; justify-content: center; width: 40px; height: 40px; border-radius: 50%; background: linear-gradient(45deg, #f09433 0%, #e6683c 25%, #dc2743 50%, #cc2366 75%, #bc1888 100%); color: white; text-decoration: none; border: none; cursor: pointer; transition: transform 0.2s;" onmouseover="this.style.transform='scale(1.1)'" onmouseout="this.style.transform='scale(1)'" title="Salin Link untuk Instagram">
                                <i class="fa-brands fa-instagram" style="font-size: 1.2rem;"></i>
                            </button>
                            <button onclick="navigator.clipboard.writeText(window.location.href); Swal.fire({toast:true, position:'top-end', icon:'success', title:'Tautan berhasil disalin!', showConfirmButton:false, timer:2000});" style="display: inline-flex; align-items: center; justify-content: center; width: 40px; height: 40px; border-radius: 50%; background: #e2e8f0; color: #475569; text-decoration: none; border: none; cursor: pointer; transition: transform 0.2s;" onmouseover="this.style.transform='scale(1.1)'" onmouseout="this.style.transform='scale(1)'" title="Salin Tautan">
                                <i class="fa-solid fa-link" style="font-size: 1.1rem;"></i>
                            </button>
                        </div>
                    </div>

                    ${tagsHtml ? `<div style="margin-top: 25px; display: flex; gap: 8px; flex-wrap: wrap;">${tagsHtml}</div>` : ''}
                </div>
            </div>
        `;
        
        // Optional: Call an endpoint to increment view count
        try {
            // we didn't add a dedicated increment endpoint, but if we did, we'd call it here.
        } catch(e){}
        
    } catch (e) {
        console.error(e);
        container.innerHTML = '<div style="text-align: center; padding: 50px;"><p style="color: #ef4444;">Gagal memuat artikel.</p><a href="/blog.html" class="btn btn-outline" style="margin-top: 20px;">Kembali</a></div>';
    }
});
