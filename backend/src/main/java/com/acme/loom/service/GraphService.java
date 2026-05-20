package com.acme.loom.service;

import com.acme.loom.domain.EdgeEntity;
import com.acme.loom.domain.Environment;
import com.acme.loom.domain.NodeEntity;
import com.acme.loom.domain.NodeType;
import com.acme.loom.domain.PathEntity;
import com.acme.loom.dto.EdgeDto;
import com.acme.loom.dto.GraphDto;
import com.acme.loom.dto.NodeDto;
import com.acme.loom.dto.PathDto;
import com.acme.loom.repo.EdgeRepository;
import com.acme.loom.repo.NodeRepository;
import com.acme.loom.repo.PathRepository;
import org.springframework.stereotype.Service;

import java.util.*;

@Service
public class GraphService {

    private static final int MAX_DEPTH = 5;

    private final NodeRepository nodeRepo;
    private final PathRepository pathRepo;
    private final EdgeRepository edgeRepo;

    public GraphService(NodeRepository nodeRepo, PathRepository pathRepo, EdgeRepository edgeRepo) {
        this.nodeRepo = nodeRepo;
        this.pathRepo = pathRepo;
        this.edgeRepo = edgeRepo;
    }

    public GraphDto getGraph(Environment env, Long centerPathId, int depth) {
        int safeDepth = Math.min(Math.max(depth, 1), MAX_DEPTH);

        PathEntity start = pathRepo.findById(centerPathId)
                .orElseThrow(() -> new IllegalArgumentException("path not found: " + centerPathId));
        if (start.getEnvironment() != env) {
            throw new IllegalArgumentException("path " + centerPathId + " is not in environment " + env);
        }

        Set<Long> visitedPaths = new LinkedHashSet<>();
        Set<Long> collectedEdges = new LinkedHashSet<>();
        visitedPaths.add(start.getId());

        bfs(env, start, safeDepth, true, visitedPaths, collectedEdges);
        bfs(env, start, safeDepth, false, visitedPaths, collectedEdges);

        List<PathEntity> paths = pathRepo.findAllById(visitedPaths);
        Set<Long> nodeIds = new LinkedHashSet<>();
        for (PathEntity p : paths) nodeIds.add(p.getNodeId());
        List<NodeEntity> nodes = nodeRepo.findAllById(nodeIds);
        List<EdgeEntity> edges = edgeRepo.findAllById(collectedEdges);

        List<NodeDto> nodeDtos = nodes.stream().map(Mapper::toDto).toList();
        List<PathDto> pathDtos = paths.stream().map(Mapper::toDto).toList();
        List<EdgeDto> edgeDtos = edges.stream().map(Mapper::toDto).toList();

        return new GraphDto(
                nodeDtos, pathDtos, edgeDtos,
                new GraphDto.Center(start.getId(), start.getNodeId()));
    }

    public GraphDto getTagGraph(Long projectId, Environment env, String tag) {
        List<EdgeEntity> edges = edgeRepo.findByTag(projectId, env, tag);
        Set<Long> pathIds = new LinkedHashSet<>();
        for (EdgeEntity e : edges) {
            pathIds.add(e.getFromPathId());
            pathIds.add(e.getToPathId());
        }
        List<PathEntity> paths = pathRepo.findAllById(pathIds);
        Set<Long> nodeIds = new LinkedHashSet<>();
        for (PathEntity p : paths) nodeIds.add(p.getNodeId());
        List<NodeEntity> nodes = nodeRepo.findAllById(nodeIds);

        return new GraphDto(
                nodes.stream().map(Mapper::toDto).toList(),
                paths.stream().map(Mapper::toDto).toList(),
                edges.stream().map(Mapper::toDto).toList(),
                null);
    }

    /**
     * BFS in one direction. Gateway nodes do NOT consume depth — they transparently pass through.
     */
    private void bfs(Environment env, PathEntity start, int maxDepth, boolean downstream,
                     Set<Long> visitedPaths, Set<Long> collectedEdges) {
        Map<Long, NodeEntity> nodeCache = new HashMap<>();
        Deque<long[]> q = new ArrayDeque<>();
        q.add(new long[]{start.getId(), maxDepth});

        while (!q.isEmpty()) {
            long[] item = q.poll();
            long pathId = item[0];
            long remaining = item[1];
            if (remaining <= 0) continue;

            List<EdgeEntity> out = downstream
                    ? edgeRepo.findByEnvironmentAndFromPathId(env, pathId)
                    : edgeRepo.findByEnvironmentAndToPathId(env, pathId);

            for (EdgeEntity e : out) {
                collectedEdges.add(e.getId());
                long nextPathId = downstream ? e.getToPathId() : e.getFromPathId();
                if (!visitedPaths.add(nextPathId)) continue;

                PathEntity nextPath = pathRepo.findById(nextPathId).orElse(null);
                if (nextPath == null) continue;

                NodeEntity nextNode = nodeCache.computeIfAbsent(
                        nextPath.getNodeId(),
                        id -> nodeRepo.findById(id).orElse(null));
                boolean passthrough = nextNode != null && NodeType.isPassthrough(nextNode.getType());
                long nextRemaining = passthrough ? remaining : remaining - 1;
                q.add(new long[]{nextPathId, nextRemaining});
            }
        }
    }
}
