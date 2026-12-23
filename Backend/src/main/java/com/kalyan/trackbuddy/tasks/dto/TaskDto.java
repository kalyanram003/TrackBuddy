package com.kalyan.trackbuddy.tasks.dto;

import java.time.Instant;
import java.time.LocalDate;

import com.kalyan.trackbuddy.tasks.Priority;
import com.kalyan.trackbuddy.tasks.Task;
import com.kalyan.trackbuddy.tasks.TaskSource;

public record TaskDto(Long id, String title, String notes, Long listId, LocalDate dueDate, Instant startAt,
        Integer durationMin, Priority priority, Instant completedAt, TaskSource source, Instant createdAt) {

    public static TaskDto of(Task t) {
        return new TaskDto(t.getId(), t.getTitle(), t.getNotes(), t.getListId(), t.getDueDate(), t.getStartAt(),
                t.getDurationMin(), t.getPriority(), t.getCompletedAt(), t.getSource(), t.getCreatedAt());
    }
}
