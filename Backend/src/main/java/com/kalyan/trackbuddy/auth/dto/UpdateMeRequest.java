package com.kalyan.trackbuddy.auth.dto;

import jakarta.validation.constraints.Size;

public record UpdateMeRequest(@Size(max = 80) String name, String timezone) {
}
