package com.kalyan.trackbuddy.tasks;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.format.DateTimeParseException;
import java.util.Comparator;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.fasterxml.jackson.databind.JsonNode;
import com.kalyan.trackbuddy.auth.AuthService;
import com.kalyan.trackbuddy.common.web.NotFoundException;
import com.kalyan.trackbuddy.lists.ListService;
import com.kalyan.trackbuddy.tasks.dto.TaskDto;
import com.kalyan.trackbuddy.tasks.dto.TaskRequest;
import com.kalyan.trackbuddy.tasks.dto.TodayDto;

@Service
public class TaskService {

    private final TaskRepository tasks;
    private final ListService lists;
    private final AuthService users;
    private final Clock clock;

    public TaskService(TaskRepository tasks, ListService lists, AuthService users, Clock clock) {
        this.tasks = tasks;
        this.lists = lists;
        this.users = users;
        this.clock = clock;
    }

    /** today in the users own timezone, not the servers */
    public LocalDate today(long userId) {
        return LocalDate.now(clock.withZone(zone(userId)));
    }

    @Transactional
    public TaskDto create(long userId, TaskRequest req) {
        long listId = req.listId() != null
                ? lists.requireOwned(userId, req.listId()).getId()
                : lists.inboxOf(userId).getId();
        Task t = new Task(userId, listId, req.title().trim());
        t.setNotes(req.notes());
        t.setStartAt(req.startAt());
        t.setDurationMin(req.durationMin());
        t.setDueDate(req.dueDate() != null ? req.dueDate() : dateOf(userId, req.startAt()));
        if (req.priority() != null) t.setPriority(req.priority());
        return TaskDto.of(tasks.save(t));
    }

    /** partial update, a field sent as null clears it */
    @Transactional
    public TaskDto update(long userId, long taskId, JsonNode body) {
        Task t = require(userId, taskId);
        if (body.has("title")) {
            String title = body.get("title").asText("").trim();
            if (title.isEmpty() || title.length() > 500) bad("title must be 1 to 500 characters");
            t.setTitle(title);
        }
        if (body.has("notes")) t.setNotes(text(body, "notes"));
        if (body.has("listId")) {
            if (body.get("listId").isNull()) bad("listId can not be null");
            t.setListId(lists.requireOwned(userId, body.get("listId").asLong()).getId());
        }
        if (body.has("priority")) t.setPriority(parse(() -> Priority.valueOf(body.get("priority").asText())));
        if (body.has("durationMin")) {
            Integer d = body.get("durationMin").isNull() ? null : body.get("durationMin").asInt();
            if (d != null && (d < 1 || d > 1440)) bad("durationMin must be 1 to 1440");
            t.setDurationMin(d);
        }
        if (body.has("startAt")) {
            String s = text(body, "startAt");
            t.setStartAt(s == null ? null : parse(() -> Instant.parse(s)));
            if (t.getStartAt() != null && !body.has("dueDate")) t.setDueDate(dateOf(userId, t.getStartAt()));
        }
        if (body.has("dueDate")) {
            String s = text(body, "dueDate");
            t.setDueDate(s == null ? null : parse(() -> LocalDate.parse(s)));
        }
        // a task with a time always sits on a day
        if (t.getStartAt() != null && t.getDueDate() == null) t.setDueDate(dateOf(userId, t.getStartAt()));
        return TaskDto.of(t);
    }

    @Transactional
    public void delete(long userId, long taskId) {
        tasks.delete(require(userId, taskId));
    }

    @Transactional
    public TaskDto complete(long userId, long taskId, boolean done) {
        Task t = require(userId, taskId);
        t.setCompletedAt(done ? (t.getCompletedAt() != null ? t.getCompletedAt() : clock.instant()) : null);
        return TaskDto.of(t);
    }

    @Transactional(readOnly = true)
    public List<TaskDto> search(long userId, Long listId, String status, LocalDate date) {
        String s = status == null ? "all" : status;
        if (!List.of("all", "open", "done").contains(s)) bad("status must be open, done or all");
        return tasks.search(userId, listId, date, s).stream().map(TaskDto::of).toList();
    }

    @Transactional(readOnly = true)
    public TodayDto todayView(long userId) {
        LocalDate today = today(userId);
        List<Task> forToday = tasks.findByUserIdAndDueDate(userId, today);
        List<TaskDto> timed = forToday.stream()
                .filter(t -> t.getStartAt() != null)
                .sorted(Comparator.comparing(Task::getStartAt))
                .map(TaskDto::of).toList();
        List<TaskDto> untimed = forToday.stream()
                .filter(t -> t.getStartAt() == null)
                .sorted(Comparator.comparing((Task t) -> t.getCompletedAt() != null)
                        .thenComparing(Task::getCreatedAt))
                .map(TaskDto::of).toList();
        int done = (int) forToday.stream().filter(t -> t.getCompletedAt() != null).count();
        List<TaskDto> overdue = tasks.findOverdue(userId, today).stream().map(TaskDto::of).toList();
        return new TodayDto(today, overdue, timed, untimed, done, forToday.size());
    }

    private Task require(long userId, long taskId) {
        return tasks.findByIdAndUserId(taskId, userId).orElseThrow(() -> new NotFoundException("Task not found"));
    }

    private ZoneId zone(long userId) {
        return ZoneId.of(users.get(userId).getTimezone());
    }

    private LocalDate dateOf(long userId, Instant at) {
        return at == null ? null : LocalDate.ofInstant(at, zone(userId));
    }

    private static String text(JsonNode body, String field) {
        JsonNode n = body.get(field);
        return n == null || n.isNull() ? null : n.asText();
    }

    private static <T> T parse(java.util.function.Supplier<T> s) {
        try {
            return s.get();
        } catch (DateTimeParseException | IllegalArgumentException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid value: " + e.getMessage());
        }
    }

    private static void bad(String detail) {
        throw new ResponseStatusException(HttpStatus.BAD_REQUEST, detail);
    }
}
