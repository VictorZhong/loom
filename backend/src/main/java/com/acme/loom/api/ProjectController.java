package com.acme.loom.api;

import com.acme.loom.domain.ProjectEntity;
import com.acme.loom.dto.CreateRequests.CreateProject;
import com.acme.loom.dto.CreateRequests.UpdateProject;
import com.acme.loom.dto.ProjectDto;
import com.acme.loom.repo.ProjectRepository;
import com.acme.loom.service.Mapper;
import jakarta.validation.Valid;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.List;

@RestController
@RequestMapping("/api/projects")
public class ProjectController {

    private final ProjectRepository repo;

    public ProjectController(ProjectRepository repo) {
        this.repo = repo;
    }

    @GetMapping
    public List<ProjectDto> list() {
        return repo.findAll(Sort.by("name")).stream().map(Mapper::toDto).toList();
    }

    @GetMapping("/{id}")
    public ProjectDto get(@PathVariable Long id) {
        return Mapper.toDto(repo.findById(id).orElseThrow());
    }

    @PostMapping
    public ProjectDto create(@Valid @RequestBody CreateProject req) {
        ProjectEntity p = new ProjectEntity();
        p.setName(req.name());
        p.setDescription(req.description());
        return Mapper.toDto(repo.save(p));
    }

    @PutMapping("/{id}")
    public ProjectDto update(@PathVariable Long id, @RequestBody UpdateProject req) {
        ProjectEntity p = repo.findById(id).orElseThrow();
        if (req.name() != null) p.setName(req.name());
        if (req.description() != null) p.setDescription(req.description());
        p.setUpdatedAt(Instant.now());
        return Mapper.toDto(repo.save(p));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        repo.deleteById(id);
        return ResponseEntity.noContent().build();
    }
}
