package com.acme.loom.dto;

import com.acme.loom.domain.Environment;

import java.time.Instant;

public record PathDto(
        Long id,
        Long nodeId,
        Environment environment,
        String path,
        String method,
        String description,
        Instant createdAt,
        String createdBy,
        Instant updatedAt,
        String updatedBy
) {}
