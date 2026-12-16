package com.oficioflow.api.order;

// Constant names match the labels of the PostgreSQL enum.
public enum PaymentMethod {
    pix,
    cash,
    bank_transfer,
    debit_card,
    credit_card,
    other
}
