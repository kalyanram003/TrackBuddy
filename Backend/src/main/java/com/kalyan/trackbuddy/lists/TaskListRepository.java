package com.kalyan.trackbuddy.lists;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface TaskListRepository extends JpaRepository<TaskList, Long> {

    List<TaskList> findByUserIdOrderByInboxDescPositionAscIdAsc(Long userId);

    Optional<TaskList> findByIdAndUserId(Long id, Long userId);

    Optional<TaskList> findByUserIdAndInboxTrue(Long userId);

    @Query("select coalesce(max(l.position), 0) from TaskList l where l.userId = ?1")
    int maxPosition(Long userId);
}
