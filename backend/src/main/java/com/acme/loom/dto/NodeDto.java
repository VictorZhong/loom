package com.acme.loom.dto;

import java.time.Instant;

public record NodeDto(
        Long id,
        Long projectId,
        String name,
        String type,
        String color,
        String owner,
        String supportContact,
        String gitRepo,
        String description,
        Instant createdAt,
        String createdBy,
        Instant updatedAt,
        String updatedBy
) {}
