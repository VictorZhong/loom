package com.acme.loom.api;

import com.acme.loom.domain.Environment;
import com.acme.loom.dto.SearchHitDto;
import com.acme.loom.service.SearchService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/search")
public class SearchController {

    private final SearchService searchService;

    public SearchController(SearchService searchService) {
        this.searchService = searchService;
    }

    @GetMapping
    public List<SearchHitDto> search(@RequestParam Long projectId,
                                     @RequestParam Environment env,
                                     @RequestParam String q) {
        return searchService.search(projectId, env, q);
    }
}
