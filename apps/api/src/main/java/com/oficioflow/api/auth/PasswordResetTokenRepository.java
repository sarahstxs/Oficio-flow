package com.oficioflow.api.auth;

import java.math.BigInteger;
import java.time.Instant;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

interface PasswordResetTokenRepository extends JpaRepository<PasswordResetToken, BigInteger> {
    Optional<PasswordResetToken> findFirstByUserIdAndTokenHashStartingWithAndUsedAtIsNullOrderByIdDesc(
            BigInteger userId, String prefix);

    Optional<PasswordResetToken> findByTokenHashAndUserIdAndUsedAtIsNull(String hash, BigInteger userId);

    @Query("select t.user.id from PasswordResetToken t where t.tokenHash = :hash and t.usedAt is null")
    Optional<BigInteger> ownerOfUnusedToken(String hash);

    @Modifying
    @Query("""
            update PasswordResetToken t set t.usedAt = :now
            where t.user.id = :userId and t.tokenHash like :prefix and t.usedAt is null
            """)
    void invalidate(BigInteger userId, String prefix, Instant now);
}
