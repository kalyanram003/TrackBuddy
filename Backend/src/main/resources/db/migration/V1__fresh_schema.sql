-- v1 (team tracker) tables, dropped on purpose for the v2 rebuild
DROP TABLE IF EXISTS task CASCADE;
DROP TABLE IF EXISTS team_membership CASCADE;
DROP TABLE IF EXISTS team_members CASCADE;
DROP TABLE IF EXISTS team CASCADE;
DROP TABLE IF EXISTS otp CASCADE;
DROP TABLE IF EXISTS users CASCADE;

CREATE TABLE users (
    id            BIGSERIAL PRIMARY KEY,
    email         TEXT        NOT NULL UNIQUE,
    password_hash TEXT        NOT NULL,
    name          TEXT,
    timezone      TEXT        NOT NULL DEFAULT 'Asia/Kolkata',
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE task_lists (
    id       BIGSERIAL PRIMARY KEY,
    user_id  BIGINT  NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    name     TEXT    NOT NULL,
    color    TEXT    NOT NULL,
    icon     TEXT,
    position INT     NOT NULL,
    is_inbox BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE UNIQUE INDEX one_inbox_per_user ON task_lists (user_id) WHERE is_inbox;

CREATE TABLE tasks (
    id           BIGSERIAL PRIMARY KEY,
    user_id      BIGINT       NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    list_id      BIGINT       NOT NULL REFERENCES task_lists (id),
    title        VARCHAR(500) NOT NULL,
    notes        TEXT,
    due_date     DATE,
    start_at     TIMESTAMPTZ,
    duration_min INT,
    priority     TEXT         NOT NULL DEFAULT 'NORMAL',
    completed_at TIMESTAMPTZ,
    source       TEXT         NOT NULL DEFAULT 'TEXT',
    created_at   TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at   TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE INDEX tasks_user_due ON tasks (user_id, due_date);
CREATE INDEX tasks_list ON tasks (list_id);
