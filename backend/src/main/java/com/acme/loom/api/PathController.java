package com.acme.loom.api;

import com.acme.loom.domain.Environment;
import com.acme.loom.domain.PathEntity;
import com.acme.loom.dto.CreateRequests.CreatePath;
import com.acme.loom.dto.CreateRequests.UpdatePath;
import com.acme.loom.dto.PathDto;
import com.acme.loom.repo.PathRepository;
import com.acme.loom.service.Mapper;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.List;

@RestController
@RequestMapping("/api/paths")
public class PathController {

    private final PathRepository pathRepo;

    public PathController(PathRepository pathRepo) {
        this.pathRepo = pathRepo;
    }

    @GetMapping
    public List<PathDto> list(@RequestParam Long projectId,
                              @RequestParam Environment env,
                              @RequestParam(required = false) Long nodeId,
                              @RequestParam(required = false) String q) {
        return pathRepo.search(projectId, env, nodeId, q).stream().map(Mapper::toDto).toList();
    }

    @PostMapping
    public PathDto create(@Valid @RequestBody CreatePath req) {
        PathEntity p = new PathEntity();
        p.setNodeId(req.nodeId());
        p.setEnvironment(req.environment());
        p.setPath(req.path());
        p.setMethod(req.method());
        p.setDescription(req.description());
        return Mapper.toDto(pathRepo.save(p));
    }

    @PutMapping("/{id}")
    public PathDto update(@PathVariable Long id, @RequestBody UpdatePath req) {
        PathEntity p = pathRepo.findById(id).orElseThrow();
        if (req.nodeId() != null) p.setNodeId(req.nodeId());
        if (req.environment() != null) p.setEnvironment(req.environment());
        if (req.path() != null) p.setPath(req.path());
        if (req.method() != null) p.setMethod(req.method());
        if (req.description() != null) p.setDescription(req.description());
        p.setUpdatedAt(Instant.now());
        return Mapper.toDto(pathRepo.save(p));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        pathRepo.deleteById(id);
        return ResponseEntity.noContent().build();
    }
}
