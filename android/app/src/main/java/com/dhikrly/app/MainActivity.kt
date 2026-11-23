package com.dhikrly.app

import android.Manifest
import android.annotation.SuppressLint
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.graphics.Color
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.view.View
import android.webkit.GeolocationPermissions
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Toast
import androidx.activity.ComponentActivity
import androidx.activity.OnBackPressedCallback
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.core.content.ContextCompat
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import com.dhikrly.app.bridge.DhikrlyNativeBridge
import com.dhikrly.app.databinding.ActivityMainBinding

class MainActivity : ComponentActivity() {

    private lateinit var binding: ActivityMainBinding
    private lateinit var nativeBridge: DhikrlyNativeBridge

    private var backPressedTime: Long = 0
    private var fileUploadCallback: ValueCallback<Array<Uri>>? = null

    // Offline Tasbih state
    private var offlineTasbihCount = 0
    private var offlinePhraseIndex = 0
    private val offlinePhrases = listOf(
        Pair("سُبْحَانَ اللَّهِ", "Subḥānallāh — Glory be to Allah"),
        Pair("الْحَمْدُ لِلَّهِ", "Alḥamdulillāh — All praise is due to Allah"),
        Pair("اللَّهُ أَكْبَرُ", "Allāhu Akbar — Allah is the Greatest"),
        Pair("أَسْتَغْفِرُ اللَّهَ", "Astaghfirullāh — I seek forgiveness from Allah")
    )

    private val requestPermissionLauncher = registerForActivityResult(
        ActivityResultContracts.RequestMultiplePermissions()
    ) { permissions ->
        // Notify bridge or web if notification permission was granted
        if (permissions[Manifest.permission.POST_NOTIFICATIONS] == true) {
            nativeBridge.showToast("Notifications enabled for Azān & daily adhkār.")
        }
    }

    private val fileChooserLauncher = registerForActivityResult(
        ActivityResultContracts.StartActivityForResult()
    ) { result ->
        if (result.resultCode == RESULT_OK) {
            val data = result.data
            val uris = WebChromeClient.FileChooserParams.parseResult(result.resultCode, data)
            fileUploadCallback?.onReceiveValue(uris)
        } else {
            fileUploadCallback?.onReceiveValue(null)
        }
        fileUploadCallback = null
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()

        binding = ActivityMainBinding.inflate(layoutInflater)
        setContentView(binding.root)

        setupSystemBarInsets()

        nativeBridge = DhikrlyNativeBridge(this, binding.webView)

        setupSwipeRefresh()
        setupWebView()
        setupOfflineFallbackUI()
        setupBackNavigation()
        requestEssentialPermissions()

        val initialUrl = resolveTargetUrl(intent)
        binding.webView.loadUrl(initialUrl)
    }

    private fun setupSystemBarInsets() {
        val windowInsetsController = WindowInsetsControllerCompat(window, window.decorView)
        // Ensure status bar icons are crisp white over dark emerald sanctuary header
        windowInsetsController.isAppearanceLightStatusBars = false
        windowInsetsController.isAppearanceLightNavigationBars = false

        ViewCompat.setOnApplyWindowInsetsListener(binding.rootContainer) { _, windowInsets ->
            val statusBarTop = windowInsets.getInsets(WindowInsetsCompat.Type.statusBars()).top
            val navBarBottom = windowInsets.getInsets(WindowInsetsCompat.Type.navigationBars()).bottom

            binding.statusBarBackground.layoutParams.height = statusBarTop
            binding.statusBarBackground.requestLayout()

            // Ensure content doesn't get covered by gesture navigation bar
            binding.webView.setPadding(0, 0, 0, navBarBottom)
            windowInsets
        }
    }

