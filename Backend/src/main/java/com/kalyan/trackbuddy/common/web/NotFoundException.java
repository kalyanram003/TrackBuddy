package com.kalyan.trackbuddy.common.web;

import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

/** also used when a row exists but belongs to another user, so ids dont leak */
public class NotFoundException extends ResponseStatusException {

    public NotFoundException(String detail) {
        super(HttpStatus.NOT_FOUND, detail);
    }
}
