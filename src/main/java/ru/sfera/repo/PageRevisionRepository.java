package ru.sfera.repo;
import org.springframework.data.jpa.repository.JpaRepository;
import ru.sfera.domain.PageRevision;
import java.util.List;
public interface PageRevisionRepository extends JpaRepository<PageRevision,Long> { List<PageRevision> findByPageIdOrderByCreatedAtDesc(Long pageId); }
