package com.github.guillermo100472109.fakeide

import com.google.gson.Gson
import okhttp3.OkHttpClient
import okhttp3.Request

object BackendStateClient {
    private val client = OkHttpClient()
    private val gson = Gson()

    fun fetchState(): StreamState {
        val base = FakeIDESettings.getInstance().backendUrl
        val url = "$base/state"
        val request = Request.Builder().url(url).get().build()

        client.newCall(request).execute().use { response ->
            if (!response.isSuccessful) {
                throw IllegalStateException("HTTP ${response.code} al leer $url")
            }
            val body = response.body?.string().orEmpty()
            val envelope = gson.fromJson(body, StateEnvelope::class.java)
            return envelope?.state ?: StreamState()
        }
    }
}

private data class StateEnvelope(
    val ok: Boolean? = null,
    val state: StreamState? = null,
)

