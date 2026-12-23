package com.kalyan.trackbuddy;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.JdbcTemplate;

@SpringBootTest
@Import(TestcontainersConfig.class)
class SchemaTest {

    @Autowired
    JdbcTemplate jdbc;

    @Test
    void flywayCreatesV2Tables() {
        List<String> tables = jdbc.queryForList(
                "select table_name from information_schema.tables where table_schema = 'public'",
                String.class);

        assertThat(tables).contains("users", "task_lists", "tasks");
        assertThat(tables).doesNotContain("team", "otp", "task");
    }
}
