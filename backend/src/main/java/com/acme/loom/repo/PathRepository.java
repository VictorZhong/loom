package com.acme.loom.repo;

import com.acme.loom.domain.Environment;
import com.acme.loom.domain.PathEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface PathRepository extends JpaRepository<PathEntity, Long> {

    List<PathEntity> findByNodeIdAndEnvironment(Long nodeId, Environment environment);

    List<PathEntity> findByNodeId(Long nodeId);

    @Query(value = """
        SELECT p.* FROM loom_path p
        JOIN loom_node n ON n.id = p.node_id
        WHERE n.project_id = :projectId
          AND p.environment = :#{#environment.name()}
          AND (:nodeId IS NULL OR p.node_id = :nodeId)
          AND (:q IS NULL OR p.path ILIKE '%' || :q || '%')
        ORDER BY p.node_id, p.path
        """, nativeQuery = true)
    List<PathEntity> search(@Param("projectId") Long projectId,
                            @Param("environment") Environment environment,
                            @Param("nodeId") Long nodeId,
                            @Param("q") String q);
}
