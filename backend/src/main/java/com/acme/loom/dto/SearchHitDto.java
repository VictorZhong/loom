package com.acme.loom.dto;

public record SearchHitDto(
        String type,
        NodeRef node,
        PathRef path
) {
    public record NodeRef(Long id, String name, String type, String color) {}
    public record PathRef(Long id, String path, String method) {}
}
