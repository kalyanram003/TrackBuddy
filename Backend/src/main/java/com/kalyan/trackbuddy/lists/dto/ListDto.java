package com.kalyan.trackbuddy.lists.dto;

import com.kalyan.trackbuddy.lists.TaskList;

public record ListDto(Long id, String name, String color, String icon, int position, boolean inbox, long openCount) {

    public static ListDto of(TaskList l, long openCount) {
        return new ListDto(l.getId(), l.getName(), l.getColor(), l.getIcon(), l.getPosition(), l.isInbox(), openCount);
    }
}
