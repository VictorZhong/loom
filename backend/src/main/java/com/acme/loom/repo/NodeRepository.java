package com.acme.loom.repo;

import com.acme.loom.domain.NodeEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface NodeRepository extends JpaRepository<NodeEntity, Long> {

    Optional<NodeEntity> findByProjectIdAndName(Long projectId, String name);

    List<NodeEntity> findByProjectId(Long projectId);

    @Query(value = """
        SELECT * FROM loom_node
        WHERE project_id = :projectId
          AND (:type IS NULL OR type = :type)
          AND (:q IS NULL OR name ILIKE '%' || :q || '%')
        ORDER BY name
        """, nativeQuery = true)
    List<NodeEntity> search(@Param("projectId") Long projectId,
                            @Param("q") String q,
                            @Param("type") String type);
}
