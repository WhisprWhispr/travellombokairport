export async function onRequest(context) {
    const { request, next } = context;
    const url = new URL(request.url);
    const pathLower = url.pathname.toLowerCase();

    // 1. Edge Honeypot: Tangkap scanner/bot pencari file sensitif & beri respons palsu (decoy)
    const honeypotPaths = [
        '/.env', '/.git', '/wp-login.php', '/wp-admin', '/wp-content', '/wp-includes',
        '/xmlrpc.php', '/phpmyadmin', '/pma', '/adminer', '/config.php', '/.htaccess',
        '/server-status', '/backup.zip', '/db.sql', '/dump.sql', '/database.sql', '/.aws/credentials'
    ];
    if (honeypotPaths.some(hp => pathLower === hp || pathLower.startsWith(hp + '/'))) {
        if (pathLower.includes('.env') || pathLower.includes('.git') || pathLower.includes('config')) {
            return new Response(
                `# Decoy Environment (Honeypot)\nAPP_ENV=sandbox\nDB_HOST=127.0.0.1\nDB_USER=decoy_readonly\nDB_PASS=not_a_real_password_0000\n`,
                { status: 200, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'X-Security-Decoy': 'true' } }
            );
        }
        return new Response(
            `<!doctype html><html><head><title>403 Forbidden</title></head><body><h1>403 Forbidden</h1><p>Access denied. Automated scan activity logged.</p></body></html>`,
            { status: 403, headers: { 'Content-Type': 'text/html; charset=utf-8', 'X-Security-Decoy': 'true' } }
        );
    }

    // Skip middleware for static assets, api routes, and auth/admin pages
    const skipPaths = [
        '/api', '/assets', 
        '/maintenance', '/maintenance.html', 
        '/admin', '/admin.html', 
        '/login', '/login.html', 
        '/register', '/register.html',
        '/driver', '/driver.html',
        '/reset-sandi', '/reset-sandi.html'
    ];
    
    // Check extensions
    if (url.pathname.match(/\.(css|js|png|jpg|jpeg|svg|ico|xml|json)$/i)) {
        return next();
    }

    // Check paths
    if (skipPaths.some(p => url.pathname.startsWith(p) || url.pathname === p)) {
        return next();
    }

    try {
        // Fetch settings from our API
        const apiUrl = new URL('/api/settings', request.url);
        
        // We set a short timeout so we don't block the request forever if Firestore is slow
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 2000);
        
        const res = await fetch(apiUrl.toString(), { 
            signal: controller.signal,
            headers: {
                'Cache-Control': 'no-cache'
            }
        });
        clearTimeout(timeoutId);

        if (res.ok) {
            const data = await res.json();
            if (data.maintenanceMode === true) {
                return Response.redirect(new URL('/maintenance.html', request.url), 302);
            }
        }
    } catch (e) {
        // If API fails or times out, fail open (allow users to see the site)
        console.error("Middleware maintenance check failed:", e);
    }

    // Continue to normal page
    return next();
}
