package com.kalyan.trackbuddy.tasks.dto;

import java.time.Instant;
import java.time.LocalDate;

import com.kalyan.trackbuddy.tasks.Priority;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record TaskRequest(
        @NotBlank @Size(max = 500) String title,
        @Size(max = 10000) String notes,
        Long listId,
        LocalDate dueDate,
        Instant startAt,
        @Min(1) @Max(1440) Integer durationMin,
        Priority priority) {
}
