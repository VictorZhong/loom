package com.acme.loom.api;

import com.acme.loom.domain.Environment;
import com.acme.loom.domain.NodeEntity;
import com.acme.loom.domain.PathEntity;
import com.acme.loom.dto.CreateRequests.CreateNode;
import com.acme.loom.dto.CreateRequests.UpdateNode;
import com.acme.loom.dto.NodeDetailDto;
import com.acme.loom.dto.NodeDto;
import com.acme.loom.dto.PathDto;
import com.acme.loom.repo.NodeRepository;
import com.acme.loom.repo.PathRepository;
import com.acme.loom.service.Mapper;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.List;

@RestController
@RequestMapping("/api/nodes")
public class NodeController {

    private final NodeRepository nodeRepo;
    private final PathRepository pathRepo;

    public NodeController(NodeRepository nodeRepo, PathRepository pathRepo) {
        this.nodeRepo = nodeRepo;
        this.pathRepo = pathRepo;
    }

    @GetMapping
    public List<NodeDto> list(@RequestParam Long projectId,
                              @RequestParam(required = false) String q,
                              @RequestParam(required = false) String type) {
        return nodeRepo.search(projectId, q, type).stream().map(Mapper::toDto).toList();
    }

    @GetMapping("/{id}")
    public NodeDetailDto detail(@PathVariable Long id) {
        NodeEntity n = nodeRepo.findById(id).orElseThrow();
        List<PathEntity> all = pathRepo.findByNodeId(id);
        List<PathDto> preprod = all.stream()
                .filter(p -> p.getEnvironment() == Environment.preprod)
                .map(Mapper::toDto).toList();
        List<PathDto> prod = all.stream()
                .filter(p -> p.getEnvironment() == Environment.prod)
                .map(Mapper::toDto).toList();
        return new NodeDetailDto(Mapper.toDto(n), new NodeDetailDto.Paths(preprod, prod));
    }

    @PostMapping
    public NodeDto create(@Valid @RequestBody CreateNode req) {
        NodeEntity n = new NodeEntity();
        n.setProjectId(req.projectId());
        n.setName(req.name());
        n.setType(req.type());
        if (req.color() != null) n.setColor(req.color());
        n.setOwner(req.owner());
        n.setSupportContact(req.supportContact());
        n.setGitRepo(req.gitRepo());
        n.setDescription(req.description());
        return Mapper.toDto(nodeRepo.save(n));
    }

    @PutMapping("/{id}")
    public NodeDto update(@PathVariable Long id, @RequestBody UpdateNode req) {
        NodeEntity n = nodeRepo.findById(id).orElseThrow();
        if (req.name() != null) n.setName(req.name());
        if (req.type() != null) n.setType(req.type());
        if (req.color() != null) n.setColor(req.color());
        if (req.owner() != null) n.setOwner(req.owner());
        if (req.supportContact() != null) n.setSupportContact(req.supportContact());
        if (req.gitRepo() != null) n.setGitRepo(req.gitRepo());
        if (req.description() != null) n.setDescription(req.description());
        n.setUpdatedAt(Instant.now());
        return Mapper.toDto(nodeRepo.save(n));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        nodeRepo.deleteById(id);
        return ResponseEntity.noContent().build();
    }
}
