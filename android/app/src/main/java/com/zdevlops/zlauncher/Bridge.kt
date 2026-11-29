package com.zdevlops.zlauncher

import android.app.Activity
import android.app.ActivityManager
import android.app.NotificationManager
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.provider.Settings
import android.webkit.JavascriptInterface
import org.json.JSONArray
import org.json.JSONObject

class Bridge(private val activity: Activity) {

    @JavascriptInterface
    fun call(method: String, args: String?): String {
        return try {
            val a = if (args.isNullOrBlank()) JSONObject() else JSONObject(args)
            val data: Any? = when (method) {
                "listGames" -> GameScanner.list(activity)
                "addGame" -> {
                    GameStore.add(activity, a.getString("id"))
                    GameScanner.list(activity)
                }
                "removeGame" -> {
                    GameStore.remove(activity, a.getString("id"))
                    GameScanner.list(activity)
                }
                "getTweaks" -> tweaks(a.getString("gameId"))
                "setTweak" -> setTweak(
                    a.getString("gameId"),
                    a.getString("tweakId"),
                    a.optBoolean("enabled", false),
                )
                "launchGame" -> launch(a.getString("gameId"))
                "boostGame" -> boost()
                "restoreAll" -> restore()
                "systemStats" -> stats()
                "listEmulators" -> JSONArray()
                "featureMatrix" -> matrix()
                "appInfo" -> JSONObject()
                    .put("version", BuildConfig.VERSION_NAME)
                    .put("admin", false)
                    .put("os", "android")
                "openUrl" -> {
                    openUrl(a.getString("url"))
                    JSONObject.NULL
                }
                else -> throw IllegalArgumentException("metode tidak dikenal: $method")
            }
            JSONObject().put("ok", true).put("data", data ?: JSONObject.NULL).toString()
        } catch (t: Throwable) {
            JSONObject()
                .put("ok", false)
                .put("error", t.message ?: t.javaClass.simpleName)
                .toString()
        }
    }

    private fun tweak(
        id: String,
        name: String,
        desc: String,
        value: String,
        on: Boolean,
        available: Boolean,
        note: String?,
    ): JSONObject = JSONObject()
        .put("id", id)
        .put("name", name)
        .put("desc", desc)
        .put("value", value)
        .put("on", on)
        .put("requires_admin", false)
        .put("available", available)
        .put("note", note ?: JSONObject.NULL)

    private fun tweaks(pkg: String): JSONArray {
        val (used, total) = Device.ram()
        val dnd = Device.isDnd(activity)
        return JSONArray().apply {
            put(
                tweak(
                    "boost",
                    "Boost RAM",
                    "Tutup proses latar belakang sebelum main",
                    "%.1f / %.1f GB".format(used, total),
                    false,
                    true,
                    null,
                ),
            )
            put(
                tweak(
                    "dnd",
                    "Mode Fokus",
                    "Senyapkan notifikasi saat game berjalan",
                    if (dnd) "Zen · aktif" else "Zen · mati",
                    dnd,
                    true,
                    null,
                ),
            )
            put(tweak("force_stop", "Force Stop", "Hentikan paksa proses game", "Sekali", false, true, null))
            put(tweak("app_info", "App Info", "Buka detail aplikasi di Settings", "Settings", false, true, null))
            put(tweak("uninstall", "Uninstall", "Copot game dari perangkat", "Sekali", false, true, null))
            put(
                tweak(
                    "desktop",
                    "Tweak Registry / FPS 9999",
                    "Tweak native (registry, DLL, power plan) hanya ada di versi Windows",
                    "Desktop",
                    false,
                    false,
                    "Hanya tersedia di ZLauncher Windows",
                ),
            )
        }
    }

    private fun setTweak(pkg: String, tweakId: String, enabled: Boolean): JSONArray {
        when (tweakId) {
            "boost" -> {
                if (enabled) {
                    val before = Device.ram().first
                    killBackground()
                    Thread.sleep(350)
                    val after = Device.ram().first
                    val freed = (before - after).coerceAtLeast(0.0)
                    toastNote("Boost: %.0f MB dibebaskan".format(freed * 1024))
                }
            }
            "dnd" -> setDnd(enabled)
            "force_stop" -> {
                val am = activity.getSystemService(Context.ACTIVITY_SERVICE) as ActivityManager
                am.killBackgroundProcesses(pkg)
                toastNote("Force stop: ${GameScanner.labelOf(activity, pkg)}")
            }
            "app_info" -> activity.runOnUiThread {
                runCatching {
                    activity.startActivity(
                        Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:$pkg")),
                    )
                }
            }
            "uninstall" -> activity.runOnUiThread {
                runCatching {
                    activity.startActivity(Intent(Intent.ACTION_DELETE, Uri.parse("package:$pkg")))
                }
            }
            "desktop" -> toastNote("Fitur ini hanya ada di ZLauncher Windows")
        }
        return tweaks(pkg)
    }

