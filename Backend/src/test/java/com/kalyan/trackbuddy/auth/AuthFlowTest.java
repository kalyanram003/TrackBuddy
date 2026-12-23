package com.kalyan.trackbuddy.auth;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.Map;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;

import com.kalyan.trackbuddy.ApiTestSupport;

class AuthFlowTest extends ApiTestSupport {

    @Test
    void registerThenLoginReturnsToken() throws Exception {
        String token = register("me@example.com");

        mvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(toJson(Map.of("email", "Me@Example.com", "password", "password123"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andExpect(jsonPath("$.user.email").value("me@example.com"));

        mvc.perform(get("/api/me").header(HttpHeaders.AUTHORIZATION, bearer(token)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("me@example.com"))
                .andExpect(jsonPath("$.timezone").value("Asia/Kolkata"));
    }

    @Test
    void meRequiresToken() throws Exception {
        mvc.perform(get("/api/me")).andExpect(status().isUnauthorized());
    }

    @Test
    void registerRejectedWhenUserExists() throws Exception {
        register("me@example.com");

        mvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(toJson(Map.of("email", "stranger@example.com", "password", "password123"))))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.detail").isNotEmpty());
    }

    @Test
    void passwordOver72BytesIs400() throws Exception {
        mvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(toJson(Map.of("email", "me@example.com", "password", "a".repeat(73)))))
                .andExpect(status().isBadRequest());
    }

    @Test
    void loginLocksAfterTenWrongPasswords() throws Exception {
        register("owner@example.com");
        String wrong = toJson(Map.of("email", "owner@example.com", "password", "wrong-pass"));
        for (int i = 0; i < 10; i++) {
            mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON).content(wrong))
                    .andExpect(status().isUnauthorized());
        }
        // even the right password waits now, so guessing stops
        mvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(toJson(Map.of("email", "owner@example.com", "password", "password123"))))
                .andExpect(status().isTooManyRequests());
    }

    @Test
    void hugeLoginPasswordIs401Not500() throws Exception {
        register("me@example.com");
        mvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(toJson(Map.of("email", "me@example.com", "password", "x".repeat(500)))))
                .andExpect(status().is4xxClientError());
    }

    @Test
    void emailOver254Is400() throws Exception {
        mvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(toJson(Map.of("email", "a".repeat(250) + "@example.com", "password", "password123"))))
                .andExpect(status().isBadRequest());
    }

    @Test
    void twoFirstSignupsAtOnceMakeOneUser() throws Exception {
        int n = 6;
        java.util.concurrent.ExecutorService pool = java.util.concurrent.Executors.newFixedThreadPool(n);
        java.util.concurrent.CountDownLatch go = new java.util.concurrent.CountDownLatch(1);
        java.util.List<java.util.concurrent.Future<Integer>> results = new java.util.ArrayList<>();
        for (int i = 0; i < n; i++) {
            String body = toJson(Map.of("email", "racer" + i + "@example.com", "password", "password123"));
            results.add(pool.submit(() -> {
                go.await();
                return mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON).content(body))
                        .andReturn().getResponse().getStatus();
            }));
        }
        go.countDown();
        int created = 0;
        for (var r : results) if (r.get() == 201) created++;
        pool.shutdown();

        org.assertj.core.api.Assertions.assertThat(created).isEqualTo(1);
        org.assertj.core.api.Assertions.assertThat(jdbc.queryForObject("select count(*) from users", Long.class)).isEqualTo(1);
    }

    @Test
    void wrongPasswordIs401() throws Exception {
        register("me@example.com");

        mvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(toJson(Map.of("email", "me@example.com", "password", "wrong-pass"))))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void patchMeRejectsBadTimezone() throws Exception {
        String token = register("me@example.com");

        mvc.perform(patch("/api/me")
                        .header(HttpHeaders.AUTHORIZATION, bearer(token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(toJson(Map.of("timezone", "Mars/Base"))))
                .andExpect(status().isBadRequest());

        mvc.perform(patch("/api/me")
                        .header(HttpHeaders.AUTHORIZATION, bearer(token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(toJson(Map.of("timezone", "Europe/Berlin"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.timezone").value("Europe/Berlin"));
    }

    @Test
    void tamperedTokenIs401() throws Exception {
        String token = register("me@example.com");
        String tampered = token.substring(0, token.length() - 2) + (token.endsWith("aa") ? "bb" : "aa");

        mvc.perform(get("/api/me").header(HttpHeaders.AUTHORIZATION, bearer(tampered)))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void shortPasswordIs400() throws Exception {
        mvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(toJson(Map.of("email", "me@example.com", "password", "short"))))
                .andExpect(status().isBadRequest());
    }
}
