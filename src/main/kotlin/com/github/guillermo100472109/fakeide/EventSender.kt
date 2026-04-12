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

    private var lastCodingEventTime = 0L
    private var lastErrorEventTime = 0L

    var lastActivityTime = System.currentTimeMillis()
    var currentState = "idle"
        private set

    fun sendEvent(
        eventType: String,
        projectName: String? = null,
        metadata: Map<String, Any?> = emptyMap(),
    ) {
        val settings = FakeIDESettings.getInstance()
        
        // Si la captura está deshabilitada, no hacer nada
        if (!settings.captureEnabled) {
            return
        }

        val currentTime = System.currentTimeMillis()
        lastActivityTime = currentTime
        currentState = eventType

        // Aplicar throttling según el tipo de evento
        when (eventType) {
            "coding" -> {
                if (currentTime - lastCodingEventTime < settings.codingThrottleMs) {
                    return
                }
                lastCodingEventTime = currentTime
            }
            "error" -> {
                if (currentTime - lastErrorEventTime < 500) {
                    return
                }
                lastErrorEventTime = currentTime
            }
            "idle" -> {
                // idle se maneja manualmente en PluginStartupActivity
            }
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
                val backendUrl = "${settings.backendUrl}/event"
                val body = jsonString.toRequestBody(JSON)
                val request = Request.Builder()
                    .url(backendUrl)
                    .post(body)
                    .build()

                client.newCall(request).execute().use { response ->
                    if (!response.isSuccessful) {
                        LOG.warn("FakeIDE Plugin: Error HTTP ${response.code} al enviar evento '$eventType' a $backendUrl")
                    } else {
                        LOG.info("FakeIDE Plugin: Evento '$eventType' enviado exitosamente")
                    }
                }
            } catch (e: Exception) {
                LOG.warn("FakeIDE Plugin: Error de red al enviar evento '$eventType': ${e.message}")
            }
        }
    }
}


