package com.zdevlops.zlauncher

import android.annotation.SuppressLint
import android.app.Activity
import android.graphics.Color
import android.os.Bundle
import android.view.ViewGroup
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import java.io.ByteArrayInputStream
import java.io.IOException

class MainActivity : Activity() {

    private lateinit var web: WebView

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        window.statusBarColor = Color.parseColor("#050507")
        window.navigationBarColor = Color.parseColor("#050507")

        web = WebView(this).apply {
            setBackgroundColor(Color.parseColor("#050507"))
            settings.apply {
                javaScriptEnabled = true
                domStorageEnabled = true
                databaseEnabled = true
                allowFileAccess = false
                allowContentAccess = false
                mediaPlaybackRequiresUserGesture = false
                cacheMode = WebSettings.LOAD_DEFAULT
                textZoom = 100
                userAgentString = "$userAgentString ZLauncherAndroid/${BuildConfig.VERSION_NAME}"
            }
            webViewClient = object : WebViewClient() {
                override fun shouldInterceptRequest(
                    view: WebView,
                    request: WebResourceRequest,
                ): WebResourceResponse? = assetResponse(request.url.host, request.url.path)
            }
            webChromeClient = WebChromeClient()
            addJavascriptInterface(Bridge(this@MainActivity), "ZLAndroid")
        }

        if (BuildConfig.DEBUG) WebView.setWebContentsDebuggingEnabled(true)

        setContentView(web, ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT))
        web.loadUrl("https://appassets.androidplatform.net/assets/www/index.html")
    }

    private fun assetResponse(host: String?, path: String?): WebResourceResponse? {
        if (host != "appassets.androidplatform.net" || path == null) return null
        val rel = if (path.startsWith("/assets/www/")) path.removePrefix("/assets/www/") else path.trimStart('/')
        if (rel.isBlank()) return null
        return try {
            WebResourceResponse(
                mimeOf(rel),
                null,
                200,
                "OK",
                mapOf("Cache-Control" to "no-store"),
                assets.open("www/$rel"),
            )
        } catch (e: IOException) {
            WebResourceResponse(
                "text/plain",
                "utf-8",
                404,
                "Not Found",
                emptyMap(),
                ByteArrayInputStream(ByteArray(0)),
            )
        }
    }

    private fun mimeOf(name: String): String = when (name.substringAfterLast('.', "").lowercase()) {
        "html", "htm" -> "text/html"
        "js", "mjs" -> "text/javascript"
        "css" -> "text/css"
        "json" -> "application/json"
        "svg" -> "image/svg+xml"
        "png" -> "image/png"
        "jpg", "jpeg" -> "image/jpeg"
        "webp" -> "image/webp"
        "ico" -> "image/x-icon"
        "ttf" -> "font/ttf"
        "otf" -> "font/otf"
        "woff" -> "font/woff"
        "woff2" -> "font/woff2"
        "txt", "log" -> "text/plain"
        else -> "application/octet-stream"
    }

    @Deprecated("Deprecated in Java")
    override fun onBackPressed() {
        if (::web.isInitialized && web.canGoBack()) web.goBack() else {
            @Suppress("DEPRECATION")
            super.onBackPressed()
        }
    }

    override fun onDestroy() {
        if (::web.isInitialized) {
            web.removeJavascriptInterface("ZLAndroid")
            web.destroy()
        }
        super.onDestroy()
    }
}
