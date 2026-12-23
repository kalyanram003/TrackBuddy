package com.kalyan.trackbuddy.lists;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "task_lists")
public class TaskList {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(nullable = false)
    private String name;

    @Column(nullable = false)
    private String color;

    private String icon;

    @Column(nullable = false)
    private int position;

    @Column(name = "is_inbox", nullable = false)
    private boolean inbox;

    protected TaskList() {
    }

    public TaskList(Long userId, String name, String color, String icon, int position, boolean inbox) {
        this.userId = userId;
        this.name = name;
        this.color = color;
        this.icon = icon;
        this.position = position;
        this.inbox = inbox;
    }

    public Long getId() { return id; }
    public Long getUserId() { return userId; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getColor() { return color; }
    public void setColor(String color) { this.color = color; }
    public String getIcon() { return icon; }
    public void setIcon(String icon) { this.icon = icon; }
    public int getPosition() { return position; }
    public void setPosition(int position) { this.position = position; }
    public boolean isInbox() { return inbox; }
}
