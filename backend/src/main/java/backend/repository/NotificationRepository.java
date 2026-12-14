package backend.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import backend.entity.Notification;

public interface NotificationRepository extends JpaRepository<Notification, Long> {

    /** Notifications of one user, the newest first. */
    List<Notification> findByRecipientUsernameOrderByCreatedAtDescIdDesc(String username);

    long countByRecipientUsernameAndReadFalse(String username);
}
