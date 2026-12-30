package com.heerkirov.hedge.server.dto.form

data class FileMaintenanceForm(
    val fileIds: List<Int>? = null,
    val block: String? = null,
    val targetExtension: String? = null
)
