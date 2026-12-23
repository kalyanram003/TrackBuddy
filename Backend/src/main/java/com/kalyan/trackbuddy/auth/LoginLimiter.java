package com.kalyan.trackbuddy.auth;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.stereotype.Component;

/**
 * stops password guessing: after 10 wrong passwords for one email, that email
 * has to wait 15 minutes. kept in memory, fine for one render instance.
 */
@Component
public class LoginLimiter {

    private static final int MAX_FAILS = 10;
    private static final Duration WINDOW = Duration.ofMinutes(15);

    private record Fails(int count, Instant since) {}

    private final Map<String, Fails> fails = new ConcurrentHashMap<>();
    private final Clock clock;

    public LoginLimiter(Clock clock) {
        this.clock = clock;
    }

    public boolean isLocked(String email) {
        Fails f = fails.get(email);
        if (f == null) return false;
        if (f.since().plus(WINDOW).isBefore(clock.instant())) {
            fails.remove(email);
            return false;
        }
        return f.count() >= MAX_FAILS;
    }

    public void failed(String email) {
        Instant now = clock.instant();
        fails.merge(email, new Fails(1, now), (old, one) ->
                old.since().plus(WINDOW).isBefore(now) ? one : new Fails(old.count() + 1, old.since()));
    }

    public void succeeded(String email) {
        fails.remove(email);
    }
}
