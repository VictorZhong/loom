package com.acme.loom.dto;

import java.util.List;

public record GraphDto(
        List<NodeDto> nodes,
        List<PathDto> paths,
        List<EdgeDto> edges,
        Center center
) {
    public record Center(Long pathId, Long nodeId) {}
}