    /**
     * Dynamically update system status bar appearance and spacer background color
     */
    fun updateStatusBar(isLight: Boolean, colorHex: String? = null) {
        runOnUiThread {
            try {
                val insetsController = WindowInsetsControllerCompat(window, window.decorView)
                insetsController.isAppearanceLightStatusBars = isLight
                insetsController.isAppearanceLightNavigationBars = isLight

                colorHex?.let {
                    val color = Color.parseColor(it)
                    binding.statusBarBackground.setBackgroundColor(color)
                }
            } catch (_: Exception) {}
        }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        val targetUrl = resolveTargetUrl(intent)
        if (targetUrl != binding.webView.url) {
            binding.webView.loadUrl(targetUrl)
        }
    }

    private fun resolveTargetUrl(intent: Intent?): String {
        val dataUri = intent?.data
        if (dataUri != null) {
            val uriString = dataUri.toString()
            if (dataUri.scheme == "dhikrly" && dataUri.host == "auth" && dataUri.path?.contains("callback") == true) {
                // Custom scheme OAuth redirect handoff
                return "$BASE_APP_URL/auth/callback?" + (dataUri.query ?: "") + (if (dataUri.fragment != null) "#" + dataUri.fragment else "")
            }
            if (uriString.contains("/auth/callback")) {
                return uriString
            }
            if (dataUri.host?.contains("dhikrly.com") == true) {
                return uriString
            }
        }

        val extraRoute = intent?.getStringExtra(EXTRA_TARGET_ROUTE)
        if (!extraRoute.isNullOrBlank()) {
            return if (extraRoute.startsWith("http")) extraRoute else "$BASE_APP_URL$extraRoute"
        }
        return BASE_APP_URL
    }

