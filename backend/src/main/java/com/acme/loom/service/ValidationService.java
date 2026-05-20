package com.acme.loom.service;

import com.acme.loom.domain.Environment;
import com.acme.loom.domain.PathEntity;
import com.acme.loom.repo.PathRepository;
import org.springframework.stereotype.Service;

@Service
public class ValidationService {

    private final PathRepository pathRepo;

    public ValidationService(PathRepository pathRepo) {
        this.pathRepo = pathRepo;
    }

    public void validateEdgeEnvConsistency(Environment env, Long fromPathId, Long toPathId) {
        PathEntity from = pathRepo.findById(fromPathId)
                .orElseThrow(() -> new IllegalArgumentException("from_path not found: " + fromPathId));
        PathEntity to = pathRepo.findById(toPathId)
                .orElseThrow(() -> new IllegalArgumentException("to_path not found: " + toPathId));
        if (from.getEnvironment() != env || to.getEnvironment() != env) {
            throw new IllegalArgumentException(
                    "edge environment " + env + " must match from(" + from.getEnvironment()
                            + ") and to(" + to.getEnvironment() + ") path environments");
        }
        if (fromPathId.equals(toPathId)) {
            throw new IllegalArgumentException("edge cannot loop on the same path");
        }
    }
}
