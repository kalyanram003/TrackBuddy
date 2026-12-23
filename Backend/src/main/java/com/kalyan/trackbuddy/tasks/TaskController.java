package com.kalyan.trackbuddy.tasks;

import java.time.LocalDate;
import java.util.List;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.fasterxml.jackson.databind.JsonNode;
import com.kalyan.trackbuddy.common.security.CurrentUser;
import com.kalyan.trackbuddy.tasks.dto.TaskDto;
import com.kalyan.trackbuddy.tasks.dto.TaskRequest;
import com.kalyan.trackbuddy.tasks.dto.TodayDto;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api")
public class TaskController {

    private final TaskService tasks;

    public TaskController(TaskService tasks) {
        this.tasks = tasks;
    }

    @GetMapping("/today")
    public TodayDto today() {
        return tasks.todayView(CurrentUser.id());
    }

    @GetMapping("/tasks")
    public List<TaskDto> search(@RequestParam(required = false) Long listId,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return tasks.search(CurrentUser.id(), listId, status, date);
    }

    @PostMapping("/tasks")
    @ResponseStatus(HttpStatus.CREATED)
    public TaskDto create(@Valid @RequestBody TaskRequest req) {
        return tasks.create(CurrentUser.id(), req);
    }

    @PatchMapping("/tasks/{id}")
    public TaskDto update(@PathVariable long id, @RequestBody JsonNode body) {
        return tasks.update(CurrentUser.id(), id, body);
    }

    @DeleteMapping("/tasks/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable long id) {
        tasks.delete(CurrentUser.id(), id);
    }

    @PostMapping("/tasks/{id}/complete")
    public TaskDto complete(@PathVariable long id) {
        return tasks.complete(CurrentUser.id(), id, true);
    }

    @PostMapping("/tasks/{id}/uncomplete")
    public TaskDto uncomplete(@PathVariable long id) {
        return tasks.complete(CurrentUser.id(), id, false);
    }
}