    private fun setupSwipeRefresh() {
        binding.swipeRefresh.setColorSchemeColors(
            getColor(R.color.forest_sanctuary),
            getColor(R.color.pine_teal),
            getColor(R.color.vivid_sunnah)
        )
        binding.swipeRefresh.setOnRefreshListener {
            binding.webView.reload()
        }
        binding.swipeRefresh.setOnChildScrollUpCallback { _, _ ->
            binding.webView.scrollY > 0
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun setupWebView() {
        val webView = binding.webView
        val settings = webView.settings

        settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            databaseEnabled = true
            mediaPlaybackRequiresUserGesture = false
            allowFileAccess = true
            allowContentAccess = true
            cacheMode = WebSettings.LOAD_DEFAULT
            setSupportZoom(false)
            builtInZoomControls = false
            displayZoomControls = false
            useWideViewPort = true
            loadWithOverviewMode = true
            setGeolocationEnabled(true)

            // Remove '; wv' and 'Version/4.0' to enable Google Sign-In directly in-app
            val defaultUa = userAgentString
            val cleanUa = defaultUa.replace("; wv", "").replace(Regex("Version/\\d+\\.\\d+ "), "")
            userAgentString = "$cleanUa DhikrlyNativeAndroid/2.5.2"
        }

        webView.addJavascriptInterface(nativeBridge, "DhikrlyNative")

        webView.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView?, request: WebResourceRequest?): Boolean {
                val url = request?.url?.toString() ?: return false
                val uri = Uri.parse(url)
                val host = uri.host?.lowercase() ?: ""

                // Allow internal Dhikrly pages AND OAuth providers to complete inside the app
                if (host.contains("dhikrly.com") ||
                    host.contains("localhost") ||
                    host.contains("127.0.0.1") ||
                    host.contains("accounts.google.com") ||
                    host.contains("accounts.google") ||
                    host.contains("google.com") ||
                    host.contains("supabase.co") ||
                    host.contains("appleid.apple.com")) {
                    return false
                }

                // Deep links to Dhikrly scheme
                if (uri.scheme == "dhikrly") {
                    val resolved = resolveTargetUrl(Intent(Intent.ACTION_VIEW, uri))
                    view?.loadUrl(resolved)
                    return true
                }

                // External links (e.g. WhatsApp, donation links, external references) open in default Android browser
                try {
                    val intent = Intent(Intent.ACTION_VIEW, uri)
                    startActivity(intent)
                } catch (_: Exception) {}
                return true
            }

            override fun onPageStarted(view: WebView?, url: String?, favicon: Bitmap?) {
                super.onPageStarted(view, url, favicon)
                binding.loadingProgress.visibility = View.VISIBLE
            }

            override fun onPageFinished(view: WebView?, url: String?) {
                super.onPageFinished(view, url)
                binding.loadingProgress.visibility = View.GONE
                binding.swipeRefresh.isRefreshing = false

                binding.offlineContainer.visibility = View.GONE
                binding.swipeRefresh.visibility = View.VISIBLE

                // Inject Dhikrly Native Polyfill (Haptics + Native Notifications)
                val polyfill = """
                    (function() {
                        window.isDhikrlyNativeApp = true;
                        window.dhikrlyNativePlatform = 'android';

                        // 1. Hardware Haptics
                        if (window.DhikrlyNative && window.DhikrlyNative.vibrate) {
                            var origVibrate = navigator.vibrate ? navigator.vibrate.bind(navigator) : null;
                            navigator.vibrate = function(pattern) {
                                try {
                                    if (Array.isArray(pattern)) {
                                        window.DhikrlyNative.vibratePattern(JSON.stringify(pattern));
                                    } else {
                                        window.DhikrlyNative.vibrate(Number(pattern) || 15);
                                    }
                                } catch(e) {}
                                if (origVibrate) {
                                    try { origVibrate(pattern); } catch(e) {}
                                }
                                return true;
                            };
                        }

                        // 2. Native Android Notifications Polyfill
                        window.Notification = function(title, options) {
                            options = options || {};
                            if (window.DhikrlyNative && window.DhikrlyNative.showNotification) {
                                window.DhikrlyNative.showNotification(title, options.body || '', options.tag || 'general');
                            }
                        };
                        window.Notification.permission = 'granted';
                        window.Notification.requestPermission = function(cb) {
                            if (window.DhikrlyNative && window.DhikrlyNative.requestNotificationPermission) {
                                window.DhikrlyNative.requestNotificationPermission();
                            }
                            var res = Promise.resolve('granted');
                            if (cb) cb('granted');
                            return res;
                        };
                    })();
                """.trimIndent()
                view?.evaluateJavascript(polyfill, null)
            }

            override fun onReceivedError(
                view: WebView?,
                request: WebResourceRequest?,
                error: WebResourceError?
            ) {
                super.onReceivedError(view, request, error)
                if (request?.isForMainFrame == true) {
                    binding.loadingProgress.visibility = View.GONE
                    binding.swipeRefresh.isRefreshing = false
                    binding.swipeRefresh.visibility = View.GONE
                    binding.offlineContainer.visibility = View.VISIBLE
                }
            }
        }

