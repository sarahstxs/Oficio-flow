package com.oficioflow.api.auth;

import jakarta.persistence.LockModeType;
import java.math.BigInteger;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

public interface UserRepository extends JpaRepository<User, BigInteger> {
    @Query("select u from User u where lower(u.email) = :email")
    Optional<User> findByNormalizedEmail(String email);

    @Query("select u.id from User u where lower(u.email) = :email")
    Optional<BigInteger> idByNormalizedEmail(String email);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select u from User u where u.id = :id")
    Optional<User> lockById(BigInteger id);
}