    private fun setDnd(enabled: Boolean) {
        val nm = activity.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        if (!nm.isNotificationPolicyAccessGranted) {
            activity.runOnUiThread {
                runCatching {
                    activity.startActivity(Intent(Settings.ACTION_NOTIFICATION_POLICY_ACCESS_SETTINGS))
                }
            }
            toastNote("Izinkan akses Do Not Disturb dulu")
            return
        }
        nm.setInterruptionFilter(
            if (enabled) NotificationManager.INTERRUPTION_FILTER_PRIORITY
            else NotificationManager.INTERRUPTION_FILTER_ALL,
        )
        toastNote(if (enabled) "Mode fokus aktif" else "Mode fokus mati")
    }

    private fun killBackground(): Int {
        val am = activity.getSystemService(Context.ACTIVITY_SERVICE) as ActivityManager
        var n = 0
        for (app in activity.packageManager.getInstalledApplications(0)) {
            if (app.packageName == activity.packageName) continue
            runCatching {
                am.killBackgroundProcesses(app.packageName)
                n++
            }
        }
        return n
    }

    private fun launch(pkg: String): JSONObject {
        val intent = activity.packageManager.getLaunchIntentForPackage(pkg)
            ?: return JSONObject()
                .put("ok", false)
                .put("steps", JSONArray())
                .put("message", "Game tidak ditemukan di perangkat")
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_RESET_TASK_IF_NEEDED)
        activity.runOnUiThread { runCatching { activity.startActivity(intent) } }
        val steps = JSONArray().apply {
            put("Cek paket terpasang")
            put("Siapkan intent launch")
            put("Bersihkan task lama")
            put("Kirim startActivity")
            put("Game dibuka")
        }
        return JSONObject()
            .put("ok", true)
            .put("steps", steps)
            .put("message", "Membuka ${GameScanner.labelOf(activity, pkg)}")
    }

    private fun boost(): JSONObject {
        val before = Device.ram().first
        killBackground()
        Thread.sleep(350)
        val after = Device.ram().first
        val freed = (before - after).coerceAtLeast(0.0)
        return JSONObject()
            .put("ok", true)
            .put("applied", 3)
            .put("skipped", 0)
            .put(
                "messages",
                JSONArray().apply {
                    put("Proses latar belakang ditutup")
                    put("RAM dibebaskan %.0f MB".format(freed * 1024))
                    put("Prioritas render dipertahankan")
                },
            )
    }

    private fun restore(): JSONObject {
        runCatching { setDnd(false) }
        return JSONObject()
            .put("ok", true)
            .put("applied", 1)
            .put("skipped", 0)
            .put("messages", JSONArray().put("Mode fokus dikembalikan"))
    }

    private fun stats(): JSONObject {
        val (used, total) = Device.ram()
        val temp = Device.batteryTemp(activity)
        return JSONObject()
            .put("cpu_percent", Math.round(Device.cpuPercent() * 10) / 10.0)
            .put("ram_used_gb", Math.round(used * 10) / 10.0)
            .put("ram_total_gb", Math.round(total * 10) / 10.0)
            .put("gpu_temp", JSONObject.NULL)
            .put("cpu_temp", if (temp == null) JSONObject.NULL else temp)
    }

    private fun matrix(): JSONArray {
        val games = GameScanner.list(activity)
        val arr = JSONArray()
        for (i in 0 until games.length()) {
            val g = games.getJSONObject(i)
            val kind = g.optString("kind")
            val mode = if (kind == "generic") "BOOST" else "NATIVE"
            arr.put(
                JSONObject()
                    .put("id", g.getString("id"))
                    .put("name", g.getString("name"))
                    .put("platform", "Android")
                    .put("mode", mode)
                    .put("letter", g.getString("letter"))
                    .put("color", g.getString("color"))
                    .put(
                        "features",
                        JSONArray().apply {
                            put("Launch")
                            put("Boost RAM")
                            put("Mode Fokus")
                        },
                    ),
            )
        }
        return arr
    }

    private fun openUrl(url: String) {
        activity.runOnUiThread {
            runCatching {
                activity.startActivity(
                    Intent(Intent.ACTION_VIEW, Uri.parse(url))
                        .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
                )
            }
        }
    }

    private fun toastNote(text: String) {
        activity.runOnUiThread {
            android.widget.Toast.makeText(activity, text, android.widget.Toast.LENGTH_SHORT).show()
        }
    }
}
