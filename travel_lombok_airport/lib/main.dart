import 'dart:convert';
import 'dart:io';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:url_launcher/url_launcher.dart';
import 'package:webview_flutter/webview_flutter.dart';
import 'package:webview_flutter_android/webview_flutter_android.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  runApp(const TravelLombokApp());
}

class TravelLombokApp extends StatelessWidget {
  const TravelLombokApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Travel Lombok Airport',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        colorScheme: ColorScheme.fromSeed(seedColor: const Color(0xFF0D6EFD)),
        useMaterial3: true,
      ),
      home: const WebViewPage(),
    );
  }
}

class WebViewPage extends StatefulWidget {
  const WebViewPage({super.key});

  @override
  State<WebViewPage> createState() => _WebViewPageState();
}

class _WebViewPageState extends State<WebViewPage> with WidgetsBindingObserver {
  static const String _initialUrl = 'https://travellombokairport.com/?app=1';

  /// CSS & JS to prevent long-press context menu, link URL preview, text
  /// selection, and drag previews while keeping form inputs usable.
  static const String _disableLinkPreviewScript = '''
    (function() {
      if (window.__noCalloutInstalled) return;
      window.__noCalloutInstalled = true;

      var styleId = 'app-no-callout-style';
      function injectStyle() {
        if (document.getElementById(styleId)) return;
        var style = document.createElement('style');
        style.id = styleId;
        style.textContent = `
          *:not(input):not(textarea):not([contenteditable="true"]) {
            -webkit-touch-callout: none !important;
            -webkit-user-select: none !important;
            -khtml-user-select: none !important;
            -moz-user-select: none !important;
            -ms-user-select: none !important;
            user-select: none !important;
          }
          a, img {
            -webkit-touch-callout: none !important;
            -webkit-user-drag: none !important;
            user-drag: none !important;
          }
          html, body {
            scrollbar-width: none !important;
            -ms-overflow-style: none !important;
          }
          html::-webkit-scrollbar, body::-webkit-scrollbar {
            display: none !important;
            width: 0 !important;
            height: 0 !important;
            background: transparent !important;
          }
        `;
        var target = document.head || document.documentElement;
        if (target) target.appendChild(style);
      }

      injectStyle();
      document.addEventListener('DOMContentLoaded', injectStyle);

      window.addEventListener('contextmenu', function(e) {
        e.preventDefault();
        e.stopPropagation();
        return false;
      }, true);

      window.addEventListener('dragstart', function(e) {
        if (e.target && (e.target.tagName === 'A' || e.target.tagName === 'IMG')) {
          e.preventDefault();
        }
      }, true);
    })();
  ''';

  static const MethodChannel _permissionChannel = MethodChannel('travel_lombok_airport/permissions');

  late final WebViewController _controller;

