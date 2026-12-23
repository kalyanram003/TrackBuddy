package com.kalyan.trackbuddy.lists;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.kalyan.trackbuddy.common.security.CurrentUser;
import com.kalyan.trackbuddy.lists.dto.ListDto;
import com.kalyan.trackbuddy.lists.dto.ListRequest;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/lists")
public class ListController {

    private final ListService lists;

    public ListController(ListService lists) {
        this.lists = lists;
    }

    @GetMapping
    public List<ListDto> all() {
        return lists.all(CurrentUser.id());
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ListDto create(@Valid @RequestBody ListRequest req) {
        return lists.create(CurrentUser.id(), req);
    }

    @PatchMapping("/{id}")
    public ListDto update(@PathVariable long id, @Valid @RequestBody ListRequest req) {
        return lists.update(CurrentUser.id(), id, req);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable long id) {
        lists.delete(CurrentUser.id(), id);
    }
}
