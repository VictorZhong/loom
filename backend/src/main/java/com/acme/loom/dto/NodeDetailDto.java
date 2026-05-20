package com.acme.loom.dto;

import java.util.List;

public record NodeDetailDto(
        NodeDto node,
        Paths paths
) {
    public record Paths(List<PathDto> preprod, List<PathDto> prod) {}
}
