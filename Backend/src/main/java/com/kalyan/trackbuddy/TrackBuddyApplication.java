package com.kalyan.trackbuddy;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.autoconfigure.security.servlet.UserDetailsServiceAutoConfiguration;

// jwt only, no default in-memory user
@SpringBootApplication(exclude = UserDetailsServiceAutoConfiguration.class)
public class TrackBuddyApplication {

    public static void main(String[] args) {
        SpringApplication.run(TrackBuddyApplication.class, args);
    }
}
