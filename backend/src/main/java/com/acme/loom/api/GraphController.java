package com.acme.loom.api;

import com.acme.loom.domain.Environment;
import com.acme.loom.dto.GraphDto;
import com.acme.loom.service.GraphService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/graph")
public class GraphController {

    private final GraphService graphService;

    public GraphController(GraphService graphService) {
        this.graphService = graphService;
    }

    @GetMapping
    public GraphDto graph(@RequestParam Environment env,
                          @RequestParam Long centerPathId,
                          @RequestParam(defaultValue = "2") int depth) {
        return graphService.getGraph(env, centerPathId, depth);
    }

    @GetMapping("/tag")
    public GraphDto byTag(@RequestParam Long projectId,
                          @RequestParam Environment env,
                          @RequestParam String name) {
        return graphService.getTagGraph(projectId, env, name);
    }
}
