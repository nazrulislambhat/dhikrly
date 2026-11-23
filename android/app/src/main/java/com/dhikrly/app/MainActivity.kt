package com.dhikrly.app

import android.Manifest
import android.annotation.SuppressLint
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Bitmap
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
    ) { _ ->
        // Permissions handled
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

        nativeBridge = DhikrlyNativeBridge(this, binding.webView)

        setupSwipeRefresh()
        setupWebView()
        setupOfflineFallbackUI()
        setupBackNavigation()
        requestEssentialPermissions()

        val initialUrl = resolveTargetUrl(intent)
        binding.webView.loadUrl(initialUrl)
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
        val extraRoute = intent?.getStringExtra(EXTRA_TARGET_ROUTE)
        if (!extraRoute.isNullOrBlank()) {
            return if (extraRoute.startsWith("http")) extraRoute else "$BASE_APP_URL$extraRoute"
        }
        val dataUri = intent?.data
        if (dataUri != null && dataUri.toString().isNotBlank()) {
            return dataUri.toString()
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
        // Only allow pull-to-refresh when webView is at the very top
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

            // Custom User Agent to identify native Android app
            val defaultUa = userAgentString
            userAgentString = "$defaultUa DhikrlyNativeAndroid/2.5.0"
        }

        webView.addJavascriptInterface(nativeBridge, "DhikrlyNative")

        webView.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView?, request: WebResourceRequest?): Boolean {
                val url = request?.url?.toString() ?: return false
                val uri = Uri.parse(url)
                val host = uri.host?.lowercase() ?: ""

                // Internal Dhikrly pages stay within the app
                if (host.contains("dhikrly.com") || host.contains("localhost") || host.contains("127.0.0.1")) {
                    return false
                }

                // External links open in default Android browser / app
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

                // If page loaded successfully, hide offline fallback
                binding.offlineContainer.visibility = View.GONE
                binding.swipeRefresh.visibility = View.VISIBLE

                // Inject Dhikrly Native Polyfill
                val polyfill = """
                    (function() {
                        window.isDhikrlyNativeApp = true;
                        window.dhikrlyNativePlatform = 'android';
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
                    // Show Native Offline Fallback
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

                // Double tap back to exit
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
