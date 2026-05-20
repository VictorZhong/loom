package com.acme.loom.service;

import com.acme.loom.domain.EdgeEntity;
import com.acme.loom.domain.NodeEntity;
import com.acme.loom.domain.PathEntity;
import com.acme.loom.domain.ProjectEntity;
import com.acme.loom.dto.EdgeDto;
import com.acme.loom.dto.NodeDto;
import com.acme.loom.dto.PathDto;
import com.acme.loom.dto.ProjectDto;

public final class Mapper {
    private Mapper() {}

    public static ProjectDto toDto(ProjectEntity e) {
        return new ProjectDto(
                e.getId(), e.getName(), e.getDescription(),
                e.getCreatedAt(), e.getCreatedBy(), e.getUpdatedAt(), e.getUpdatedBy());
    }

    public static NodeDto toDto(NodeEntity e) {
        return new NodeDto(
                e.getId(), e.getProjectId(), e.getName(), e.getType(), e.getColor(),
                e.getOwner(), e.getSupportContact(), e.getGitRepo(), e.getDescription(),
                e.getCreatedAt(), e.getCreatedBy(), e.getUpdatedAt(), e.getUpdatedBy());
    }

    public static PathDto toDto(PathEntity e) {
        return new PathDto(
                e.getId(), e.getNodeId(), e.getEnvironment(),
                e.getPath(), e.getMethod(), e.getDescription(),
                e.getCreatedAt(), e.getCreatedBy(), e.getUpdatedAt(), e.getUpdatedBy());
    }

    public static EdgeDto toDto(EdgeEntity e) {
        return new EdgeDto(
                e.getId(), e.getEnvironment(), e.getFromPathId(), e.getToPathId(),
                e.getConfigFile(), e.getTags(), e.getNotes(),
                e.getCreatedAt(), e.getCreatedBy(), e.getUpdatedAt(), e.getUpdatedBy());
    }
}
