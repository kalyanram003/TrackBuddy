package com.kalyan.trackbuddy.lists;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.Map;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.context.TestPropertySource;

import com.kalyan.trackbuddy.ApiTestSupport;

@TestPropertySource(properties = "app.signup.allow=true")
class ListApiTest extends ApiTestSupport {

    private long createList(String token, String name) throws Exception {
        String body = mvc.perform(post("/api/lists")
                        .header(HttpHeaders.AUTHORIZATION, bearer(token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(toJson(Map.of("name", name, "color", "#22C55E"))))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return read(body).get("id").asLong();
    }

    private long inboxId(String token) throws Exception {
        String body = mvc.perform(get("/api/lists").header(HttpHeaders.AUTHORIZATION, bearer(token)))
                .andReturn().getResponse().getContentAsString();
        return read(body).get(0).get("id").asLong();
    }

    @Test
    void newUserHasInbox() throws Exception {
        String token = register("me@example.com");

        mvc.perform(get("/api/lists").header(HttpHeaders.AUTHORIZATION, bearer(token)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].name").value("Inbox"))
                .andExpect(jsonPath("$[0].inbox").value(true))
                .andExpect(jsonPath("$[0].openCount").value(0));
    }

    @Test
    void createAndRenameList() throws Exception {
        String token = register("me@example.com");
        long id = createList(token, "Work");

        mvc.perform(patch("/api/lists/" + id)
                        .header(HttpHeaders.AUTHORIZATION, bearer(token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(toJson(Map.of("name", "Office"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Office"))
                .andExpect(jsonPath("$.color").value("#22C55E"));

        mvc.perform(get("/api/lists").header(HttpHeaders.AUTHORIZATION, bearer(token)))
                .andExpect(jsonPath("$[0].name").value("Inbox"))
                .andExpect(jsonPath("$[1].name").value("Office"));
    }

    @Test
    void otherUsersListIs404() throws Exception {
        String me = register("me@example.com");
        String other = register("other@example.com");
        long theirs = createList(other, "Secret");

        mvc.perform(patch("/api/lists/" + theirs)
                        .header(HttpHeaders.AUTHORIZATION, bearer(me))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(toJson(Map.of("name", "Mine now"))))
                .andExpect(status().isNotFound());
        mvc.perform(delete("/api/lists/" + theirs).header(HttpHeaders.AUTHORIZATION, bearer(me)))
                .andExpect(status().isNotFound());
    }

    @Test
    void deleteListMovesTasksToInbox() throws Exception {
        String token = register("me@example.com");
        long work = createList(token, "Work");
        long inbox = inboxId(token);
        long userId = jdbc.queryForObject("select id from users where email = 'me@example.com'", Long.class);
        jdbc.update("insert into tasks (user_id, list_id, title) values (?, ?, 'ship it')", userId, work);

        mvc.perform(delete("/api/lists/" + work).header(HttpHeaders.AUTHORIZATION, bearer(token)))
                .andExpect(status().isNoContent());

        Long listOfTask = jdbc.queryForObject("select list_id from tasks where title = 'ship it'", Long.class);
        assertThat(listOfTask).isEqualTo(inbox);
        mvc.perform(get("/api/lists").header(HttpHeaders.AUTHORIZATION, bearer(token)))
                .andExpect(jsonPath("$[0].openCount").value(1));
    }

    @Test
    void listsShowOpenCount() throws Exception {
        String token = register("me@example.com");
        long work = createList(token, "Work");
        for (String title : new String[] {"a", "b", "done one"}) {
            mvc.perform(post("/api/tasks").header(HttpHeaders.AUTHORIZATION, bearer(token))
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(toJson(Map.of("title", title, "listId", work))));
        }
        long doneId = jdbc.queryForObject("select id from tasks where title = 'done one'", Long.class);
        mvc.perform(post("/api/tasks/" + doneId + "/complete").header(HttpHeaders.AUTHORIZATION, bearer(token)));

        mvc.perform(get("/api/lists").header(HttpHeaders.AUTHORIZATION, bearer(token)))
                .andExpect(jsonPath("$[?(@.name == 'Work')].openCount").value(2))
                .andExpect(jsonPath("$[?(@.name == 'Inbox')].openCount").value(0));
        mvc.perform(patch("/api/lists/" + work).header(HttpHeaders.AUTHORIZATION, bearer(token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(toJson(Map.of("name", "Job"))))
                .andExpect(jsonPath("$.openCount").value(2));
    }

    @Test
    void inboxCannotBeDeleted() throws Exception {
        String token = register("me@example.com");

        mvc.perform(delete("/api/lists/" + inboxId(token)).header(HttpHeaders.AUTHORIZATION, bearer(token)))
                .andExpect(status().isConflict());
    }

    @Test
    void rejectsBadColor() throws Exception {
        String token = register("me@example.com");

        mvc.perform(post("/api/lists")
                        .header(HttpHeaders.AUTHORIZATION, bearer(token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(toJson(Map.of("name", "Work", "color", "green"))))
                .andExpect(status().isBadRequest());
    }
}
