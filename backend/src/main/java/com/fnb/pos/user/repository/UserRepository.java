package com.fnb.pos.user.repository;

import com.fnb.pos.user.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {

    @Query("SELECT u FROM User u LEFT JOIN FETCH u.branch WHERE LOWER(u.username) = LOWER(:username)")
    Optional<User> findByUsernameWithBranch(@Param("username") String username);

    @Query("SELECT u FROM User u LEFT JOIN FETCH u.branch WHERE (:branchId IS NULL OR u.branch.id = :branchId) ORDER BY u.id ASC")
    List<User> findAllWithBranch(@Param("branchId") Long branchId);

    boolean existsByUsernameIgnoreCase(String username);

    boolean existsByEmailIgnoreCase(String email);
}
