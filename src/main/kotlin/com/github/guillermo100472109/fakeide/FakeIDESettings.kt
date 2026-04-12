package com.github.guillermo100472109.fakeide

import com.intellij.openapi.application.ApplicationManager
import com.intellij.openapi.components.PersistentStateComponent
import com.intellij.openapi.components.State
import com.intellij.openapi.components.Storage
import com.intellij.util.xmlb.XmlSerializerUtil

@State(
    name = "FakeIDESettings",
    storages = [Storage("fakeide.xml")],
)
class FakeIDESettings : PersistentStateComponent<FakeIDESettings.State> {

    data class State(
        var backendUrl: String = "http://localhost:3000",
        var captureEnabled: Boolean = true,
        var codingThrottleMs: Long = 900L,
        var idleThresholdSeconds: Int = 30,
    )

    private var state = State()

    override fun getState(): State = state

    fun getRawState(): State = state

    override fun loadState(state: State) {
        XmlSerializerUtil.copyBean(state, this.state)
        // Normalize a bit to avoid "http://x//event"
        this.state.backendUrl = this.state.backendUrl.trim().trimEnd('/')
    }

    val backendUrl: String
        get() = (state.backendUrl.ifBlank { "http://localhost:3000" }).trim().trimEnd('/')

    /**
     * Runtime override: `-Dfakeide.capture.enabled=false` forces capture off even if settings say on.
     * This matches the behavior hinted by StreamerToolWindowFactory.
     */
    val captureEnabled: Boolean
        get() {
            val override = System.getProperty("fakeide.capture.enabled")?.trim()?.lowercase()
            val overridden = when (override) {
                "true" -> true
                "false" -> false
                else -> null
            }
            return overridden ?: state.captureEnabled
        }

    val codingThrottleMs: Long
        get() = state.codingThrottleMs.coerceAtLeast(0L)

    val idleThresholdSeconds: Int
        get() = state.idleThresholdSeconds.coerceAtLeast(1)

    companion object {
        fun getInstance(): FakeIDESettings =
            ApplicationManager.getApplication().getService(FakeIDESettings::class.java)
    }
}
