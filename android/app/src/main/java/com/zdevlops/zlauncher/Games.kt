package com.zdevlops.zlauncher

import android.content.Context
import android.content.pm.ApplicationInfo
import android.content.pm.PackageManager
import android.os.Build
import org.json.JSONArray
import org.json.JSONObject

data class GameMeta(
    val name: String,
    val kind: String,
    val letter: String,
    val color: String,
)

object Catalog {
    val known: Map<String, GameMeta> = mapOf(
        "com.roblox.client" to GameMeta("Roblox", "roblox", "RB", "#E5322D"),
        "com.roblox.client.beta" to GameMeta("Roblox Beta", "roblox", "RB", "#E5322D"),
        "com.dts.freefireth" to GameMeta("Free Fire", "ff", "FF", "#FF6A00"),
        "com.dts.freefiremax" to GameMeta("Free Fire MAX", "ff", "MX", "#FFB000"),
        "com.mobile.legends" to GameMeta("Mobile Legends", "generic", "ML", "#3E7BFA"),
        "com.mobilelegends.mi" to GameMeta("Mobile Legends", "generic", "ML", "#3E7BFA"),
        "com.tencent.ig" to GameMeta("PUBG Mobile", "generic", "PM", "#F0A020"),
        "com.rekoo.pubgm" to GameMeta("PUBG Mobile", "generic", "PM", "#F0A020"),
        "com.pubg.krmobile" to GameMeta("PUBG Mobile KR", "generic", "PM", "#F0A020"),
        "com.vng.pubgmobile" to GameMeta("PUBG Mobile VN", "generic", "PM", "#F0A020"),
        "com.tencent.tmgp.pubgmhd" to GameMeta("Peacekeeper Elite", "generic", "PE", "#F0A020"),
        "com.activision.callofduty.shooter" to GameMeta("Call of Duty: Mobile", "generic", "CD", "#8FA1B3"),
        "com.garena.game.codm" to GameMeta("Call of Duty: Mobile", "generic", "CD", "#8FA1B3"),
        "com.miHoYo.GenshinImpact" to GameMeta("Genshin Impact", "generic", "GI", "#6FA8DC"),
        "com.HoYoverse.hkrpgoversea" to GameMeta("Honkai: Star Rail", "generic", "HS", "#9B8B6E"),
        "com.HoYoverse.Nap" to GameMeta("Zenless Zone Zero", "generic", "ZZ", "#FFB000"),
        "com.mojang.minecraftpe" to GameMeta("Minecraft", "generic", "MC", "#5FA84A"),
        "com.epicgames.fortnite" to GameMeta("Fortnite", "generic", "FN", "#7B6BFF"),
        "com.riotgames.league.wildrift" to GameMeta("Wild Rift", "generic", "WR", "#3E7BFA"),
        "com.riotgames.league.wildrifttw" to GameMeta("Wild Rift TW", "generic", "WR", "#3E7BFA"),
        "com.supercell.clashofclans" to GameMeta("Clash of Clans", "generic", "CC", "#E5A33D"),
        "com.supercell.clashroyale" to GameMeta("Clash Royale", "generic", "CR", "#4C8DFF"),
        "com.supercell.brawlstars" to GameMeta("Brawl Stars", "generic", "BS", "#F5C43D"),
        "com.innersloth.spacemafia" to GameMeta("Among Us", "generic", "AU", "#E5322D"),
        "com.ea.gp.fifamobile" to GameMeta("FC Mobile", "generic", "FC", "#3FD07A"),
        "com.konami.pesam" to GameMeta("eFootball", "generic", "EF", "#2E6BFF"),
        "com.garena.game.kgid" to GameMeta("Free Fire Garena", "ff", "FF", "#FF6A00"),
        "com.axlebolt.standoff2" to GameMeta("Standoff 2", "generic", "S2", "#B3121F"),
        "com.gameloft.android.ANMP.GloftA9HM" to GameMeta("Asphalt 9", "generic", "A9", "#FF6A00"),
        "com.tencent.tmgp.sgame" to GameMeta("Honor of Kings", "generic", "HK", "#E5A33D"),
        "com.netmarble.sololv" to GameMeta("Solo Leveling", "generic", "SL", "#7B6BFF"),
        "com.papegames.nn4" to GameMeta("Love and Deepspace", "generic", "LD", "#FF6474"),
        "com.nexon.bluearchive" to GameMeta("Blue Archive", "generic", "BA", "#6FA8DC"),
        "com.YoStarEN.Arknights" to GameMeta("Arknights", "generic", "AK", "#9B8B6E"),
        "com.gryphline.endfield" to GameMeta("Arknights: Endfield", "generic", "AE", "#9B8B6E"),
        "com.miHoYo.bh3oversea" to GameMeta("Honkai Impact 3rd", "generic", "HI", "#6FA8DC"),
        "com.dreamgames.royalmatch" to GameMeta("Royal Match", "generic", "RM", "#3FD07A"),
        "com.king.candycrushsaga" to GameMeta("Candy Crush Saga", "generic", "CS", "#FF6474"),
        "com.playrix.homescapes" to GameMeta("Homescapes", "generic", "HS", "#3FD07A"),
        "com.outfit7.talkingtomgoldrun" to GameMeta("Talking Tom Gold Run", "generic", "TT", "#FFB000"),
        "com.mojang.minecraftedu" to GameMeta("Minecraft Education", "generic", "ME", "#5FA84A"),
        "com.roblox.client.androidtv" to GameMeta("Roblox TV", "roblox", "RB", "#E5322D"),
    )

