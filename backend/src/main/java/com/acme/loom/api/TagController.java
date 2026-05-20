package com.acme.loom.api;

import com.acme.loom.domain.Environment;
import com.acme.loom.repo.EdgeRepository;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/tags")
public class TagController {

    private final EdgeRepository edgeRepo;

    public TagController(EdgeRepository edgeRepo) {
        this.edgeRepo = edgeRepo;
    }

    @GetMapping
    public List<String> list(@RequestParam Long projectId,
                             @RequestParam Environment env) {
        return edgeRepo.distinctTags(projectId, env);
    }
}
