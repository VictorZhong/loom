package com.acme.loom.domain;

public enum Environment {
    preprod,
    prod;

    public static Environment fromString(String v) {
        if (v == null) throw new IllegalArgumentException("environment is required");
        return Environment.valueOf(v.toLowerCase());
    }
}
