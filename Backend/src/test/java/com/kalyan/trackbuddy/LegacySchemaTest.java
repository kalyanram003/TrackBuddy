package com.kalyan.trackbuddy;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;

import javax.sql.DataSource;

import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.autoconfigure.flyway.FlywayProperties;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.JdbcTemplate;

/** the neon db still has the v1 tables made by hibernate, with no flyway history */
@SpringBootTest
@Import(TestcontainersConfig.class)
class LegacySchemaTest {

    @Autowired
    DataSource dataSource;

    @Autowired
    FlywayProperties props;

    @Autowired
    JdbcTemplate jdbc;

    @Test
    void migratesOverOldV1Tables() {
        jdbc.execute("drop schema if exists legacy cascade");
        jdbc.execute("create schema legacy");
        jdbc.execute("create table legacy.team (id bigint primary key)");
        jdbc.execute("create table legacy.users (id bigint primary key, email varchar(255))");
        // leftovers seen on neon: an older v1 naming and neon's sample table
        jdbc.execute("create table legacy.teams (id bigint primary key)");
        jdbc.execute("create table legacy.team_memberships (id bigint primary key)");
        jdbc.execute("create table legacy.playing_with_neon (id int)");

        Flyway.configure()
                .dataSource(dataSource)
                .schemas("legacy")
                .locations(props.getLocations().toArray(String[]::new))
                .baselineOnMigrate(props.isBaselineOnMigrate())
                .baselineVersion(props.getBaselineVersion())
                .load()
                .migrate();

        List<String> tables = jdbc.queryForList(
                "select table_name from information_schema.tables where table_schema = 'legacy'", String.class);
        assertThat(tables).contains("users", "task_lists", "tasks")
                .doesNotContain("team", "teams", "team_memberships", "playing_with_neon");
        jdbc.execute("drop schema legacy cascade");
    }
}
