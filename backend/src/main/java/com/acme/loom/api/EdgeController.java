package com.acme.loom.api;

import com.acme.loom.domain.EdgeEntity;
import com.acme.loom.domain.Environment;
import com.acme.loom.dto.CreateRequests.CreateEdge;
import com.acme.loom.dto.CreateRequests.UpdateEdge;
import com.acme.loom.dto.EdgeDto;
import com.acme.loom.repo.EdgeRepository;
import com.acme.loom.service.Mapper;
import com.acme.loom.service.ValidationService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.List;

@RestController
@RequestMapping("/api/edges")
public class EdgeController {

    private final EdgeRepository edgeRepo;
    private final ValidationService validation;

    public EdgeController(EdgeRepository edgeRepo, ValidationService validation) {
        this.edgeRepo = edgeRepo;
        this.validation = validation;
    }

    @GetMapping
    public List<EdgeDto> list(@RequestParam Environment env,
                              @RequestParam(required = false) Long fromPathId,
                              @RequestParam(required = false) Long toPathId,
                              @RequestParam(required = false) String tag) {
        return edgeRepo.search(env, fromPathId, toPathId, tag).stream().map(Mapper::toDto).toList();
    }

    @PostMapping
    public EdgeDto create(@Valid @RequestBody CreateEdge req) {
        validation.validateEdgeEnvConsistency(req.environment(), req.fromPathId(), req.toPathId());
        EdgeEntity e = new EdgeEntity();
        e.setEnvironment(req.environment());
        e.setFromPathId(req.fromPathId());
        e.setToPathId(req.toPathId());
        e.setConfigFile(req.configFile());
        e.setTags(req.tags());
        e.setNotes(req.notes());
        return Mapper.toDto(edgeRepo.save(e));
    }

    @PutMapping("/{id}")
    public EdgeDto update(@PathVariable Long id, @RequestBody UpdateEdge req) {
        EdgeEntity e = edgeRepo.findById(id).orElseThrow();
        if (req.configFile() != null) e.setConfigFile(req.configFile());
        if (req.tags() != null) e.setTags(req.tags());
        if (req.notes() != null) e.setNotes(req.notes());
        e.setUpdatedAt(Instant.now());
        return Mapper.toDto(edgeRepo.save(e));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        edgeRepo.deleteById(id);
        return ResponseEntity.noContent().build();
    }
}
