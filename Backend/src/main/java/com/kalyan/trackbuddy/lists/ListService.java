package com.kalyan.trackbuddy.lists;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.kalyan.trackbuddy.common.web.NotFoundException;
import com.kalyan.trackbuddy.lists.dto.ListDto;
import com.kalyan.trackbuddy.lists.dto.ListRequest;
import com.kalyan.trackbuddy.tasks.Task;
import com.kalyan.trackbuddy.tasks.TaskRepository;

@Service
public class ListService {

    public static final String INBOX_COLOR = "#8B93FF";

    private final TaskListRepository lists;
    private final TaskRepository tasks;

    public ListService(TaskListRepository lists, TaskRepository tasks) {
        this.lists = lists;
        this.tasks = tasks;
    }

    @Transactional
    public TaskList createInbox(long userId) {
        return lists.save(new TaskList(userId, "Inbox", INBOX_COLOR, "inbox", 0, true));
    }

    public TaskList inboxOf(long userId) {
        return lists.findByUserIdAndInboxTrue(userId)
                .orElseGet(() -> createInbox(userId));
    }

    public TaskList requireOwned(long userId, long listId) {
        return lists.findByIdAndUserId(listId, userId)
                .orElseThrow(() -> new NotFoundException("List not found"));
    }

    @Transactional(readOnly = true)
    public List<ListDto> all(long userId) {
        Map<Long, Long> open = tasks.findByUserIdAndCompletedAtIsNull(userId).stream()
                .collect(Collectors.groupingBy(Task::getListId, Collectors.counting()));
        return lists.findByUserIdOrderByInboxDescPositionAscIdAsc(userId).stream()
                .map(l -> ListDto.of(l, open.getOrDefault(l.getId(), 0L)))
                .toList();
    }

    @Transactional
    public ListDto create(long userId, ListRequest req) {
        if (req.name() == null || req.name().isBlank() || req.color() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "name and color are required");
        }
        int position = req.position() != null ? req.position() : lists.maxPosition(userId) + 1;
        TaskList saved = lists.save(new TaskList(userId, req.name().trim(), req.color(), req.icon(), position, false));
        return ListDto.of(saved, 0);
    }

    @Transactional
    public ListDto update(long userId, long listId, ListRequest req) {
        TaskList list = requireOwned(userId, listId);
        if (req.name() != null) {
            if (req.name().isBlank()) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "name can not be blank");
            }
            list.setName(req.name().trim());
        }
        if (req.color() != null) list.setColor(req.color());
        if (req.icon() != null) list.setIcon(req.icon());
        if (req.position() != null && !list.isInbox()) list.setPosition(req.position());
        return ListDto.of(list, tasks.countByListIdAndCompletedAtIsNull(listId));
    }

    /** tasks of the deleted list go to inbox so nothing is lost */
    @Transactional
    public void delete(long userId, long listId) {
        TaskList list = requireOwned(userId, listId);
        if (list.isInbox()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Inbox can not be deleted");
        }
        TaskList inbox = inboxOf(userId);
        for (Task t : tasks.findByListId(listId)) {
            t.setListId(inbox.getId());
        }
        lists.delete(list);
    }
}