    private val palette = listOf(
        "#3E7BFA", "#6FA8DC", "#7B6BFF", "#3FD07A", "#FFB000",
        "#E5A33D", "#FF6A00", "#E5322D", "#9B8B6E", "#B3121F",
    )

    fun fallback(pkg: String, label: String): GameMeta {
        val clean = label.trim().ifEmpty { pkg }
        val letter = clean.split(" ").filter { it.isNotBlank() }.take(2)
            .map { it.first().uppercaseChar() }.joinToString("").ifEmpty { "??" }
        val color = palette[(pkg.hashCode() and 0x7fffffff) % palette.size]
        return GameMeta(clean, "generic", letter, color)
    }
}

object GameStore {
    private const val PREFS = "zlauncher"
    private const val KEY = "added"

    private fun prefs(ctx: Context) = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE)

    fun added(ctx: Context): MutableSet<String> =
        (prefs(ctx).getStringSet(KEY, emptySet()) ?: emptySet()).toMutableSet()

    fun save(ctx: Context, ids: Set<String>) {
        prefs(ctx).edit().putStringSet(KEY, ids).apply()
    }

    fun add(ctx: Context, id: String) {
        val s = added(ctx); s.add(id); save(ctx, s)
    }

    fun remove(ctx: Context, id: String) {
        val s = added(ctx); s.remove(id); save(ctx, s)
    }
}

object GameScanner {
    private data class Entry(val pkg: String, val meta: GameMeta, val label: String, val added: Boolean)

    fun list(ctx: Context): JSONArray {
        val pm = ctx.packageManager
        val found = LinkedHashMap<String, Entry>()
        val added = GameStore.added(ctx)

        val intent = android.content.Intent(android.content.Intent.ACTION_MAIN, null)
            .addCategory(android.content.Intent.CATEGORY_LAUNCHER)
        val resolved = if (Build.VERSION.SDK_INT >= 33) {
            pm.queryIntentActivities(intent, PackageManager.ResolveInfoFlags.of(0L))
        } else {
            @Suppress("DEPRECATION")
            pm.queryIntentActivities(intent, 0)
        }

        for (ri in resolved) {
            val ai = ri.activityInfo?.applicationInfo ?: continue
            val pkg = ai.packageName
            if (pkg == ctx.packageName) continue
            val meta = Catalog.known[pkg]
            val isGame = Build.VERSION.SDK_INT >= 26 && ai.category == ApplicationInfo.CATEGORY_GAME
            if (meta == null && !isGame) continue
            val label = runCatching { ai.loadLabel(pm).toString() }.getOrDefault(pkg)
            val m = meta ?: Catalog.fallback(pkg, label)
            found[pkg] = Entry(pkg, m, label, added.contains(pkg))
        }

        for ((pkg, meta) in Catalog.known) {
            if (found.containsKey(pkg)) continue
            val info = runCatching { pm.getApplicationInfo(pkg, 0) }.getOrNull() ?: continue
            val label = runCatching { pm.getApplicationLabel(info).toString() }.getOrDefault(meta.name)
            found[pkg] = Entry(pkg, meta, label, added.contains(pkg))
        }

        val knownOrder = Catalog.known.keys.withIndex().associate { (i, k) -> k to i }
        val rows = found.values.sortedWith(
            compareByDescending<Entry> { it.added }
                .thenBy { knownOrder[it.pkg] ?: Int.MAX_VALUE }
                .thenBy { it.label.lowercase() },
        )

        val arr = JSONArray()
        for (e in rows) {
            arr.put(
                JSONObject()
                    .put("id", e.pkg)
                    .put("name", e.meta.name)
                    .put("platform", "Android")
                    .put("kind", e.meta.kind)
                    .put("letter", e.meta.letter)
                    .put("color", e.meta.color)
                    .put("path", e.pkg)
                    .put("installed", true)
                    .put("added", e.added)
                    .put("emulator", JSONObject.NULL),
            )
        }
        return arr
    }

    fun labelOf(ctx: Context, pkg: String): String {
        val pm = ctx.packageManager
        return runCatching {
            pm.getApplicationLabel(pm.getApplicationInfo(pkg, 0)).toString()
        }.getOrElse { Catalog.known[pkg]?.name ?: pkg }
    }
}
