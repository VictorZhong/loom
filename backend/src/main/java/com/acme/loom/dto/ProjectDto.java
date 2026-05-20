package com.acme.loom.dto;

import java.time.Instant;

public record ProjectDto(
        Long id,
        String name,
        String description,
        Instant createdAt,
        String createdBy,
        Instant updatedAt,
        String updatedBy
) {}
