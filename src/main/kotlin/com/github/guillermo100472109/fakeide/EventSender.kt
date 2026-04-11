package com.github.guillermo100472109.fakeide

import com.google.gson.Gson
import com.intellij.openapi.application.ApplicationManager
import com.intellij.openapi.diagnostic.Logger
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody

object EventSender {
    private val LOG = Logger.getInstance(EventSender::class.java)

    private val client = OkHttpClient()
    private val gson = Gson()
    private val JSON = "application/json; charset=utf-8".toMediaType()

    private const val BACKEND_URL = "http://localhost:3000/event"

    private var lastCodingEventTime = 0L
    private const val CODING_THROTTLE_MS = 2000

    var lastActivityTime = System.currentTimeMillis()
    var currentState = "Inactivo (Esperando...)"

    fun sendEvent(
        eventType: String,
        projectName: String? = null,
        metadata: Map<String, Any?> = emptyMap(),
    ) {
        val currentTime = System.currentTimeMillis()
        lastActivityTime = currentTime
        currentState = eventType

        if (eventType == "coding") {
            if (currentTime - lastCodingEventTime < CODING_THROTTLE_MS) {
                return
            }
            lastCodingEventTime = currentTime
        }

        val payload = mutableMapOf<String, Any>(
            "type" to eventType,
            "timestamp" to (currentTime / 1000),
        )
        projectName?.takeIf { it.isNotBlank() }?.let { payload["project"] = it }
        if (metadata.isNotEmpty()) {
            payload["metadata"] = metadata.filterValues { it != null }
        }
        val jsonString = gson.toJson(payload)

        ApplicationManager.getApplication().executeOnPooledThread {
            try {
                val body = jsonString.toRequestBody(JSON)
                val request = Request.Builder()
                    .url(BACKEND_URL)
                    .post(body)
                    .build()

                client.newCall(request).execute().use { response ->
                    if (!response.isSuccessful) {
                        LOG.warn("Streamer Plugin: Error al enviar evento HTTP ${response.code}")
                    } else {
                        LOG.info("Streamer Plugin: Evento '$eventType' enviado con éxito")
                    }
                }
            } catch (e: Exception) {
                LOG.warn("Streamer Plugin: Error de red al enviar evento '$eventType' -> ${e.message}")
            }
        }
    }
}
