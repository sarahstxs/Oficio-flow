package com.oficioflow.api.auth;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.task.TaskRejectedException;
import org.springframework.http.HttpStatus;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSenderImpl;
import org.springframework.scheduling.concurrent.ThreadPoolTaskExecutor;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

@Component
class MailDelivery {
    private static final Logger LOG = LoggerFactory.getLogger(MailDelivery.class);

    private final String from;
    private final JavaMailSenderImpl sender;
    private final ThreadPoolTaskExecutor executor;

    MailDelivery(
            @Value("${oficio.mail.host:}") String host,
            @Value("${oficio.mail.port:587}") int port,
            @Value("${oficio.mail.from:}") String from,
            @Value("${oficio.mail.username:}") String username,
            @Value("${oficio.mail.password:}") String password,
            @Value("${oficio.mail.starttls:true}") boolean startTls,
            ThreadPoolTaskExecutor authMailExecutor) {
        this.from = from;
        this.executor = authMailExecutor;
        sender = new JavaMailSenderImpl();
        sender.setHost(host);
        sender.setPort(port);
        sender.setDefaultEncoding("UTF-8");
        if (!username.isBlank()) {
            sender.setUsername(username);
            sender.setPassword(password);
            sender.getJavaMailProperties().setProperty("mail.smtp.auth", "true");
        }
        sender.getJavaMailProperties().setProperty("mail.smtp.starttls.enable", Boolean.toString(startTls));
        sender.getJavaMailProperties().setProperty("mail.smtp.starttls.required", Boolean.toString(startTls));
        sender.getJavaMailProperties().setProperty("mail.smtp.ssl.checkserveridentity", Boolean.toString(startTls));
        sender.getJavaMailProperties().setProperty("mail.smtp.connectiontimeout", "5000");
        sender.getJavaMailProperties().setProperty("mail.smtp.timeout", "5000");
        sender.getJavaMailProperties().setProperty("mail.smtp.writetimeout", "5000");
    }

    void requireConfigured() {
        if (sender.getHost().isBlank() || from.isBlank()) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Envio de e-mail indisponível.");
        }
    }

    void enqueue(Message message) {
        try {
            executor.execute(() -> send(message));
        } catch (TaskRejectedException ex) {
            LOG.warn("Fila de e-mail de autenticação cheia.");
        }
    }

    private void send(Message message) {
        try {
            deliver(message);
        } catch (MailException ex) {
            LOG.warn("Falha no envio de e-mail de autenticação: {}", ex.getClass().getSimpleName());
        }
    }

    void deliver(Message message) {
        SimpleMailMessage mail = new SimpleMailMessage();
        mail.setFrom(from);
        mail.setTo(message.to());
        mail.setSubject(message.subject());
        mail.setText(message.body());
        requireConfigured();
        sender.send(mail);
    }

    record Message(String to, String subject, String body) {
    }
}
