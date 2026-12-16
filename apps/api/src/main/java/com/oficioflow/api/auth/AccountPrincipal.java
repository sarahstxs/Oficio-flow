package com.oficioflow.api.auth;

import java.io.Serializable;
import java.math.BigInteger;
import java.security.Principal;

public record AccountPrincipal(BigInteger userId, String passwordVersion) implements Principal, Serializable {
    static AccountPrincipal from(User user) {
        return new AccountPrincipal(user.getId(), AuthSupport.digest(user.passwordHash()));
    }

    boolean isCurrent(User user) {
        return user.isActive() && passwordVersion.equals(AuthSupport.digest(user.passwordHash()));
    }

    @Override
    public String getName() {
        return userId.toString();
    }
}
