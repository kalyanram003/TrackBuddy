package com.kalyan.trackbuddy.common.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.Clock;

import org.junit.jupiter.api.Test;

class JwtServiceTest {

    @Test
    void shortSecretStopsStartup() {
        assertThatThrownBy(() -> new JwtService("changeme", Clock.systemUTC()))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("JWT_SECRET");
    }

    @Test
    void longSecretWorks() {
        JwtService jwt = new JwtService("a".repeat(32), Clock.systemUTC());
        assertThat(jwt.parseUserId(jwt.issue(7))).contains(7L);
    }
}
