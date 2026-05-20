package com.acme.loom.dto;

import com.acme.loom.domain.Environment;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.util.List;

public final class CreateRequests {

    public record CreateProject(
            @NotBlank String name,
            String description
    ) {}

    public record UpdateProject(
            String name,
            String description
    ) {}

    public record CreateNode(
            @NotNull Long projectId,
            @NotBlank String name,
            @NotBlank String type,
            String color,
            String owner,
            String supportContact,
            String gitRepo,
            String description
    ) {}

    public record UpdateNode(
            String name,
            String type,
            String color,
            String owner,
            String supportContact,
            String gitRepo,
            String description
    ) {}

    public record CreatePath(
            @NotNull Long nodeId,
            @NotNull Environment environment,
            @NotBlank String path,
            String method,
            String description
    ) {}

    public record UpdatePath(
            Long nodeId,
            Environment environment,
            String path,
            String method,
            String description
    ) {}

    public record CreateEdge(
            @NotNull Environment environment,
            @NotNull Long fromPathId,
            @NotNull Long toPathId,
            String configFile,
            List<String> tags,
            String notes
    ) {}

    public record UpdateEdge(
            String configFile,
            List<String> tags,
            String notes
    ) {}

    private CreateRequests() {}
}
