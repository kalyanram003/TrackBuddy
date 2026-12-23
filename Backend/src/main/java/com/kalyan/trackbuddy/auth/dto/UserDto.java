package com.kalyan.trackbuddy.auth.dto;

import com.kalyan.trackbuddy.auth.User;

public record UserDto(Long id, String email, String name, String timezone) {

    public static UserDto of(User u) {
        return new UserDto(u.getId(), u.getEmail(), u.getName(), u.getTimezone());
    }
}
