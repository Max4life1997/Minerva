package ru.sfera.repo;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import ru.sfera.domain.Page;
import java.util.List;
public interface PageRepository extends JpaRepository<Page,Long> {
  List<Page> findBySpaceIdOrderByTitle(Long spaceId);
  @Query("select p from Page p where lower(p.title) like lower(concat('%',concat(:q,'%'))) or lower(p.content) like lower(concat('%',concat(:q,'%'))) order by p.updatedAt desc")
  List<Page> search(@Param("q") String query);
}
