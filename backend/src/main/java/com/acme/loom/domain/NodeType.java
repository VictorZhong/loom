package com.acme.loom.domain;

public final class NodeType {
    public static final String API = "api";
    public static final String GATEWAY = "gateway";

    private NodeType() {}

    public static boolean isPassthrough(String type) {
        return GATEWAY.equals(type);
    }
}
