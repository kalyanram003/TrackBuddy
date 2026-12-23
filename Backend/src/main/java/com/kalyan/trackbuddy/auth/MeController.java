package com.kalyan.trackbuddy.auth;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.kalyan.trackbuddy.auth.dto.UpdateMeRequest;
import com.kalyan.trackbuddy.auth.dto.UserDto;
import com.kalyan.trackbuddy.common.security.CurrentUser;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/me")
public class MeController {

    private final AuthService auth;

    public MeController(AuthService auth) {
        this.auth = auth;
    }

    @GetMapping
    public UserDto me() {
        return UserDto.of(auth.get(CurrentUser.id()));
    }

    @PatchMapping
    public UserDto update(@Valid @RequestBody UpdateMeRequest req) {
        return auth.update(CurrentUser.id(), req);
    }
}
