package com.oficioflow.api.reminder;

// Constant names match the labels of the PostgreSQL enum.
public enum ReminderStatus {
    scheduled,
    sent,
    failed,
    cancelled
}
