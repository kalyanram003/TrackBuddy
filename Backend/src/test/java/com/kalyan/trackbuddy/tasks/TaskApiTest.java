package com.kalyan.trackbuddy.tasks;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Instant;
import java.util.HashMap;
import java.util.Map;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.context.annotation.Primary;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.context.TestPropertySource;

import com.kalyan.trackbuddy.ApiTestSupport;
import com.kalyan.trackbuddy.MutableClock;

@TestPropertySource(properties = "app.signup.allow=true")
@Import(TaskApiTest.ClockConfig.class)
class TaskApiTest extends ApiTestSupport {

    @TestConfiguration
    static class ClockConfig {
        @Bean
        @Primary
        MutableClock testClock() {
            return new MutableClock();
        }
    }

    @Autowired
    MutableClock clock;

    @AfterEach
    void resetClock() {
        clock.reset();
    }

    private String createTask(String token, Map<String, Object> body) throws Exception {
        return mvc.perform(post("/api/tasks")
                        .header(HttpHeaders.AUTHORIZATION, bearer(token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(toJson(body)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
    }

    private long createTaskId(String token, Map<String, Object> body) throws Exception {
        return read(createTask(token, body)).get("id").asLong();
    }

    @Test
    void createDefaultsToInbox() throws Exception {
        String token = register("me@example.com");
        long inbox = jdbc.queryForObject("select id from task_lists where is_inbox", Long.class);

        mvc.perform(post("/api/tasks")
                        .header(HttpHeaders.AUTHORIZATION, bearer(token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(toJson(Map.of("title", "buy milk"))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.listId").value(inbox))
                .andExpect(jsonPath("$.priority").value("NORMAL"))
                .andExpect(jsonPath("$.source").value("TEXT"))
                .andExpect(jsonPath("$.completedAt").doesNotExist());
    }

    @Test
    void startAtSetsDueDateInUserZone() throws Exception {
        String token = register("me@example.com");

        mvc.perform(post("/api/tasks")
                        .header(HttpHeaders.AUTHORIZATION, bearer(token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(toJson(Map.of("title", "late call", "startAt", "2026-12-23T19:00:00Z"))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.dueDate").value("2026-12-24"));
    }

    @Test
    void todayGroupsOverdueTimedUntimed() throws Exception {
        clock.set(Instant.parse("2026-12-23T04:30:00Z")); // 10:00 IST
        String token = register("me@example.com");
        createTask(token, Map.of("title", "old one", "dueDate", "2026-12-20"));
        createTask(token, Map.of("title", "gym", "startAt", "2026-12-23T01:30:00Z"));
        createTask(token, Map.of("title", "standup", "startAt", "2026-12-23T04:30:00Z"));
        long done = createTaskId(token, Map.of("title", "groceries", "dueDate", "2026-12-23"));
        createTask(token, Map.of("title", "read book", "dueDate", "2026-12-23"));
        createTask(token, Map.of("title", "someday", "dueDate", "2026-12-30"));
        mvc.perform(post("/api/tasks/" + done + "/complete").header(HttpHeaders.AUTHORIZATION, bearer(token)))
                .andExpect(status().isOk());

        mvc.perform(get("/api/today").header(HttpHeaders.AUTHORIZATION, bearer(token)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.date").value("2026-12-23"))
                .andExpect(jsonPath("$.overdue.length()").value(1))
                .andExpect(jsonPath("$.overdue[0].title").value("old one"))
                .andExpect(jsonPath("$.timed.length()").value(2))
                .andExpect(jsonPath("$.timed[0].title").value("gym"))
                .andExpect(jsonPath("$.timed[1].title").value("standup"))
                .andExpect(jsonPath("$.untimed.length()").value(2))
                .andExpect(jsonPath("$.untimed[0].title").value("read book"))
                .andExpect(jsonPath("$.untimed[1].title").value("groceries"))
                .andExpect(jsonPath("$.totalToday").value(4))
                .andExpect(jsonPath("$.doneToday").value(1));
    }

    @Test
    void todayUsesUserTimezone() throws Exception {
        clock.set(Instant.parse("2026-12-22T19:00:00Z")); // 00:30 IST on the 23rd
        String token = register("me@example.com");
        createTask(token, Map.of("title", "early task", "dueDate", "2026-12-23"));

        mvc.perform(get("/api/today").header(HttpHeaders.AUTHORIZATION, bearer(token)))
                .andExpect(jsonPath("$.date").value("2026-12-23"))
                .andExpect(jsonPath("$.untimed[0].title").value("early task"))
                .andExpect(jsonPath("$.overdue.length()").value(0));
    }

    @Test
    void completeAndUncomplete() throws Exception {
        String token = register("me@example.com");
        long id = createTaskId(token, Map.of("title", "pay rent"));

        mvc.perform(post("/api/tasks/" + id + "/complete").header(HttpHeaders.AUTHORIZATION, bearer(token)))
                .andExpect(jsonPath("$.completedAt").isNotEmpty());
        mvc.perform(get("/api/tasks?status=done").header(HttpHeaders.AUTHORIZATION, bearer(token)))
                .andExpect(jsonPath("$.length()").value(1));
        mvc.perform(post("/api/tasks/" + id + "/uncomplete").header(HttpHeaders.AUTHORIZATION, bearer(token)))
                .andExpect(jsonPath("$.completedAt").doesNotExist());
        mvc.perform(get("/api/tasks?status=open").header(HttpHeaders.AUTHORIZATION, bearer(token)))
                .andExpect(jsonPath("$.length()").value(1));
    }

    @Test
    void searchByDateAndList() throws Exception {
        String token = register("me@example.com");
        createTask(token, Map.of("title", "tomorrow thing", "dueDate", "2026-12-24"));
        createTask(token, Map.of("title", "today thing", "dueDate", "2026-12-23"));
        long inbox = jdbc.queryForObject("select id from task_lists where is_inbox", Long.class);

        mvc.perform(get("/api/tasks?date=2026-12-24&status=open").header(HttpHeaders.AUTHORIZATION, bearer(token)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].title").value("tomorrow thing"));
        mvc.perform(get("/api/tasks?listId=" + inbox).header(HttpHeaders.AUTHORIZATION, bearer(token)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2));
    }

    @Test
    void patchTimeWithNullDateTakesDateFromTime() throws Exception {
        String token = register("me@example.com");
        long id = createTaskId(token, Map.of("title", "no date yet"));

        java.util.Map<String, Object> patch = new java.util.HashMap<>();
        patch.put("startAt", "2026-12-23T08:30:00Z");
        patch.put("dueDate", null);
        mvc.perform(patch("/api/tasks/" + id)
                        .header(HttpHeaders.AUTHORIZATION, bearer(token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(toJson(patch)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.dueDate").value("2026-12-23"));
    }

    @Test
    void patchCanClearStartTime() throws Exception {
        String token = register("me@example.com");
        long id = createTaskId(token, Map.of("title", "call", "startAt", "2026-12-23T04:30:00Z"));
        Map<String, Object> body = new HashMap<>();
        body.put("startAt", null);

        mvc.perform(patch("/api/tasks/" + id)
                        .header(HttpHeaders.AUTHORIZATION, bearer(token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(toJson(body)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.startAt").doesNotExist())
                .andExpect(jsonPath("$.dueDate").value("2026-12-23"));
    }

    @Test
    void otherUsersTaskIs404() throws Exception {
        String me = register("me@example.com");
        String other = register("other@example.com");
        long theirs = createTaskId(other, Map.of("title", "secret"));

        mvc.perform(patch("/api/tasks/" + theirs)
                        .header(HttpHeaders.AUTHORIZATION, bearer(me))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(toJson(Map.of("title", "mine"))))
                .andExpect(status().isNotFound());
        mvc.perform(post("/api/tasks/" + theirs + "/complete").header(HttpHeaders.AUTHORIZATION, bearer(me)))
                .andExpect(status().isNotFound());
        mvc.perform(delete("/api/tasks/" + theirs).header(HttpHeaders.AUTHORIZATION, bearer(me)))
                .andExpect(status().isNotFound());
        long theirList = jdbc.queryForObject(
                "select l.id from task_lists l join users u on u.id = l.user_id where u.email = 'other@example.com'",
                Long.class);
        mvc.perform(post("/api/tasks")
                        .header(HttpHeaders.AUTHORIZATION, bearer(me))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(toJson(Map.of("title", "sneaky", "listId", theirList))))
                .andExpect(status().isNotFound());
    }

    @Test
    void patchRejectsBadDateTimeAndPriority() throws Exception {
        String token = register("me@example.com");
        long id = createTaskId(token, Map.of("title", "x"));
        for (Map<String, Object> bad : java.util.List.<Map<String, Object>>of(
                Map.of("dueDate", "tomorrow"), Map.of("startAt", "10am"), Map.of("priority", "URGENT"))) {
            mvc.perform(patch("/api/tasks/" + id)
                            .header(HttpHeaders.AUTHORIZATION, bearer(token))
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(toJson(bad)))
                    .andExpect(status().isBadRequest());
        }
    }

    @Test
    void patchNotesOver10000Is400() throws Exception {
        String token = register("me@example.com");
        long id = createTaskId(token, Map.of("title", "x"));
        mvc.perform(patch("/api/tasks/" + id)
                        .header(HttpHeaders.AUTHORIZATION, bearer(token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(toJson(Map.of("notes", "n".repeat(10001)))))
                .andExpect(status().isBadRequest());
    }

    @Test
    void cannotMoveTaskIntoOtherUsersListOrReadIt() throws Exception {
        jdbc.execute("INSERT INTO users (email, password_hash, timezone) VALUES ('other@example.com', 'x', 'UTC')");
        long otherUser = jdbc.queryForObject("select id from users where email = 'other@example.com'", Long.class);
        jdbc.update("INSERT INTO task_lists (user_id, name, color, position, is_inbox) VALUES (?, 'Secret', '#4F86BF', 0, false)", otherUser);
        long otherList = jdbc.queryForObject("select id from task_lists where name = 'Secret'", Long.class);
        jdbc.update("INSERT INTO tasks (user_id, list_id, title) VALUES (?, ?, 'private plan')", otherUser, otherList);
        String token = register("me@example.com");
        long mine = createTaskId(token, Map.of("title", "mine"));

        mvc.perform(patch("/api/tasks/" + mine)
                        .header(HttpHeaders.AUTHORIZATION, bearer(token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(toJson(Map.of("listId", otherList))))
                .andExpect(status().isNotFound());
        mvc.perform(get("/api/tasks?listId=" + otherList).header(HttpHeaders.AUTHORIZATION, bearer(token)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(0));
    }

    @Test
    void blankTitleIs400() throws Exception {
        String token = register("me@example.com");

        mvc.perform(post("/api/tasks")
                        .header(HttpHeaders.AUTHORIZATION, bearer(token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(toJson(Map.of("title", "   "))))
                .andExpect(status().isBadRequest());
    }

    @Test
    void titleOver500Is400() throws Exception {
        String token = register("me@example.com");

        mvc.perform(post("/api/tasks")
                        .header(HttpHeaders.AUTHORIZATION, bearer(token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(toJson(Map.of("title", "x".repeat(501)))))
                .andExpect(status().isBadRequest());
    }
}