  bool _hasError = false;
  bool _isCheckingConnection = false;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);

    _controller = WebViewController()
      ..setJavaScriptMode(JavaScriptMode.unrestricted)
      ..enableZoom(false)
      ..addJavaScriptChannel(
        'AppFileDownloader',
        onMessageReceived: _handleFileDownloadMessage,
      )
      ..setNavigationDelegate(
        NavigationDelegate(
          onPageStarted: (url) async {
            if (mounted && _hasError) {
              setState(() => _hasError = false);
            }
            await _injectNoCallout();
          },
          onPageFinished: (url) async {
            await _injectNoCallout();
          },
          onWebResourceError: (error) {
            if ((error.isForMainFrame ?? true) && mounted) {
              setState(() => _hasError = true);
            }
          },
          onNavigationRequest: (request) {
            final uri = Uri.tryParse(request.url);
            if (uri != null && _shouldOpenExternally(uri)) {
              _launchExternal(uri);
              return NavigationDecision.prevent;
            }
            return NavigationDecision.navigate;
          },
        ),
      );

    final platformController = _controller.platform;
    if (platformController is AndroidWebViewController) {
      platformController.setGeolocationEnabled(true);
      platformController.setGeolocationPermissionsPromptCallbacks(
        onShowPrompt: (request) async {
          final granted = await _requestLocationPermission();
          return GeolocationPermissionsResponse(
            allow: granted,
            retain: true,
          );
        },
      );
    }

    _requestLocationPermission();
    _checkConnectionAndLoad();
  }

  Future<void> _handleFileDownloadMessage(JavaScriptMessage message) async {
    try {
      final data = jsonDecode(message.message) as Map<String, dynamic>;
      final filename = (data['filename'] as String?) ?? 'e-Tiket.pdf';
      final base64Str = (data['base64'] as String?) ?? '';
      if (base64Str.isEmpty) return;

      final saved = await _permissionChannel.invokeMapMethod<String, dynamic>(
        'savePdfFile',
        {
          'filename': filename,
          'base64': base64Str,
        },
      );

      if (!mounted) return;
      final savedName = (saved?['filename'] as String?) ?? filename;
      final savedUri = saved?['uri'] as String?;

      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          backgroundColor: const Color(0xFF0B5D4B),
          duration: const Duration(seconds: 6),
          content: Text('E-Tiket disimpan ke Download: $savedName'),
          action: savedUri != null
              ? SnackBarAction(
                  label: 'Buka PDF',
                  textColor: const Color(0xFFF3D19C),
                  onPressed: () {
                    _permissionChannel.invokeMethod('openContentUri', {'uri': savedUri});
                  },
                )
              : null,
        ),
      );
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          backgroundColor: const Color(0xFFDC2626),
          content: Text('Gagal menyimpan PDF: $e'),
        ),
      );
    }
  }

  Future<bool> _requestLocationPermission() async {
    if (!Platform.isAndroid) return true;
    try {
      final result = await _permissionChannel.invokeMethod<bool>('requestLocationPermission');
      return result ?? false;
    } catch (_) {
      return false;
    }
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    super.dispose();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed && _hasError) {
      _checkConnectionAndLoad();
    }
  }

  Future<bool> _hasInternetConnection() async {
    try {
      final result = await InternetAddress.lookup('travellombokairport.com')
          .timeout(const Duration(seconds: 4));
      return result.isNotEmpty && result.first.rawAddress.isNotEmpty;
    } catch (_) {
      return false;
    }
  }

  Future<void> _checkConnectionAndLoad() async {
    if (mounted) {
      setState(() => _isCheckingConnection = true);
    }
    final online = await _hasInternetConnection();
    if (!mounted) return;
    if (!online) {
      setState(() {
        _hasError = true;
        _isCheckingConnection = false;
      });
      return;
    }
    setState(() {
      _hasError = false;
      _isCheckingConnection = false;
    });
    _controller.loadRequest(Uri.parse(_initialUrl));
  }

  Future<void> _injectNoCallout() async {
    try {
      await _controller.runJavaScript(_disableLinkPreviewScript);
    } catch (_) {
      // Ignore if page is not ready yet during early navigation.
    }
  }

  bool _shouldOpenExternally(Uri uri) {
    final scheme = uri.scheme.toLowerCase();
    if (scheme != 'http' && scheme != 'https') {
      return true;
    }

    final host = uri.host.toLowerCase();
    if (host == 'wa.me' ||
        host == 'api.whatsapp.com' ||
        host == 'maps.google.com' ||
        host == 'maps.app.goo.gl') {
      return true;
    }

    return false;
  }

  Future<void> _launchExternal(Uri uri) async {
    if (await canLaunchUrl(uri)) {
      await launchUrl(uri, mode: LaunchMode.externalApplication);
    }
  }

  Future<void> _handleBackNavigation() async {
    if (await _controller.canGoBack()) {
      await _controller.goBack();
      return;
    }
    if (mounted) {
      await SystemNavigator.pop();
    }
  }

  Widget _buildWebViewWidget() {
    if (Platform.isAndroid && _controller.platform is AndroidWebViewController) {
      return WebViewWidget.fromPlatformCreationParams(
        params: AndroidWebViewWidgetCreationParams(
          controller: _controller.platform as AndroidWebViewController,
          displayWithHybridComposition: true,
        ),
      );
    }
    return WebViewWidget(controller: _controller);
  }

  @override
  Widget build(BuildContext context) {
    return PopScope(
      canPop: false,
      onPopInvokedWithResult: (didPop, result) async {
        if (!didPop) {
          await _handleBackNavigation();
        }
      },
      child: Scaffold(
        body: Stack(
          children: [
            SafeArea(
              child: _buildWebViewWidget(),
            ),
            if (_hasError)
              Positioned.fill(
                child: _OfflineErrorView(
                  isRetrying: _isCheckingConnection,
                  onRetry: _checkConnectionAndLoad,
                ),
              ),
          ],
        ),
      ),
    );
  }
}

