package com.kalyan.trackbuddy.tasks.dto;

import java.time.LocalDate;
import java.util.List;

public record TodayDto(LocalDate date, List<TaskDto> overdue, List<TaskDto> timed, List<TaskDto> untimed,
        int doneToday, int totalToday) {
}
