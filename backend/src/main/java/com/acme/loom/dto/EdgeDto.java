package com.acme.loom.dto;

import com.acme.loom.domain.Environment;

import java.time.Instant;
import java.util.List;

public record EdgeDto(
        Long id,
        Environment environment,
        Long fromPathId,
        Long toPathId,
        String configFile,
        List<String> tags,
        String notes,
        Instant createdAt,
        String createdBy,
        Instant updatedAt,
        String updatedBy
) {}
