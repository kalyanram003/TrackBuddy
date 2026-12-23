package com.kalyan.trackbuddy.tasks;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface TaskRepository extends JpaRepository<Task, Long> {

    Optional<Task> findByIdAndUserId(Long id, Long userId);

    List<Task> findByUserIdAndDueDate(Long userId, LocalDate dueDate);

    List<Task> findByUserIdAndCompletedAtIsNull(Long userId);

    List<Task> findByListId(Long listId);

    long countByListIdAndCompletedAtIsNull(Long listId);

    @Query("select t from Task t where t.userId = ?1 and t.completedAt is null and t.dueDate < ?2 order by t.dueDate, t.createdAt")
    List<Task> findOverdue(Long userId, LocalDate today);

    @Query("""
            select t from Task t
            where t.userId = :userId
              and (cast(:listId as Long) is null or t.listId = :listId)
              and (cast(:dueDate as LocalDate) is null or t.dueDate = :dueDate)
              and (:status = 'all'
                   or (:status = 'open' and t.completedAt is null)
                   or (:status = 'done' and t.completedAt is not null))
            order by t.dueDate asc nulls last, t.startAt asc nulls last, t.createdAt asc
            """)
    List<Task> search(Long userId, Long listId, LocalDate dueDate, String status);
}
