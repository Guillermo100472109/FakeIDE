package com.github.guillermo100472109.fakeide

data class StreamState(
    val score: Int = 0,
    val viewers: Int = 0,
    val streak: Int = 0,
    val totalEvents: Int = 0,
    val lastEventAt: Long? = null,
    val lastEventType: String? = null,
    val enabled: Boolean = true,
    val eventHistory: List<StreamEvent> = emptyList(),
)

data class StreamEvent(
    val type: String = "unknown",
    val timestamp: Long = 0,
    val delta: Int = 0,
    val project: String? = null,
)

