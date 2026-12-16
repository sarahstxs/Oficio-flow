package com.oficioflow.api.order;

// Constant names match the labels of the PostgreSQL enum.
public enum OrderStatus {
    draft,
    awaiting_response,
    awaiting_deposit,
    confirmed,
    in_production,
    ready_for_delivery,
    completed,
    declined,
    cancelled
}