        webView.webChromeClient = object : WebChromeClient() {
            override fun onProgressChanged(view: WebView?, newProgress: Int) {
                super.onProgressChanged(view, newProgress)
                binding.loadingProgress.progress = newProgress
                if (newProgress >= 100) {
                    binding.loadingProgress.visibility = View.GONE
                }
            }

            override fun onGeolocationPermissionsShowPrompt(
                origin: String?,
                callback: GeolocationPermissions.Callback?
            ) {
                val hasFine = ContextCompat.checkSelfPermission(
                    this@MainActivity,
                    Manifest.permission.ACCESS_FINE_LOCATION
                ) == PackageManager.PERMISSION_GRANTED
                val hasCoarse = ContextCompat.checkSelfPermission(
                    this@MainActivity,
                    Manifest.permission.ACCESS_COARSE_LOCATION
                ) == PackageManager.PERMISSION_GRANTED

                if (hasFine || hasCoarse) {
                    callback?.invoke(origin, true, false)
                } else {
                    requestPermissionLauncher.launch(
                        arrayOf(
                            Manifest.permission.ACCESS_FINE_LOCATION,
                            Manifest.permission.ACCESS_COARSE_LOCATION
                        )
                    )
                    callback?.invoke(origin, true, false)
                }
            }

            override fun onShowFileChooser(
                webView: WebView?,
                filePathCallback: ValueCallback<Array<Uri>>?,
                fileChooserParams: FileChooserParams?
            ): Boolean {
                fileUploadCallback?.onReceiveValue(null)
                fileUploadCallback = filePathCallback

                val intent = fileChooserParams?.createIntent() ?: Intent(Intent.ACTION_GET_CONTENT).apply {
                    type = "*/*"
                    addCategory(Intent.CATEGORY_OPENABLE)
                }

                try {
                    fileChooserLauncher.launch(intent)
                    return true
                } catch (_: Exception) {
                    fileUploadCallback = null
                    return false
                }
            }
        }
    }

    private fun setupOfflineFallbackUI() {
        binding.btnTasbihTap.setOnClickListener {
            offlineTasbihCount += 1
            nativeBridge.playHaptic("click")

            if (offlineTasbihCount % 33 == 0) {
                offlinePhraseIndex = (offlinePhraseIndex + 1) % offlinePhrases.size
                val currentPhrase = offlinePhrases[offlinePhraseIndex]
                binding.tvTasbihPhrase.text = currentPhrase.first
                binding.tvTasbihTranslation.text = currentPhrase.second
                nativeBridge.playHaptic("heavy")
            }

            binding.btnTasbihTap.text = "$offlineTasbihCount\nTAP"
        }

        binding.btnTasbihReset.setOnClickListener {
            offlineTasbihCount = 0
            offlinePhraseIndex = 0
            val currentPhrase = offlinePhrases[0]
            binding.tvTasbihPhrase.text = currentPhrase.first
            binding.tvTasbihTranslation.text = currentPhrase.second
            binding.btnTasbihTap.text = "0\nTAP"
            nativeBridge.playHaptic("tick")
        }

        binding.btnRetry.setOnClickListener {
            binding.offlineContainer.visibility = View.GONE
            binding.swipeRefresh.visibility = View.VISIBLE
            binding.loadingProgress.visibility = View.VISIBLE
            binding.webView.reload()
        }
    }

    private fun setupBackNavigation() {
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                if (binding.offlineContainer.visibility == View.VISIBLE) {
                    binding.offlineContainer.visibility = View.GONE
                    binding.swipeRefresh.visibility = View.VISIBLE
                    binding.webView.reload()
                    return
                }

                if (binding.webView.canGoBack()) {
                    binding.webView.goBack()
                    return
                }

                val now = System.currentTimeMillis()
                if (now - backPressedTime < 2000) {
                    finish()
                } else {
                    backPressedTime = now
                    Toast.makeText(this@MainActivity, "Press back again to exit Dhikrly", Toast.LENGTH_SHORT).show()
                }
            }
        })
    }

    private fun requestEssentialPermissions() {
        val permissions = mutableListOf<String>()

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            if (ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
                permissions.add(Manifest.permission.POST_NOTIFICATIONS)
            }
        }

        if (ContextCompat.checkSelfPermission(this, Manifest.permission.ACCESS_FINE_LOCATION) != PackageManager.PERMISSION_GRANTED) {
            permissions.add(Manifest.permission.ACCESS_FINE_LOCATION)
            permissions.add(Manifest.permission.ACCESS_COARSE_LOCATION)
        }

        if (permissions.isNotEmpty()) {
            requestPermissionLauncher.launch(permissions.toTypedArray())
        }
    }

    override fun onDestroy() {
        binding.webView.destroy()
        super.onDestroy()
    }

    companion object {
        const val BASE_APP_URL = "https://dhikrly.com"
        const val EXTRA_TARGET_ROUTE = "com.dhikrly.app.EXTRA_TARGET_ROUTE"
    }
}
