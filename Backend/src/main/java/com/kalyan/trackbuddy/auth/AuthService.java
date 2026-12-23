package com.kalyan.trackbuddy.auth;

import java.time.DateTimeException;
import java.time.ZoneId;
import java.util.Locale;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.kalyan.trackbuddy.auth.dto.AuthResponse;
import com.kalyan.trackbuddy.auth.dto.LoginRequest;
import com.kalyan.trackbuddy.auth.dto.RegisterRequest;
import com.kalyan.trackbuddy.auth.dto.UpdateMeRequest;
import com.kalyan.trackbuddy.auth.dto.UserDto;
import com.kalyan.trackbuddy.common.security.JwtService;
import com.kalyan.trackbuddy.common.web.NotFoundException;
import com.kalyan.trackbuddy.lists.ListService;

@Service
public class AuthService {

    private final UserRepository users;
    private final PasswordEncoder encoder;
    private final JwtService jwt;
    private final ListService lists;
    private final boolean allowSignup;

    public AuthService(UserRepository users, PasswordEncoder encoder, JwtService jwt, ListService lists,
            @Value("${app.signup.allow:false}") boolean allowSignup) {
        this.users = users;
        this.encoder = encoder;
        this.jwt = jwt;
        this.lists = lists;
        this.allowSignup = allowSignup;
    }

    @Transactional
    public AuthResponse register(RegisterRequest req) {
        // bcrypt only reads the first 72 bytes
        if (req.password().getBytes(java.nio.charset.StandardCharsets.UTF_8).length > 72) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Password can be at most 72 bytes");
        }
        // personal app: only the first account can sign up unless ALLOW_SIGNUP=true
        if (users.count() > 0 && !allowSignup) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Sign up is closed");
        }
        String email = normalize(req.email());
        if (users.existsByEmail(email)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Email already registered");
        }
        String zone = req.timezone() == null ? null : validZone(req.timezone());
        User user = users.save(new User(email, encoder.encode(req.password()), req.name(), zone));
        lists.createInbox(user.getId());
        return new AuthResponse(jwt.issue(user.getId()), UserDto.of(user));
    }

    public AuthResponse login(LoginRequest req) {
        User user = users.findByEmail(normalize(req.email()))
                .filter(u -> encoder.matches(req.password(), u.getPasswordHash()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Wrong email or password"));
        return new AuthResponse(jwt.issue(user.getId()), UserDto.of(user));
    }

    public User get(long userId) {
        return users.findById(userId).orElseThrow(() -> new NotFoundException("User not found"));
    }

    @Transactional
    public UserDto update(long userId, UpdateMeRequest req) {
        User user = get(userId);
        if (req.timezone() != null) {
            user.setTimezone(validZone(req.timezone()));
        }
        if (req.name() != null) {
            user.setName(req.name());
        }
        return UserDto.of(user);
    }

    private static String normalize(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }

    private static String validZone(String zone) {
        try {
            return ZoneId.of(zone).getId();
        } catch (DateTimeException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unknown timezone: " + zone);
        }
    }
}
