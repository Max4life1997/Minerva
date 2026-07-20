package ru.sfera.api;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import ru.sfera.domain.*;
import ru.sfera.repo.*;
import java.time.Instant;
import java.util.*;

@RestController @RequestMapping("/api")
public class SferaController {
  private final SpaceRepository spaces; private final PageRepository pages; private final PageRevisionRepository revisions;
  public SferaController(SpaceRepository spaces, PageRepository pages, PageRevisionRepository revisions) { this.spaces=spaces; this.pages=pages; this.revisions=revisions; }
  public record SpaceDto(Long id,String key,String name,String description,boolean archived) {}
  public record SpaceWrite(Boolean archived) {}
  public record PageDto(Long id,Long spaceId,Long parentId,String title,String content,boolean folder,String author,Instant updatedAt,long version) {}
  public record PageWrite(@NotBlank String title,String content,Long parentId,Boolean folder,String author,Long version) {}
  private SpaceDto dto(Space s){ return new SpaceDto(s.id,s.key,s.name,s.description,s.archived); }
  private Long spaceId(Page p){
    Set<Long> seen=new HashSet<>(); Page current=p;
    while(current!=null&&(current.id==null||seen.add(current.id))){ if(current.space!=null)return current.space.getId(); current=current.parent; }
    return null;
  }
  private PageDto dto(Page p){ return new PageDto(p.id,spaceId(p),p.parent==null?null:p.parent.getId(),p.title,p.content,p.folder,p.author,p.updatedAt,p.version); }
  private Page getPage(Long id){ return pages.findById(id).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND,"Страница не найдена")); }

  @GetMapping("/spaces") public List<SpaceDto> spaces(){ return spaces.findAll().stream().map(this::dto).toList(); }
  @PutMapping("/spaces/{id}") @Transactional
  public SpaceDto updateSpace(@PathVariable Long id,@RequestBody SpaceWrite input){
    Space space=spaces.findById(id).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND,"Пространство не найдено"));
    if(input.archived()!=null) space.archived=input.archived();
    return dto(spaces.save(space));
  }
  @GetMapping("/spaces/{id}/pages") @Transactional(readOnly=true) public List<PageDto> tree(@PathVariable Long id){ return pages.findBySpaceIdOrderByTitle(id).stream().filter(p->p.id!=null&&p.title!=null).map(this::dto).toList(); }
  @GetMapping("/pages/{id}") @Transactional(readOnly=true) public PageDto page(@PathVariable Long id){ return dto(getPage(id)); }
  @GetMapping("/search") @Transactional(readOnly=true) public List<PageDto> search(@RequestParam(defaultValue="") String q){ return q.isBlank()?List.of():pages.search(q).stream().filter(p->p.id!=null&&p.title!=null).limit(20).map(this::dto).toList(); }
  @GetMapping("/pages/{id}/revisions") public List<PageRevision> revisions(@PathVariable Long id){ getPage(id); return revisions.findByPageIdOrderByCreatedAtDesc(id); }

  @PostMapping("/spaces/{spaceId}/pages") @ResponseStatus(HttpStatus.CREATED) @Transactional
  public PageDto create(@PathVariable Long spaceId,@Valid @RequestBody PageWrite input){
    Space space=spaces.findById(spaceId).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND,"Пространство не найдено"));
    Page parent=input.parentId()==null?null:getPage(input.parentId());
    if(parent!=null&&parent.space!=null&&!space.id.equals(parent.space.id)) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Родитель должен находиться в том же пространстве");
    Page page=new Page(space,parent,input.title(),Objects.requireNonNullElse(input.content(),""));
    page.folder=Boolean.TRUE.equals(input.folder());
    if(input.author()!=null&&!input.author().isBlank()) page.author=input.author();
    page=pages.save(page); revisions.save(new PageRevision(page)); return dto(page);
  }
  @PutMapping("/pages/{id}") @Transactional
  public PageDto update(@PathVariable Long id,@Valid @RequestBody PageWrite input){
    Page page=getPage(id);
    if(input.version()!=null&&input.version()!=page.version) throw new ResponseStatusException(HttpStatus.CONFLICT,"Страница уже изменена другим пользователем");
    revisions.save(new PageRevision(page)); page.title=input.title(); page.content=Objects.requireNonNullElse(input.content(),""); page.updatedAt=Instant.now();
    if(input.folder()!=null) page.folder=input.folder();
    if(input.parentId()!=null&&!input.parentId().equals(id)) page.parent=getPage(input.parentId());
    if(input.author()!=null&&!input.author().isBlank()) page.author=input.author();
    return dto(pages.saveAndFlush(page));
  }
  @DeleteMapping("/pages/{id}") @ResponseStatus(HttpStatus.NO_CONTENT) @Transactional public void delete(@PathVariable Long id){ pages.delete(getPage(id)); }
}
