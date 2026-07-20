package ru.sfera.repo;
import org.springframework.data.jpa.repository.JpaRepository;
import ru.sfera.domain.Space;
public interface SpaceRepository extends JpaRepository<Space,Long> {}
