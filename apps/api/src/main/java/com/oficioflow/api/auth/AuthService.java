package com.oficioflow.api.auth;

import com.oficioflow.api.auth.AuthModels.*;
import com.oficioflow.api.business.*;
import com.oficioflow.api.reminder.ReminderChannel;
import com.oficioflow.api.reminder.ReminderRule;
import jakarta.persistence.EntityManager;
import java.math.BigInteger;
import java.time.DateTimeException;
import java.time.ZoneId;
import java.util.Locale;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
class AuthService {
    private final UserRepository users;
    private final AccountQueries accounts;
    private final EntityManager em;
    private final PasswordEncoder passwords;
    private final String dummyHash;

    AuthService(UserRepository users, AccountQueries accounts, EntityManager em, PasswordEncoder passwords) {
        this.users = users;
        this.accounts = accounts;
        this.em = em;
        this.passwords = passwords;
        this.dummyHash = passwords.encode(AuthSupport.token());
    }

    @Transactional
    Authenticated register(Registration input) {
        Account account = input.account();
        String email = AuthSupport.email(account.email());
        AuthSupport.requirePasswordLength(account.password());
        if (users.findByNormalizedEmail(email).isPresent()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "E-mail já cadastrado.");
        }

        User user = users.saveAndFlush(new User(email, passwords.encode(account.password()), account.fullName().trim()));
        Business business = createBusiness(input.business());
        saveAddress(business, input.address());
        savePreferences(business, input.preferences());

        BusinessMember member = new BusinessMember();
        member.setBusiness(business);
        member.setUser(user);
        em.persist(member);
        return authenticated(user, business);
    }

    @Transactional(readOnly = true)
    Authenticated login(Login input) {
        User user = users.findByNormalizedEmail(AuthSupport.email(input.email())).orElse(null);
        String hash = user == null ? dummyHash : user.passwordHash();
        boolean matches = AuthSupport.fitsBcrypt(input.password()) && passwords.matches(input.password(), hash);
        if (!matches || user == null || !user.isActive()) {
            throw invalidCredentials();
        }
        BusinessMember member = accounts.membership(user.getId()).orElseThrow(AuthService::invalidCredentials);
        return authenticated(user, member.getBusiness());
    }

    @Transactional(readOnly = true)
    ProfileView profile(BigInteger userId) {
        User user = activeUser(userId);
        BusinessMember member = accounts.membership(userId).orElseThrow(AuthService::invalidCredentials);
        return new ProfileView(UserView.from(user), BusinessView.from(member.getBusiness()), member.getMemberRole());
    }

    @Transactional(readOnly = true)
    Stats stats(BigInteger userId) {
        BusinessMember member = accounts.membership(userId).orElseThrow(AuthService::invalidCredentials);
        return new Stats(accounts.quotesCreated(member.getBusiness().getId()));
    }

    private User activeUser(BigInteger userId) {
        return users.findById(userId).filter(User::isActive).orElseThrow(AuthService::invalidCredentials);
    }

    private Business createBusiness(BusinessInput input) {
        Business business = new Business();
        business.setBusinessName(input.businessName().trim());
        business.setPhone(input.phone());
        business.setContactEmail(input.contactEmail());
        business.setInstagramHandle(input.instagramHandle());
        em.persist(business);
        return business;
    }

    private void saveAddress(Business business, Address input) {
        BusinessAddress address = new BusinessAddress();
        address.setBusiness(business);
        address.setPostalCode(input.postalCode().replace("-", ""));
        address.setStreet(input.street().trim());
        address.setStreetNumber(input.streetNumber().trim());
        address.setAddressLine2(input.addressLine2());
        address.setDistrict(input.district().trim());
        address.setCity(input.city().trim());
        address.setStateCode(input.stateCode().toUpperCase(Locale.ROOT));
        if (input.countryCode() != null) {
            address.setCountryCode(input.countryCode().toUpperCase(Locale.ROOT));
        }
        em.persist(address);
    }

    private void savePreferences(Business business, Preferences input) {
        BusinessPreference preferences = new BusinessPreference();
        preferences.setBusiness(business);
        if (input != null) {
            if (input.defaultDepositPercent() != null) {
                preferences.setDefaultDepositPercent(input.defaultDepositPercent());
            }
            if (input.deliveryPricePerKm() != null) {
                preferences.setDeliveryPricePerKm(input.deliveryPricePerKm());
            }
            if (input.timeZone() != null) {
                try {
                    preferences.setTimezoneName(ZoneId.of(input.timeZone()).getId());
                } catch (DateTimeException ex) {
                    throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Fuso horário inválido.");
                }
            }
        }
        em.persist(preferences);

        int days = input == null || input.reminderDays() == null ? 1 : input.reminderDays();
        for (ReminderChannel channel : ReminderChannel.values()) {
            ReminderRule rule = new ReminderRule();
            rule.setBusiness(business);
            rule.setReminderChannel(channel);
            rule.setDaysBefore(BigInteger.valueOf(days));
            em.persist(rule);
        }
    }

    static ResponseStatusException invalidCredentials() {
        return new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Credenciais inválidas ou sessão expirada.");
    }

    private Authenticated authenticated(User user, Business business) {
        return new Authenticated(AccountPrincipal.from(user), new SessionView(UserView.from(user), BusinessView.from(business)));
    }

    record Authenticated(AccountPrincipal principal, SessionView view) {
    }
}
