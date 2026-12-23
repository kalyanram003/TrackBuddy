package com.kalyan.trackbuddy.lists.dto;

import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** used for create (name and color required, checked in service) and patch (all optional) */
public record ListRequest(
        @Size(min = 1, max = 60) String name,
        @Pattern(regexp = "^#[0-9A-Fa-f]{6}$") String color,
        @Size(max = 40) String icon,
        Integer position) {
}
