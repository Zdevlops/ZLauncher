package com.zdevlops.zlauncher

import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.os.BatteryManager
import java.io.File

object Device {
    private var lastIdle = -1L
    private var lastTotal = -1L

    private fun readStat(): Pair<Long, Long>? {
        return runCatching {
            val line = File("/proc/stat").readLines().first { it.startsWith("cpu ") }
            val parts = line.trim().split(Regex("\\s+")).drop(1).map { it.toLong() }
            val idle = parts[3] + (parts.getOrNull(4) ?: 0L)
            val total = parts.sum()
            idle to total
        }.getOrNull()
    }

    fun cpuPercent(): Double {
        val now = readStat() ?: return 0.0
        val prevIdle = lastIdle
        val prevTotal = lastTotal
        lastIdle = now.first
        lastTotal = now.second
        if (prevTotal <= 0 || now.second <= prevTotal) return 0.0
        val dTotal = now.second - prevTotal
        val dIdle = now.first - prevIdle
        val pct = (dTotal - dIdle).toDouble() / dTotal.toDouble() * 100.0
        return pct.coerceIn(0.0, 100.0)
    }

    fun ram(): Pair<Double, Double> {
        return runCatching {
            val lines = File("/proc/meminfo").readLines()
            fun kb(key: String) = lines.firstOrNull { it.startsWith("$key:") }
                ?.split(Regex("\\s+"))?.getOrNull(1)?.toDoubleOrNull() ?: 0.0
            val total = kb("MemTotal") / 1024.0 / 1024.0
            val avail = (if (kb("MemAvailable") > 0) kb("MemAvailable") else kb("MemFree")) / 1024.0 / 1024.0
            val used = (total - avail).coerceAtLeast(0.0)
            used to total
        }.getOrDefault(0.0 to 0.0)
    }

    fun batteryTemp(ctx: Context): Double? {
        return runCatching {
            val intent = ctx.registerReceiver(null, IntentFilter(Intent.ACTION_BATTERY_CHANGED))
                ?: return null
            val tenths = intent.getIntExtra(BatteryManager.EXTRA_TEMPERATURE, -1)
            if (tenths <= 0) null else tenths / 10.0
        }.getOrNull()
    }

    fun isDnd(ctx: Context): Boolean {
        return runCatching {
            val nm = ctx.getSystemService(Context.NOTIFICATION_SERVICE) as android.app.NotificationManager
            nm.currentInterruptionFilter != android.app.NotificationManager.INTERRUPTION_FILTER_ALL
        }.getOrDefault(false)
    }
}
