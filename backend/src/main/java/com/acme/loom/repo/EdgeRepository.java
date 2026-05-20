package com.acme.loom.repo;

import com.acme.loom.domain.EdgeEntity;
import com.acme.loom.domain.Environment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface EdgeRepository extends JpaRepository<EdgeEntity, Long> {

    List<EdgeEntity> findByEnvironmentAndFromPathId(Environment environment, Long fromPathId);

    List<EdgeEntity> findByEnvironmentAndToPathId(Environment environment, Long toPathId);

    List<EdgeEntity> findByEnvironmentAndFromPathIdIn(Environment environment, List<Long> fromPathIds);

    List<EdgeEntity> findByEnvironmentAndToPathIdIn(Environment environment, List<Long> toPathIds);

    @Query(value = """
        SELECT * FROM loom_edge
        WHERE environment = :#{#environment.name()}
          AND (:fromPathId IS NULL OR from_path_id = :fromPathId)
          AND (:toPathId IS NULL OR to_path_id = :toPathId)
          AND (:tag IS NULL OR tags @> jsonb_build_array(CAST(:tag AS text)))
        """, nativeQuery = true)
    List<EdgeEntity> search(@Param("environment") Environment environment,
                            @Param("fromPathId") Long fromPathId,
                            @Param("toPathId") Long toPathId,
                            @Param("tag") String tag);

    @Query(value = """
        SELECT DISTINCT jsonb_array_elements_text(e.tags) AS tag
        FROM loom_edge e
        JOIN loom_path p ON p.id = e.from_path_id
        JOIN loom_node n ON n.id = p.node_id
        WHERE n.project_id = :projectId
          AND e.environment = :#{#environment.name()}
        ORDER BY tag
        """, nativeQuery = true)
    List<String> distinctTags(@Param("projectId") Long projectId,
                              @Param("environment") Environment environment);

    @Query(value = """
        SELECT e.* FROM loom_edge e
        JOIN loom_path p ON p.id = e.from_path_id
        JOIN loom_node n ON n.id = p.node_id
        WHERE n.project_id = :projectId
          AND e.environment = :#{#environment.name()}
          AND e.tags @> jsonb_build_array(CAST(:tag AS text))
        """, nativeQuery = true)
    List<EdgeEntity> findByTag(@Param("projectId") Long projectId,
                               @Param("environment") Environment environment,
                               @Param("tag") String tag);
}