class _OfflineErrorView extends StatelessWidget {
  const _OfflineErrorView({
    required this.onRetry,
    this.isRetrying = false,
  });

  final VoidCallback onRetry;
  final bool isRetrying;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      height: double.infinity,
      decoration: const BoxDecoration(
        gradient: LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [
            Color(0xFF094A3B),
            Color(0xFF0B5D4B),
            Color(0xFF0F3D5E),
          ],
        ),
      ),
      child: SafeArea(
        child: Center(
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 28),
            child: Container(
              constraints: const BoxConstraints(maxWidth: 380),
              padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 30),
              decoration: BoxDecoration(
                color: const Color(0xFFFDFBF7),
                borderRadius: BorderRadius.circular(24),
                border: Border.all(color: const Color(0xFFE6E0D4)),
                boxShadow: const [
                  BoxShadow(
                    color: Color(0x3D000000),
                    blurRadius: 36,
                    offset: Offset(0, 18),
                  ),
                ],
              ),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Container(
                    width: 76,
                    height: 76,
                    decoration: BoxDecoration(
                      color: const Color(0xFFFEF2F2),
                      shape: BoxShape.circle,
                      border: Border.all(color: const Color(0xFFFECACA)),
                    ),
                    child: const Icon(
                      Icons.wifi_off_rounded,
                      size: 38,
                      color: Color(0xFFDC2626),
                    ),
                  ),
                  const SizedBox(height: 20),
                  const Text(
                    'ANDA SEDANG OFFLINE',
                    style: TextStyle(
                      fontSize: 11,
                      fontWeight: FontWeight.w800,
                      letterSpacing: 1.6,
                      color: Color(0xFFB87333),
                    ),
                    textAlign: TextAlign.center,
                  ),
                  const SizedBox(height: 8),
                  const Text(
                    'Tidak Ada Koneksi Internet',
                    style: TextStyle(
                      fontSize: 21,
                      fontWeight: FontWeight.w800,
                      color: Color(0xFF131D24),
                      height: 1.25,
                    ),
                    textAlign: TextAlign.center,
                  ),
                  const SizedBox(height: 10),
                  const Text(
                    'Harap hubungkan perangkat Anda ke jaringan Wi-Fi atau data seluler untuk mengakses layanan Travel Lombok Airport.',
                    style: TextStyle(
                      fontSize: 13.5,
                      color: Color(0xFF52606D),
                      height: 1.55,
                    ),
                    textAlign: TextAlign.center,
                  ),
                  const SizedBox(height: 18),
                  Container(
                    width: double.infinity,
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      color: const Color(0xFFF7F4EE),
                      borderRadius: BorderRadius.circular(12),
                      border: Border.all(color: const Color(0xFFE6E0D4)),
                    ),
                    child: const Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'Saran Pemecahan:',
                          style: TextStyle(
                            fontSize: 12,
                            fontWeight: FontWeight.w700,
                            color: Color(0xFF131D24),
                          ),
                        ),
                        SizedBox(height: 4),
                        Text(
                          '• Aktifkan Wi-Fi atau paket data seluler Anda\n• Pastikan Mode Pesawat tidak dalam keadaan aktif',
                          style: TextStyle(
                            fontSize: 12,
                            color: Color(0xFF52606D),
                            height: 1.5,
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 22),
                  SizedBox(
                    width: double.infinity,
                    height: 48,
                    child: FilledButton.icon(
                      onPressed: isRetrying ? null : onRetry,
                      style: FilledButton.styleFrom(
                        backgroundColor: const Color(0xFF0B5D4B),
                        foregroundColor: Colors.white,
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(12),
                        ),
                      ),
                      icon: isRetrying
                          ? const SizedBox(
                              width: 18,
                              height: 18,
                              child: CircularProgressIndicator(
                                strokeWidth: 2.2,
                                color: Colors.white,
                              ),
                            )
                          : const Icon(Icons.refresh_rounded),
                      label: Text(
                        isRetrying ? 'Memeriksa Koneksi...' : 'Hubungkan Ulang',
                        style: const TextStyle(
                          fontSize: 14.5,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}
