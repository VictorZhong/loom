package com.acme.loom.service;

import com.acme.loom.domain.Environment;
import com.acme.loom.dto.SearchHitDto;
import jakarta.persistence.EntityManager;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;

@Service
public class SearchService {

    private final EntityManager em;

    public SearchService(EntityManager em) {
        this.em = em;
    }

    @SuppressWarnings("unchecked")
    public List<SearchHitDto> search(Long projectId, Environment env, String q) {
        if (q == null || q.isBlank()) return List.of();
        String like = "%" + q + "%";

        // Node matches (scoped to project)
        List<Object[]> nodeRows = em.createNativeQuery("""
                SELECT n.id, n.name, n.type, n.color, similarity(n.name, :q) AS score
                FROM loom_node n
                WHERE n.project_id = :projectId
                  AND n.name ILIKE :like
                ORDER BY score DESC
                LIMIT 20
                """)
                .setParameter("q", q)
                .setParameter("projectId", projectId)
                .setParameter("like", like)
                .getResultList();

        // Path matches in env (scoped to project via node)
        List<Object[]> pathRows = em.createNativeQuery("""
                SELECT p.id, p.path, p.method, p.node_id,
                       n.name, n.type, n.color,
                       similarity(p.path, :q) AS score
                FROM loom_path p
                JOIN loom_node n ON n.id = p.node_id
                WHERE n.project_id = :projectId
                  AND p.environment = :env
                  AND p.path ILIKE :like
                ORDER BY score DESC
                LIMIT 20
                """)
                .setParameter("q", q)
                .setParameter("projectId", projectId)
                .setParameter("env", env.name())
                .setParameter("like", like)
                .getResultList();

        List<SearchHitDto> hits = new ArrayList<>();
        for (Object[] r : nodeRows) {
            hits.add(new SearchHitDto(
                    "node",
                    new SearchHitDto.NodeRef(
                            ((Number) r[0]).longValue(),
                            (String) r[1],
                            (String) r[2],
                            (String) r[3]),
                    null));
        }
        for (Object[] r : pathRows) {
            hits.add(new SearchHitDto(
                    "path",
                    new SearchHitDto.NodeRef(
                            ((Number) r[3]).longValue(),
                            (String) r[4],
                            (String) r[5],
                            (String) r[6]),
                    new SearchHitDto.PathRef(
                            ((Number) r[0]).longValue(),
                            (String) r[1],
                            (String) r[2])));
        }
        return hits;
    }
}
