package backend.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import backend.entity.Notification;

public interface NotificationRepository extends JpaRepository<Notification, Long> {

    /** Notifications of one user, the newest first. */
    List<Notification> findByRecipientUsernameOrderByCreatedAtDescIdDesc(String username);

    long countByRecipientUsernameAndReadFalse(String username);

    /** A notification of the given user. A notification of another user is not found. */
    Optional<Notification> findByIdAndRecipientUsername(Long id, String username);
}
